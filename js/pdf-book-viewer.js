(function () {
  "use strict";

  var pdfLib = window.pdfjsLib || window["pdfjs-dist/build/pdf"];
  var PageFlipLib = window.St && window.St.PageFlip;
  var storage = window.LibraryStorage;

  if (pdfLib && pdfLib.GlobalWorkerOptions) {
    pdfLib.GlobalWorkerOptions.workerSrc =
      "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
  }

  var overlay = document.getElementById("pdfOverlay");
  var stage = document.getElementById("pdfBookStage");
  var bookFrame = document.getElementById("pdfBookFrame");
  var bookEl = document.getElementById("pdfBook");
  var loadingEl = document.getElementById("pdfLoading");
  var loadingText = document.getElementById("pdfLoadingText");
  var prevBtn = document.getElementById("pdfPrev");
  var nextBtn = document.getElementById("pdfNext");
  var indicator = document.getElementById("pdfPageIndicator");
  var titleEl = document.getElementById("pdfViewerTitle");
  var downloadLink = document.getElementById("pdfDownloadLink");
  var closeBtn = document.getElementById("pdfClose");
  var fallbackFrame = document.getElementById("pdfFrame");

  if (!overlay || !bookEl) return;

  var flip = null;
  var session = 0; // se incrementa cada vez que se abre/cierra para cancelar trabajo async viejo
  var currentGoto = null; // { numPages } del libro abierto actualmente, para el input "ir a página"

  var PAGE_TARGET_WIDTH = 1100; // resolución objetivo por página (px)
  var EAGER_PAGES = 6; // páginas reales que se cargan antes de mostrar el libro (ruta PDF.js en vivo)
  var WINDOW_RADIUS = 10; // páginas pre-renderizadas que se mantienen cargadas a cada lado de la actual
  var BATCH_SIZE = 4; // páginas por lote en la carga de fondo
  var BATCH_DELAY = 45; // ms de pausa entre lotes (para no congelar la interfaz)

  var WEBP_SUPPORT_KEY = storage.keys.webpSupport;
  var webpSupportCache = null;
  function detectWebpSupport(cb) {
    if (webpSupportCache !== null) {
      cb(webpSupportCache);
      return;
    }
    var stored = storage.readText(WEBP_SUPPORT_KEY, null);
    if (stored === "1" || stored === "0") {
      webpSupportCache = stored === "1";
      cb(webpSupportCache);
      return;
    }
    var img = new Image();
    img.onload = function () {
      webpSupportCache = img.width > 0 && img.height > 0;
      storage.writeText(WEBP_SUPPORT_KEY, webpSupportCache ? "1" : "0");
      cb(webpSupportCache);
    };
    img.onerror = function () {
      webpSupportCache = false;
      storage.writeText(WEBP_SUPPORT_KEY, "0");
      cb(false);
    };
    img.src = "data:image/webp;base64,UklGRiIAAABXRUJQVlA4IBYAAAAwAQCdASoBAAEADsD+JaQAA3AAAAAA";
  }

  function choosePageExtension(manifest, webpSupported) {
    var formats =
      manifest.formatos && manifest.formatos.length
        ? manifest.formatos
        : [manifest.extension || ".jpg"];
    for (var i = 0; i < formats.length; i++) {
      if (formats[i] === ".webp" && !webpSupported) continue;
      return formats[i];
    }
    return manifest.extension || ".jpg";
  }

  var RESUME_KEY_PREFIX = storage.prefixes.readerResume;
  function resumeKey(url) {
    return RESUME_KEY_PREFIX + url;
  }
  function saveLastReadPage(url, pageIndex) {
    storage.writeText(resumeKey(url), pageIndex);
  }
  function getSavedPageIndex(url, pageCount) {
    var pageIndex = parseInt(storage.readText(resumeKey(url), ""), 10);
    if (isNaN(pageIndex) || pageIndex < 0 || pageIndex >= pageCount) return 0;
    return pageIndex;
  }

  var toastEl = document.getElementById("toast");
  var toastTimer = null;
  function showViewerToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toastEl.classList.remove("show");
    }, 3200);
  }

  var placeholderCache = {};
  function placeholderImage(w, h) {
    var key = w + "x" + h;
    if (placeholderCache[key]) return placeholderCache[key];
    var svg =
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
      w +
      '" height="' +
      h +
      '">' +
      '<rect width="100%" height="100%" fill="#FFFDF8"/>' +
      '<rect x="1" y="1" width="' +
      (w - 2) +
      '" height="' +
      (h - 2) +
      '" fill="none" stroke="#E3DBC6" stroke-width="2"/>' +
      "</svg>";
    var uri = "data:image/svg+xml;charset=UTF-8," + encodeURIComponent(svg);
    placeholderCache[key] = uri;
    return uri;
  }

  function swapPageImage(pageIndex, url) {
    if (!flip) return;
    try {
      var collection = flip.getPageCollection ? flip.getPageCollection() : null;
      var page = collection && collection.getPage ? collection.getPage(pageIndex) : null;
      if (page && page.image) {
        page.isLoad = false;
        page.image.onload = function () {
          page.isLoad = true;
        };
        page.image.src = url;
      }
    } catch (e) {
      /* la página puede no existir todavía; se ignora */
    }
  }

  function setIndicator(idx, total) {
    indicator.textContent = "Página " + (idx + 1) + " de " + total;
  }

  function updateNavState(idx, numPages) {
    prevBtn.disabled = idx <= 0;
    nextBtn.disabled = idx >= numPages - 1;
  }

  function recreateBookElement() {
    var replacement = document.createElement("div");
    replacement.id = "pdfBook";
    replacement.className = "pdf-book";

    if (bookEl && bookEl.parentNode) {
      bookEl.parentNode.replaceChild(replacement, bookEl);
    } else {
      bookFrame.appendChild(replacement);
    }

    bookEl = replacement;
  }

  function destroyFlip() {
    if (!flip) return;

    try {
      flip.destroy();
    } catch (error) {
      console.warn("No fue posible destruir PageFlip limpiamente.", error);
    }

    flip = null;
  }

  function resetStage() {
    destroyFlip();
    recreateBookElement();

    loadingEl.classList.remove("hidden");
    loadingText.textContent = "Preparando tu libro…";
    bookFrame.classList.remove("ready");
    bookFrame.style.display = "";
    bookFrame.style.width = "";
    bookFrame.style.height = "";
    prevBtn.style.display = "";
    nextBtn.style.display = "";
    prevBtn.disabled = true;
    nextBtn.disabled = true;
    prevBtn.onclick = null;
    nextBtn.onclick = null;
    fallbackFrame.style.display = "none";
    fallbackFrame.removeAttribute("src");
    indicator.textContent = "";
  }

  function useFallbackIframe(url) {
    loadingEl.classList.add("hidden");
    bookFrame.style.display = "none";
    prevBtn.style.display = "none";
    nextBtn.style.display = "none";
    fallbackFrame.style.display = "block";
    fallbackFrame.setAttribute("src", url);
  }

  function computeBookSize(ratio) {
    var stageW = Math.max(280, stage.clientWidth - 14);
    var stageH = Math.max(320, stage.clientHeight - 10);
    var maxSingleW = stageW / 2; // libro abierto = 2 páginas visibles lado a lado
    var w = maxSingleW;
    var h = w / ratio;
    if (h > stageH) {
      h = stageH;
      w = h * ratio;
    }
    var size = { width: Math.max(160, Math.floor(w)), height: Math.max(220, Math.floor(h)) };
    bookFrame.style.width = size.width * 2 + "px";
    bookFrame.style.height = size.height + "px";
    return size;
  }

  var currentRatio = null;
  var resizeRaf = null;
  function handleResize() {
    if (!currentRatio || bookFrame.style.display === "none") return;
    if (resizeRaf) cancelAnimationFrame(resizeRaf);
    resizeRaf = requestAnimationFrame(function () {
      computeBookSize(currentRatio);
    });
  }
  window.addEventListener("resize", handleResize);

  function getPageAndViewport(pdf, num, scale) {
    return pdf.getPage(num).then(function (page) {
      return { page: page, viewport: page.getViewport({ scale: scale }) };
    });
  }

  function renderPageToDataUrl(page, viewport) {
    var canvas = document.createElement("canvas");
    canvas.width = Math.ceil(viewport.width);
    canvas.height = Math.ceil(viewport.height);
    var ctx = canvas.getContext("2d");
    return page.render({ canvasContext: ctx, viewport: viewport }).promise.then(function () {
      var dataUrl = canvas.toDataURL("image/jpeg", 0.82);
      canvas.width = 0;
      canvas.height = 0;
      return dataUrl;
    });
  }

  function initFlip(images, size, numPages, mySession) {
    destroyFlip();
    recreateBookElement();

    flip = new PageFlipLib(bookEl, {
      width: size.width,
      height: size.height,
      size: "stretch",
      minWidth: 160,
      maxWidth: 2000,
      minHeight: 220,
      maxHeight: 2600,
      showCover: true,
      usePortrait: true,
      maxShadowOpacity: 0.5,
      mobileScrollSupport: false,
      useMouseEvents: true,
    });

    flip.loadFromImages(images);

    flip.on("flip", function (e) {
      if (mySession !== session) return;
      setIndicator(e.data, numPages);
      updateNavState(e.data, numPages);
    });

    setIndicator(0, numPages);
    updateNavState(0, numPages);

    prevBtn.onclick = function () {
      if (flip) flip.flipPrev();
    };
    nextBtn.onclick = function () {
      if (flip) flip.flipNext();
    };
  }

  function renderRestInBackground(pdf, images, rendered, numPages, scale, mySession) {
    var pending = [];
    for (var i = 0; i < numPages; i++) {
      if (!rendered[i]) pending.push(i + 1);
    }
    if (!pending.length) return;

    function nextBatch() {
      if (mySession !== session || !flip) return;
      var current = flip.getCurrentPageIndex ? flip.getCurrentPageIndex() : 0;
      pending.sort(function (a, b) {
        return Math.abs(a - 1 - current) - Math.abs(b - 1 - current);
      });
      var batch = pending.splice(0, BATCH_SIZE);
      if (!batch.length) return;

      var chain = Promise.resolve();
      batch.forEach(function (pageNum) {
        chain = chain.then(function () {
          if (mySession !== session) return;
          return getPageAndViewport(pdf, pageNum, scale).then(function (res) {
            if (mySession !== session) return;
            return renderPageToDataUrl(res.page, res.viewport).then(function (dataUrl) {
              if (mySession !== session) return;
              images[pageNum - 1] = dataUrl;
              rendered[pageNum - 1] = true;
            });
          });
        });
      });

      chain.then(function () {
        if (mySession !== session || !flip) return;
        var currentIdx = flip.getCurrentPageIndex ? flip.getCurrentPageIndex() : 0;
        flip.updateFromImages(images);
        flip.turnToPage(currentIdx);
        if (pending.length) setTimeout(nextBatch, BATCH_DELAY);
      });
    }

    setTimeout(nextBatch, BATCH_DELAY);
  }

  function pad(num, len) {
    var s = String(num);
    while (s.length < len) s = "0" + s;
    return s;
  }

  function manifestPageUrl(manifest, pageNum) {
    var ext = manifest._extResuelta || manifest.extension || ".jpg";
    return manifest.carpeta + manifest.prefijo + pad(pageNum, manifest.digitos || 3) + ext;
  }

  function fillManifestWindow(manifest, images, filled, currentIndex, numPages, swap) {
    var start = Math.max(0, currentIndex - WINDOW_RADIUS);
    var end = Math.min(numPages - 1, currentIndex + WINDOW_RADIUS);
    for (var i = start; i <= end; i++) {
      if (!filled[i]) {
        var url = manifestPageUrl(manifest, i + 1);
        images[i] = url;
        filled[i] = true;
        if (swap) swap(i, url);
      }
    }
  }

  function openFromPrerendered(manifest, mySession, url) {
    var ratio = manifest.ancho / manifest.alto;
    currentRatio = ratio;
    var size = computeBookSize(ratio);
    var numPages = manifest.totalPaginas;

    var images = new Array(numPages);
    var filled = new Array(numPages);
    for (var i = 0; i < numPages; i++) {
      images[i] = placeholderImage(Math.round(size.width), Math.round(size.height));
      filled[i] = false;
    }

    var startIndex = getSavedPageIndex(url, numPages);
    fillManifestWindow(manifest, images, filled, startIndex, numPages, null);

    initFlip(images, size, numPages, mySession);
    if (startIndex > 0 && flip.turnToPage) flip.turnToPage(startIndex);
    setIndicator(startIndex, numPages);
    updateNavState(startIndex, numPages);
    loadingEl.classList.add("hidden");
    bookFrame.classList.add("ready");

    if (startIndex > 0) {
      showViewerToast("Continuando en la página " + (startIndex + 1) + " de " + numPages + ".");
    }

    currentGoto = { numPages: numPages };

    flip.on("flip", function (e) {
      if (mySession !== session || !flip) return;
      fillManifestWindow(manifest, images, filled, e.data, numPages, swapPageImage);
      saveLastReadPage(url, e.data);
    });
  }

  function buildBook(pdf, mySession) {
    var numPages = pdf.numPages;

    pdf
      .getPage(1)
      .then(function (firstPage) {
        if (mySession !== session) return;

        var baseViewport = firstPage.getViewport({ scale: 1 });
        var ratio = baseViewport.width / baseViewport.height;
        currentRatio = ratio;
        var scale = PAGE_TARGET_WIDTH / baseViewport.width;
        var size = computeBookSize(ratio);

        var images = new Array(numPages);
        var rendered = new Array(numPages);
        for (var i = 0; i < numPages; i++) {
          images[i] = placeholderImage(Math.round(size.width), Math.round(size.height));
          rendered[i] = false;
        }

        var eagerCount = Math.min(EAGER_PAGES, numPages);
        var eagerChain = Promise.resolve();

        var makeEagerStep = function (pageNum) {
          return function () {
            if (mySession !== session) return;
            var pct = Math.round((pageNum / eagerCount) * 100);
            loadingText.textContent =
              "Cargando página " + pageNum + " de " + numPages + "… (" + pct + "%)";
            return getPageAndViewport(pdf, pageNum, scale).then(function (res) {
              if (mySession !== session) return;
              return renderPageToDataUrl(res.page, res.viewport).then(function (dataUrl) {
                if (mySession !== session) return;
                images[pageNum - 1] = dataUrl;
                rendered[pageNum - 1] = true;
              });
            });
          };
        };

        for (var p = 1; p <= eagerCount; p++) {
          eagerChain = eagerChain.then(makeEagerStep(p));
        }

        eagerChain
          .then(function () {
            if (mySession !== session) return;
            initFlip(images, size, numPages, mySession);
            currentGoto = { numPages: numPages };
            loadingEl.classList.add("hidden");
            bookFrame.classList.add("ready");
            renderRestInBackground(pdf, images, rendered, numPages, scale, mySession);
          })
          .catch(function (err) {
            console.error("No se pudo preparar el libro digital:", err);
            if (mySession !== session) return;
            useFallbackIframe(downloadLink.getAttribute("href"));
          });
      })
      .catch(function (err) {
        console.error("No se pudo leer la primera página del PDF:", err);
        if (mySession !== session) return;
        useFallbackIframe(downloadLink.getAttribute("href"));
      });
  }

  window.openPdfViewer = function (url, title) {
    session++;
    var mySession = session;

    titleEl.textContent = title || "Libro digital";
    downloadLink.setAttribute("href", url);
    overlay.classList.add("open");
    resetStage();

    var manifest = window.LIBROS_PRECARGADOS && window.LIBROS_PRECARGADOS[url];
    if (manifest && PageFlipLib) {
      detectWebpSupport(function (webpOk) {
        if (mySession !== session) return;
        manifest._extResuelta = choosePageExtension(manifest, webpOk);
        openFromPrerendered(manifest, mySession, url);
      });
      return;
    }

    if (!pdfLib || !PageFlipLib) {
      useFallbackIframe(url);
      return;
    }

    var loadingTask = pdfLib.getDocument(url);
    loadingTask.promise
      .then(function (pdf) {
        if (mySession !== session) return;
        buildBook(pdf, mySession);
      })
      .catch(function (err) {
        console.error("No se pudo cargar el PDF con pdf.js:", err);
        if (mySession !== session) return;
        useFallbackIframe(url);
      });
  };

  window.closePdfViewer = function () {
    session++;
    overlay.classList.remove("open");
    destroyFlip();
    recreateBookElement();
    bookFrame.classList.remove("ready");
    bookFrame.style.width = "";
    bookFrame.style.height = "";
    fallbackFrame.removeAttribute("src");
    prevBtn.onclick = null;
    nextBtn.onclick = null;
    currentRatio = null;
    currentGoto = null;
  };

  window.pdfGotoPage = function (numero) {
    if (!flip || !currentGoto) return false;
    var n = parseInt(numero, 10);
    if (isNaN(n)) return false;
    n = Math.max(1, Math.min(currentGoto.numPages, n));
    flip.turnToPage(n - 1);
    return true;
  };

  var gotoForm = document.getElementById("pdfGotoForm");
  var gotoInput = document.getElementById("pdfGotoInput");
  if (gotoForm && gotoInput) {
    gotoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      if (window.pdfGotoPage(gotoInput.value)) gotoInput.value = "";
      gotoInput.blur();
    });
  }

  closeBtn.addEventListener("click", window.closePdfViewer);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) window.closePdfViewer();
  });
  document.addEventListener("keydown", function (e) {
    if (!overlay.classList.contains("open")) return;
    if (e.key === "Escape") window.closePdfViewer();
    if (e.key === "ArrowRight" && flip) flip.flipNext();
    if (e.key === "ArrowLeft" && flip) flip.flipPrev();
  });
})();

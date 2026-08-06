(function () {
  "use strict";

  var storage = window.LibraryStorage;
  var STORAGE_KEYS = storage.keys;
  var ALL_FILTER = "todos";
  var LOCAL_DATA_FILENAME = "biblioteca-unitropico-respaldo.json";
  var FEATURED_BOOK_ID = 4;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var circulation = window.LibraryCirculationCore.create({ storage: storage, catalog: books });
  var catalogState = {
    category: null,
    program: ALL_FILTER,
    area: ALL_FILTER,
    search: "",
  };
  var bookById = new Map();

  books.forEach(function (book) {
    bookById.set(book.id, book);
  });

  function findBookById(id) {
    return bookById.get(id);
  }

  function forEachElement(elements, callback) {
    Array.prototype.forEach.call(elements, callback);
  }

  function getDataId(element, attributeName) {
    return parseInt(element.getAttribute(attributeName), 10);
  }

  /* ============ CAPA AVANZADA SIN BASE DE DATOS ============ */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function () {
      navigator.serviceWorker.register("sw.js").catch(function () {});
    });
  }

  circulation.migrateLegacyReservations();
  circulation.applyStoredInventory();

  var categoryGrid = document.getElementById("categoryGrid");
  var catalogPanel = document.getElementById("catalogPanel");
  var selectedCategoryTitle = document.getElementById("selectedCategoryTitle");
  var selectedCategoryDescription = document.getElementById("selectedCategoryDescription");
  var backToCategories = document.getElementById("backToCategories");
  var catalogGrid = document.getElementById("catalogGrid");
  var catalogEmpty = document.getElementById("catalogEmpty");
  var catalogSearch = document.getElementById("catalogSearch");
  var subcategoryRow = document.getElementById("subcategoryRow");
  var areaRow = document.getElementById("areaRow");
  var catalogSearchClear = document.getElementById("catalogSearchClear");
  var catalogResultSummary = document.getElementById("catalogResultSummary");
  var emptyReset = document.getElementById("emptyReset");
  var heroSearchInput = document.getElementById("heroSearchInput");
  var heroSuggestions = document.getElementById("heroSuggestions");
  var heroSection = document.getElementById("hero");
  var readingProgress = document.querySelector("#readingProgress span");
  var libraryLiveBadge = document.getElementById("libraryLiveBadge");
  var libraryLiveStatus = document.getElementById("libraryLiveStatus");
  var todayTutoringSummary = document.getElementById("todayTutoringSummary");
  var heroFeaturedRead = document.getElementById("heroFeaturedRead");
  var heroFeaturedDetails = document.getElementById("heroFeaturedDetails");

  function setMetric(id, value) {
    var element = document.getElementById(id);
    if (!element) return;
    element.setAttribute("data-count", value);
    if (element.dataset.done) element.textContent = value.toLocaleString("es-CO");
  }

  function updateCatalogMetrics() {
    var metrics = getCatalogMetrics(books);
    setMetric("catalogTitlesCount", metrics.titles);
    setMetric("physicalCopiesCount", metrics.physicalCopies);
    setMetric("availableCopiesCount", metrics.availableCopies);
    setMetric("digitalBooksCount", metrics.digitalBooks);

    var heroCount = document.getElementById("heroCatalogCount");
    if (heroCount)
      heroCount.textContent = metrics.titles.toLocaleString("es-CO") + " títulos catalogados";
  }

  updateCatalogMetrics();

  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  var bookSearchTextById = new Map();
  var categoryBookCounts = Object.create(null);
  var programBookCounts = Object.create(null);
  var areaBookCounts = Object.create(null);

  function bookAreaKey(programId, area) {
    return programId + "\u0000" + area;
  }

  books.forEach(function (book) {
    bookSearchTextById.set(
      book.id,
      normalizeText(
        [
          book.title,
          book.author,
          book.code,
          book.isbn,
          categoryLabels[book.category],
          programLabels[book.program],
          book.area,
          book.badge,
        ].join(" "),
      ),
    );
    categoryBookCounts[book.category] = (categoryBookCounts[book.category] || 0) + 1;
    programBookCounts[book.program] = (programBookCounts[book.program] || 0) + 1;
    var areaKey = bookAreaKey(book.program, book.area);
    areaBookCounts[areaKey] = (areaBookCounts[areaKey] || 0) + 1;
  });

  function getBogotaDateInfo() {
    var parts = new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      weekday: "long",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(new Date());
    var dateInfo = {};

    parts.forEach(function (part) {
      if (part.type !== "literal") dateInfo[part.type] = part.value;
    });

    return {
      day: normalizeText(dateInfo.weekday),
      minutes: parseInt(dateInfo.hour, 10) * 60 + parseInt(dateInfo.minute, 10),
    };
  }

  function updateLibraryLiveStatus() {
    if (!libraryLiveBadge || !libraryLiveStatus) return;

    var schedule = {
      lunes: { open: 420, close: 1200, closeLabel: "8:00 p. m." },
      martes: { open: 420, close: 1200, closeLabel: "8:00 p. m." },
      miercoles: { open: 420, close: 1200, closeLabel: "8:00 p. m." },
      jueves: { open: 420, close: 1200, closeLabel: "8:00 p. m." },
      viernes: { open: 420, close: 1200, closeLabel: "8:00 p. m." },
      sabado: { open: 480, close: 780, closeLabel: "1:00 p. m." },
    };
    var dateInfo = getBogotaDateInfo();
    var todaySchedule = schedule[dateInfo.day];
    var isOpen =
      todaySchedule &&
      dateInfo.minutes >= todaySchedule.open &&
      dateInfo.minutes < todaySchedule.close;

    libraryLiveBadge.setAttribute("data-status", isOpen ? "open" : "closed");
    if (isOpen) {
      libraryLiveStatus.textContent =
        "Biblioteca abierta · Hoy hasta las " + todaySchedule.closeLabel;
    } else if (todaySchedule && dateInfo.minutes < todaySchedule.open) {
      libraryLiveStatus.textContent =
        "Abrimos hoy a las " + (dateInfo.day === "sabado" ? "8:00 a. m." : "7:00 a. m.");
    } else {
      libraryLiveStatus.textContent =
        "Biblioteca cerrada ahora · El catálogo digital sigue abierto";
    }
  }

  function updateTodayTutoringSummary() {
    if (!todayTutoringSummary) return;

    var day = getBogotaDateInfo().day;
    var tutorialsToday = document.querySelectorAll(
      '#tutGrid .tut-card[data-day="' + day + '"]',
    ).length;
    if (tutorialsToday === 1) todayTutoringSummary.textContent = "1 tutoría disponible hoy";
    else if (tutorialsToday > 1)
      todayTutoringSummary.textContent = tutorialsToday + " tutorías disponibles hoy";
    else todayTutoringSummary.textContent = "Explora la agenda de tutorías";
  }

  var viewportAnimationFrame = null;
  function updateReadingProgress() {
    if (!readingProgress) return;

    var scrollableHeight = document.documentElement.scrollHeight - window.innerHeight;
    var progress = scrollableHeight > 0 ? window.scrollY / scrollableHeight : 0;
    readingProgress.style.transform = "scaleX(" + Math.min(1, Math.max(0, progress)) + ")";
  }

  function updateViewportUi() {
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    if (backToTopButton) backToTopButton.classList.toggle("show", window.scrollY > 650);
    updateReadingProgress();
  }

  function scheduleViewportUpdate() {
    if (viewportAnimationFrame) return;
    viewportAnimationFrame = requestAnimationFrame(function () {
      updateViewportUi();
      viewportAnimationFrame = null;
    });
  }

  function initializeHeroSpotlight() {
    if (!heroSection || reduceMotion || !window.matchMedia("(pointer: fine)").matches) return;

    var pointerAnimationFrame = null;
    var pointerX = 0;
    var pointerY = 0;

    heroSection.addEventListener(
      "pointermove",
      function (event) {
        pointerX = event.clientX;
        pointerY = event.clientY;
        if (pointerAnimationFrame) return;

        pointerAnimationFrame = requestAnimationFrame(function () {
          var bounds = heroSection.getBoundingClientRect();
          var x = ((pointerX - bounds.left) / bounds.width) * 100;
          var y = ((pointerY - bounds.top) / bounds.height) * 100;
          heroSection.style.setProperty("--hero-pointer-x", x.toFixed(1) + "%");
          heroSection.style.setProperty("--hero-pointer-y", y.toFixed(1) + "%");
          pointerAnimationFrame = null;
        });
      },
      { passive: true },
    );
  }

  function getCategoryInfo(categoryId) {
    return categories.find(function (category) {
      return category.id === categoryId;
    });
  }

  function getProgramInfo(categoryId, programId) {
    var category = getCategoryInfo(categoryId);
    if (!category) return null;
    return category.programs.find(function (program) {
      return program.id === programId;
    });
  }

  function countBooksByCategory(categoryId) {
    return categoryBookCounts[categoryId] || 0;
  }

  function countBooksByProgram(programId) {
    return programBookCounts[programId] || 0;
  }

  function countBooksByArea(programId, area) {
    return areaBookCounts[bookAreaKey(programId, area)] || 0;
  }

  function countCopies(categoryId) {
    return books.reduce(function (total, book) {
      return total + (!categoryId || book.category === categoryId ? book.availableCopies : 0);
    }, 0);
  }

  function statusMarkup(book) {
    return book.availableCopies > 0
      ? '<span class="status-dot disponible">Disponible</span>'
      : '<span class="status-dot prestado">Prestado</span>';
  }

  var CATEGORY_ICON_PATHS = Object.freeze({
    engineering:
      "" +
      '<circle cx="12" cy="12" r="3"></circle>' +
      '<path d="M19.4 15a1.7 1.7 0 0 0 .34 1.88l.06.06-2.83 2.83-.06-.06A1.7 1.7 0 0 0 15 19.4a1.7 1.7 0 0 0-1 .6 1.7 1.7 0 0 0-.4 1.1V21H9.6v-.09A1.7 1.7 0 0 0 8.55 19.4a1.7 1.7 0 0 0-1.88.34l-.06.06-2.83-2.83.06-.06A1.7 1.7 0 0 0 4.18 15a1.7 1.7 0 0 0-.6-1 1.7 1.7 0 0 0-1.1-.4H2.4V9.6h.09A1.7 1.7 0 0 0 4 8.55a1.7 1.7 0 0 0-.34-1.88l-.06-.06 2.83-2.83.06.06A1.7 1.7 0 0 0 8.4 4.18a1.7 1.7 0 0 0 1-.6 1.7 1.7 0 0 0 .4-1.1V2.4h4v.09A1.7 1.7 0 0 0 14.85 4a1.7 1.7 0 0 0 1.88-.34l.06-.06 2.83 2.83-.06.06A1.7 1.7 0 0 0 19.82 8.4a1.7 1.7 0 0 0 .6 1 1.7 1.7 0 0 0 1.1.4h.09v4h-.09A1.7 1.7 0 0 0 20 14.85a1.7 1.7 0 0 0-.6.15Z"></path>',
    health:
      "" +
      '<path d="M7 3c5 3 5 15 10 18"></path>' +
      '<path d="M17 3C12 6 12 18 7 21"></path>' +
      '<path d="M8.5 6h7M7.5 10h9M7.5 14h9M8.5 18h7"></path>',
    business:
      "" +
      '<rect x="3" y="7" width="18" height="13" rx="2"></rect>' +
      '<path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12h18M10 12v2h4v-2"></path>',
    humanities: "" + '<path d="M12 3v18M5 6h14M7 6l-4 7h8L7 6ZM17 6l-4 7h8l-4-7ZM8 21h8"></path>',
  });

  function categoryIconMarkup(iconName, modifierClass) {
    var paths = CATEGORY_ICON_PATHS[iconName] || CATEGORY_ICON_PATHS.engineering;
    var className = "category-icon" + (modifierClass ? " " + modifierClass : "");
    return (
      '<span class="' +
      className +
      '" aria-hidden="true">' +
      '<svg fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7" viewBox="0 0 24 24" focusable="false">' +
      paths +
      "</svg>" +
      "</span>"
    );
  }

  function renderCategories() {
    categoryGrid.innerHTML = categories
      .map(function (category) {
        var programPreview = category.programs
          .map(function (program) {
            return "<span>" + program.label + "</span>";
          })
          .join("");

        return (
          "" +
          '<button class="category-card" type="button" data-category="' +
          category.id +
          '" style="--category-accent:' +
          category.accent +
          '">' +
          "<div>" +
          categoryIconMarkup(category.icon) +
          "<h3>" +
          category.label +
          "</h3>" +
          "<p>" +
          category.description +
          "</p>" +
          '<div class="subcategory-preview">' +
          programPreview +
          "</div>" +
          "</div>" +
          '<div class="category-footer">' +
          "<span>Explorar programas</span>" +
          '<span class="category-count">' +
          countBooksByCategory(category.id) +
          " títulos · " +
          countCopies(category.id) +
          " copias libres</span>" +
          "</div>" +
          "</button>"
        );
      })
      .join("");
  }

  function renderPrograms(categoryId) {
    var category = getCategoryInfo(categoryId);
    if (!category) return;

    var total = countBooksByCategory(categoryId);
    var html =
      '<button class="subcategory-chip ' +
      (catalogState.program === ALL_FILTER ? "active" : "") +
      '" type="button" data-program="' +
      ALL_FILTER +
      '">Todos los programas <span>' +
      total +
      "</span></button>";

    html += category.programs
      .map(function (program) {
        return (
          '<button class="subcategory-chip ' +
          (catalogState.program === program.id ? "active" : "") +
          '" type="button" data-program="' +
          program.id +
          '">' +
          program.label +
          " <span>" +
          countBooksByProgram(program.id) +
          "</span></button>"
        );
      })
      .join("");

    subcategoryRow.innerHTML = html;
  }

  function renderAreas() {
    if (!areaRow) return;

    if (catalogState.program === ALL_FILTER) {
      var category = getCategoryInfo(catalogState.category);
      var allAreas = [];
      if (category) {
        category.programs.forEach(function (program) {
          program.areas.forEach(function (area) {
            if (allAreas.indexOf(area) === -1) allAreas.push(area);
          });
        });
      }
      areaRow.innerHTML =
        '<button class="area-chip active" type="button" data-area="' +
        ALL_FILTER +
        '">Todas las áreas</button>' +
        allAreas
          .map(function (area) {
            return (
              '<button class="area-chip" type="button" data-area="' +
              area +
              '">' +
              area +
              "</button>"
            );
          })
          .join("");
    } else {
      var programInfo = getProgramInfo(catalogState.category, catalogState.program);
      if (!programInfo) {
        areaRow.innerHTML = "";
        return;
      }
      areaRow.innerHTML =
        '<button class="area-chip ' +
        (catalogState.area === ALL_FILTER ? "active" : "") +
        '" type="button" data-area="' +
        ALL_FILTER +
        '">Todas las áreas <span>' +
        countBooksByProgram(catalogState.program) +
        "</span></button>" +
        programInfo.areas
          .map(function (area) {
            return (
              '<button class="area-chip ' +
              (catalogState.area === area ? "active" : "") +
              '" type="button" data-area="' +
              area +
              '">' +
              area +
              " <span>" +
              countBooksByArea(catalogState.program, area) +
              "</span></button>"
            );
          })
          .join("");
    }
  }

  function selectCategory(categoryId) {
    var category = getCategoryInfo(categoryId);
    if (!category) return;

    catalogState.category = categoryId;
    catalogState.program = ALL_FILTER;
    catalogState.area = ALL_FILTER;
    catalogState.search = "";
    catalogSearch.value = "";

    selectedCategoryTitle.style.setProperty("--category-accent", category.accent);
    selectedCategoryTitle.innerHTML =
      categoryIconMarkup(category.icon, "category-title-icon") +
      "<span>" +
      category.label +
      "</span>";
    selectedCategoryDescription.textContent =
      category.description +
      " Selecciona un programa y luego un área para encontrar más rápido el libro físico.";
    categoryGrid.style.display = "none";
    catalogPanel.classList.add("show");
    renderPrograms(categoryId);
    renderAreas();
    renderBooks();
  }

  function showCategories() {
    catalogState.category = null;
    catalogState.program = ALL_FILTER;
    catalogState.area = ALL_FILTER;
    catalogState.search = "";
    catalogSearch.value = "";
    categoryGrid.style.display = "grid";
    catalogPanel.classList.remove("show");
    catalogEmpty.classList.remove("show");
    subcategoryRow.innerHTML = "";
    if (areaRow) areaRow.innerHTML = "";
  }

  function renderBooks() {
    var term = normalizeText(catalogState.search.trim());
    var filtered = books.filter(function (book) {
      var matchesCategory = book.category === catalogState.category;
      var matchesProgram =
        catalogState.program === ALL_FILTER || book.program === catalogState.program;
      var matchesArea = catalogState.area === ALL_FILTER || book.area === catalogState.area;
      var matchesTerm = !term || bookSearchTextById.get(book.id).indexOf(term) > -1;
      return matchesCategory && matchesProgram && matchesArea && matchesTerm;
    });

    catalogGrid.innerHTML = filtered
      .map(function (book) {
        var borrowed = book.totalCopies - book.availableCopies;
        return (
          "" +
          '<button class="book-card" data-category="' +
          book.category +
          '" data-program="' +
          book.program +
          '" data-id="' +
          book.id +
          '" type="button">' +
          '<span class="book-tab">' +
          programLabels[book.program] +
          "</span>" +
          '<span class="book-card-badges">' +
          '<span class="book-badge">' +
          book.badge +
          "</span>" +
          (book.digitalUrl ? '<span class="book-digital-flag">📖 Digital</span>' : "") +
          "</span>" +
          '<span class="book-title">' +
          book.title +
          "</span>" +
          '<span class="book-author">' +
          book.author +
          " · " +
          book.year +
          "</span>" +
          '<span class="book-area">Área: ' +
          book.area +
          "</span>" +
          '<span class="book-meta"><span class="book-code">' +
          book.code +
          "</span>" +
          statusMarkup(book) +
          "</span>" +
          '<span class="copy-summary">' +
          book.availableCopies +
          " de " +
          book.totalCopies +
          " disponibles · " +
          borrowed +
          " prestadas</span>" +
          "</button>"
        );
      })
      .join("");

    catalogEmpty.classList.toggle("show", filtered.length === 0);
    if (catalogResultSummary) {
      var label =
        filtered.length === 1 ? "1 libro encontrado" : filtered.length + " libros encontrados";
      var activeFilters = [];
      if (catalogState.program !== ALL_FILTER)
        activeFilters.push(programLabels[catalogState.program]);
      if (catalogState.area !== ALL_FILTER) activeFilters.push(catalogState.area);
      if (catalogState.search.trim())
        activeFilters.push("búsqueda: “" + catalogState.search.trim() + "”");
      catalogResultSummary.textContent =
        label + (activeFilters.length ? " · " + activeFilters.join(" · ") : "");
    }
    if (catalogSearchClear) {
      catalogSearchClear.classList.toggle("visible", Boolean(catalogState.search.trim()));
    }
  }

  function refreshCatalogAvailability() {
    renderCategories();
    if (!catalogState.category) return;

    renderPrograms(catalogState.category);
    renderAreas();
    renderBooks();
  }

  categoryGrid.addEventListener("click", function (event) {
    var card = event.target.closest("[data-category]");
    if (card) selectCategory(card.getAttribute("data-category"));
  });

  subcategoryRow.addEventListener("click", function (event) {
    var chip = event.target.closest("[data-program]");
    if (!chip) return;

    catalogState.program = chip.getAttribute("data-program");
    catalogState.area = ALL_FILTER;
    renderPrograms(catalogState.category);
    renderAreas();
    renderBooks();
  });

  areaRow.addEventListener("click", function (event) {
    var chip = event.target.closest("[data-area]");
    if (!chip) return;

    catalogState.area = chip.getAttribute("data-area");
    forEachElement(areaRow.querySelectorAll(".area-chip"), function (areaChip) {
      areaChip.classList.toggle("active", areaChip === chip);
    });
    renderBooks();
  });

  catalogGrid.addEventListener("click", function (event) {
    var card = event.target.closest("[data-id]");
    if (card) openModal(getDataId(card, "data-id"));
  });

  backToCategories.addEventListener("click", showCategories);

  catalogSearch.addEventListener("input", function (e) {
    catalogState.search = e.target.value;
    renderBooks();
  });

  catalogSearchClear.addEventListener("click", function () {
    catalogState.search = "";
    catalogSearch.value = "";
    renderBooks();
    catalogSearch.focus();
  });

  emptyReset.addEventListener("click", function () {
    catalogState.program = ALL_FILTER;
    catalogState.area = ALL_FILTER;
    catalogState.search = "";
    catalogSearch.value = "";
    renderPrograms(catalogState.category);
    renderAreas();
    renderBooks();
    catalogSearch.focus();
  });

  function matchingBooks(value) {
    var term = normalizeText(value.trim());
    if (!term) return [];
    return books.filter(function (book) {
      return bookSearchTextById.get(book.id).indexOf(term) > -1;
    });
  }

  var heroSuggestionsAreOpen = false;

  function setHeroSuggestionsOpen(isOpen) {
    if (heroSuggestionsAreOpen === isOpen) return;

    heroSuggestionsAreOpen = isOpen;
    heroSuggestions.classList.toggle("show", isOpen);
    heroSearchInput.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("hero-suggestions-open", isOpen);

    if (isOpen) {
      requestAnimationFrame(function () {
        var dropdownHeight = heroSuggestions.scrollHeight;
        document.documentElement.style.setProperty(
          "--hero-suggestions-space",
          dropdownHeight + 24 + "px",
        );
      });
    } else {
      document.documentElement.style.setProperty("--hero-suggestions-space", "0px");
    }
  }

  function openBookFromSearch(book, searchValue) {
    selectCategory(book.category);
    catalogState.program = book.program;
    catalogState.area = ALL_FILTER;
    catalogState.search = searchValue || book.title;
    catalogSearch.value = catalogState.search;
    renderPrograms(catalogState.category);
    renderAreas();
    renderBooks();
    setHeroSuggestionsOpen(false);
    document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
  }

  function renderHeroSuggestions() {
    var value = heroSearchInput.value.trim();
    var matches = matchingBooks(value).slice(0, 5);
    if (!value || matches.length === 0) {
      heroSuggestions.innerHTML = "";
      setHeroSuggestionsOpen(false);
      return;
    }
    heroSuggestions.innerHTML = matches
      .map(function (book) {
        return (
          '<button aria-selected="false" type="button" role="option" data-book-id="' +
          book.id +
          '"><strong>' +
          book.title +
          "</strong><span>" +
          book.author +
          " · " +
          programLabels[book.program] +
          "</span></button>"
        );
      })
      .join("");
    setHeroSuggestionsOpen(true);
  }

  heroSearchInput.addEventListener("input", renderHeroSuggestions);
  heroSuggestions.addEventListener("click", function (event) {
    var option = event.target.closest("[data-book-id]");
    if (!option) return;

    var book = findBookById(getDataId(option, "data-book-id"));
    if (book) openBookFromSearch(book, heroSearchInput.value.trim());
  });

  heroSuggestions.addEventListener("focusin", function (event) {
    var activeOption = event.target.closest('[role="option"]');
    forEachElement(heroSuggestions.querySelectorAll('[role="option"]'), function (option) {
      option.setAttribute("aria-selected", String(option === activeOption));
    });
  });

  heroSuggestions.addEventListener("keydown", function (event) {
    var options = Array.prototype.slice.call(heroSuggestions.querySelectorAll('[role="option"]'));
    if (!options.length) return;

    var currentIndex = options.indexOf(document.activeElement);
    var nextIndex = currentIndex;

    if (event.key === "ArrowDown") nextIndex = (currentIndex + 1) % options.length;
    else if (event.key === "ArrowUp")
      nextIndex = (currentIndex - 1 + options.length) % options.length;
    else if (event.key === "Home") nextIndex = 0;
    else if (event.key === "End") nextIndex = options.length - 1;
    else if (event.key === "Escape") {
      event.preventDefault();
      setHeroSuggestionsOpen(false);
      heroSearchInput.focus();
      return;
    } else {
      return;
    }

    event.preventDefault();
    options[nextIndex].focus();
  });

  heroSearchInput.addEventListener("keydown", function (e) {
    if (
      (e.key === "ArrowDown" || e.key === "ArrowUp") &&
      heroSuggestions.classList.contains("show")
    ) {
      e.preventDefault();
      var options = heroSuggestions.querySelectorAll('[role="option"]');
      var target = e.key === "ArrowDown" ? options[0] : options[options.length - 1];
      if (target) target.focus();
    }
  });

  document.getElementById("heroSearchForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var val = heroSearchInput.value.trim();
    var term = normalizeText(val);

    if (!term) {
      showToast("Escribe un título, autor o tema antes de buscar.");
      document.getElementById("heroSearchInput").focus();
      return;
    }

    var foundBook = matchingBooks(val)[0];

    if (foundBook) {
      openBookFromSearch(foundBook, val);
    } else {
      showToast("No encontramos coincidencias exactas. Prueba entrando a una facultad.");
    }

    if (!foundBook) document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
  });

  forEachElement(document.querySelectorAll(".hero-chips button"), function (btn) {
    btn.addEventListener("click", function () {
      selectCategory(btn.getAttribute("data-quick"));
      document.getElementById("catalogo").scrollIntoView({ behavior: "smooth" });
    });
  });

  renderCategories();

  var serviceData = {
    prestamo: {
      title: "Préstamo a domicilio",
      intro:
        "Permite retirar materiales físicos de la colección general para consultarlos fuera de la biblioteca.",
      items: [
        "Presentar el carné institucional vigente al momento del retiro.",
        "El préstamo regular es de 8 días hábiles.",
        "La renovación está sujeta a que el ejemplar no tenga reservas pendientes.",
        "El material debe devolverse en las mismas condiciones en que fue entregado.",
      ],
      note: "La información es demostrativa y puede ajustarse al reglamento oficial de la biblioteca.",
    },
    salas: {
      title: "Salas de estudio grupal",
      intro:
        "Espacios pensados para reuniones académicas, trabajos colaborativos y preparación de exposiciones.",
      items: [
        "Capacidad recomendada de 3 a 8 estudiantes.",
        "Reserva por bloques de hasta 2 horas.",
        "Incluyen pizarra, mesa de trabajo y conexión eléctrica.",
        "Se solicita mantener un volumen moderado y entregar el espacio organizado.",
      ],
      note: "La reserva mostrada en esta página es informativa; puede conectarse posteriormente con el procedimiento institucional.",
    },
    disponibilidad: {
      title: "Consulta de disponibilidad",
      intro:
        "El catálogo permite conocer el estado actual de cada ejemplar antes de desplazarte a la biblioteca.",
      items: [
        "Disponible: existe al menos una copia para préstamo.",
        "Prestado: todas las copias están fuera de la biblioteca.",
        "La ficha indica copias totales, disponibles y prestadas.",
        "También muestra ubicación, código topográfico y fecha estimada de devolución cuando aplica.",
      ],
      note: "Los datos actuales son parte de la demostración local del proyecto y no requieren una base de datos.",
    },
    investigacion: {
      title: "Asesoría en investigación",
      intro:
        "Orientación para buscar, seleccionar y organizar fuentes académicas de manera más efectiva.",
      items: [
        "Definición de palabras clave y ecuaciones de búsqueda.",
        "Localización de libros, artículos y documentos confiables.",
        "Organización inicial del marco teórico.",
        "Orientación básica para citas, referencias y evaluación de fuentes.",
      ],
      note: "La asesoría acompaña el proceso de investigación, pero no reemplaza las indicaciones del docente o tutor del trabajo.",
    },
    tutorias: {
      title: "Tutorías académicas",
      intro:
        "Espacios de acompañamiento para reforzar temas vistos en clase y resolver dudas puntuales.",
      tutoring: true,
      note: "Horarios de ejemplo para el prototipo. Pueden modificarse directamente en el archivo js/script.js.",
    },
    interbibliotecario: {
      title: "Préstamo interbibliotecario",
      intro:
        "Facilita la consulta de materiales que no forman parte de la colección local mediante bibliotecas aliadas.",
      items: [
        "Verifica primero que el título no esté disponible en el catálogo institucional.",
        "Entrega los datos bibliográficos completos del material solicitado.",
        "La disponibilidad y el tiempo de entrega dependen de la biblioteca propietaria.",
        "Algunos materiales solo pueden consultarse dentro de las instalaciones.",
      ],
      note: "La aprobación del préstamo depende de las políticas y convenios vigentes entre las instituciones.",
    },
  };

  var serviceOverlay = document.getElementById("serviceModalOverlay");
  var serviceClose = document.getElementById("serviceModalClose");
  var serviceAction = document.getElementById("serviceModalAction");
  var serviceLastFocus = null;

  function serviceContentMarkup(service) {
    if (service.tutoring) {
      return (
        '<table class="tutoring-table"><thead><tr><th>Área</th><th>Día</th><th>Horario</th></tr></thead><tbody>' +
        "<tr><td>Matemáticas y cálculo</td><td>Martes y jueves</td><td>3:00–5:00 p. m.</td></tr>" +
        "<tr><td>Programación</td><td>Miércoles</td><td>2:00–4:00 p. m.</td></tr>" +
        "<tr><td>Física</td><td>Viernes</td><td>10:00 a. m.–12:00 m.</td></tr>" +
        "<tr><td>Lectura y escritura</td><td>Lunes</td><td>4:00–6:00 p. m.</td></tr>" +
        "</tbody></table>"
      );
    }
    return (
      '<ul class="service-detail-list">' +
      service.items
        .map(function (item) {
          return "<li>" + item + "</li>";
        })
        .join("") +
      "</ul>"
    );
  }

  function openServiceModal(serviceId) {
    var service = serviceData[serviceId];
    if (!service) return;
    serviceLastFocus = document.activeElement;
    document.getElementById("serviceModalTitle").textContent = service.title;
    document.getElementById("serviceModalIntro").textContent = service.intro;
    document.getElementById("serviceModalContent").innerHTML = serviceContentMarkup(service);
    document.getElementById("serviceModalNote").textContent = service.note;
    serviceOverlay.classList.add("open");
    serviceOverlay.setAttribute("aria-hidden", "false");
    serviceClose.focus();
  }

  function closeServiceModal() {
    if (!serviceOverlay.classList.contains("open")) return;
    serviceOverlay.classList.remove("open");
    serviceOverlay.setAttribute("aria-hidden", "true");
    if (serviceLastFocus && typeof serviceLastFocus.focus === "function") serviceLastFocus.focus();
    serviceLastFocus = null;
  }

  forEachElement(document.querySelectorAll(".service-card[data-service]"), function (card) {
    card.addEventListener("click", function () {
      openServiceModal(card.getAttribute("data-service"));
    });
  });
  serviceClose.addEventListener("click", closeServiceModal);
  serviceAction.addEventListener("click", closeServiceModal);
  serviceOverlay.addEventListener("click", function (e) {
    if (e.target === serviceOverlay) closeServiceModal();
  });

  var overlay = document.getElementById("modalOverlay");
  var modalReserve = document.getElementById("modalReserve");
  var modalClose = document.getElementById("modalClose");
  var activeBookId = null;
  var lastFocusedElement = null;

  function fillModal(book) {
    var borrowed = book.totalCopies - book.availableCopies;
    var session = circulation.getSession();
    var activeMovement = circulation.activeRecordForBook(book.id, session.id);
    document.getElementById("modalTab").textContent = programLabels[book.program];
    document.getElementById("modalTitle").textContent = book.title;
    document.getElementById("modalAuthor").textContent = book.author;
    document.getElementById("modalAuthorFicha").textContent = book.author;
    document.getElementById("modalYear").textContent = book.year;
    document.getElementById("modalCode").textContent = book.code;
    document.getElementById("modalISBN").textContent = book.isbn;
    document.getElementById("modalCategory").textContent = categoryLabels[book.category];
    document.getElementById("modalProgram").textContent = programLabels[book.program];
    document.getElementById("modalArea").textContent = book.area;
    document.getElementById("modalLocation").textContent = book.location;
    document.getElementById("modalTotalCopies").textContent = book.totalCopies;
    document.getElementById("modalAvailableCopies").textContent = book.availableCopies;
    document.getElementById("modalBorrowedCopies").textContent = borrowed;
    document.getElementById("modalSynopsis").textContent = book.synopsis;
    document.getElementById("modalBadges").innerHTML =
      "<span>" + book.badge + "</span><span>Catálogo físico</span>";

    var statusEl = document.getElementById("modalStatus");
    statusEl.className = "status-dot " + (book.availableCopies > 0 ? "disponible" : "prestado");
    statusEl.textContent = book.availableCopies > 0 ? "Disponible" : "Prestado";

    var returnDate = document.getElementById("modalReturnDate");
    if (book.availableCopies === 0 && book.returnDate) {
      returnDate.textContent = "Fecha estimada de devolución: " + book.returnDate;
      returnDate.style.display = "block";
    } else {
      returnDate.textContent = "";
      returnDate.style.display = "none";
    }

    modalReserve.classList.remove("waiting");
    modalReserve.disabled = false;
    if (session.role === "admin") {
      modalReserve.textContent = "Las solicitudes se crean desde el perfil estudiante";
      modalReserve.disabled = true;
    } else if (activeMovement) {
      modalReserve.textContent = circulation.statusLabels[activeMovement.status];
      modalReserve.disabled = true;
    } else if (book.availableCopies === 0) {
      modalReserve.textContent = "Todas las copias están prestadas";
      modalReserve.classList.add("waiting");
      modalReserve.disabled = true;
    } else {
      modalReserve.textContent = "Solicitar préstamo físico";
    }

    updateFavoriteButton(book.id);

    var digitalBtn = document.getElementById("modalDigital");
    if (book.digitalUrl) {
      digitalBtn.style.display = "flex";
      digitalBtn.onclick = function () {
        openPdfViewer(book.digitalUrl, book.title);
      };
    } else {
      digitalBtn.style.display = "none";
      digitalBtn.onclick = null;
    }
  }

  function openModal(id) {
    var book = findBookById(id);
    if (!book) return;
    activeBookId = id;
    addRecentBook(id);
    lastFocusedElement = document.activeElement;
    fillModal(book);
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    modalClose.focus();
  }

  function closeModal() {
    if (!overlay.classList.contains("open")) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    activeBookId = null;
    if (lastFocusedElement && typeof lastFocusedElement.focus === "function") {
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  modalClose.addEventListener("click", closeModal);
  overlay.addEventListener("click", function (e) {
    if (e.target === overlay) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      closeModal();
      closeServiceModal();
    }
  });

  modalReserve.addEventListener("click", function () {
    var book = findBookById(activeBookId);
    if (!book) return;

    try {
      circulation.requestLoan(book.id);
      renderCirculation();
      fillModal(book);
      showToast("Solicitud enviada. La biblioteca debe aprobarla antes de separar una copia.");
    } catch (error) {
      showToast(error.message);
    }
  });

  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg) {
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.classList.remove("show");
    }, 3800);
  }

  document.getElementById("suggestForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var msg = document.getElementById("formMsg");
    msg.style.color = "#3F7D58";
    msg.textContent =
      "¡Gracias! Tu sugerencia de libro físico fue enviada al equipo de biblioteca.";
    msg.classList.add("show");
    this.reset();
    showToast("Sugerencia de libro enviada con éxito.");
  });

  var header = document.getElementById("siteHeader");

  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", function () {
    var isOpen = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });
  forEachElement(mainNav.querySelectorAll("a"), function (a) {
    a.addEventListener("click", function () {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", function (e) {
    if (
      mainNav.classList.contains("open") &&
      !mainNav.contains(e.target) &&
      !navToggle.contains(e.target)
    ) {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
    if (!document.getElementById("heroSearchForm").contains(e.target)) {
      setHeroSuggestionsOpen(false);
    }
  });

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") {
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
      setHeroSuggestionsOpen(false);
    }
  });

  var navLinks = Array.prototype.slice.call(mainNav.querySelectorAll('a[href^="#"]'));
  var navSections = navLinks
    .map(function (link) {
      return document.querySelector(link.getAttribute("href"));
    })
    .filter(Boolean);
  var sectionObserver = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          navLinks.forEach(function (link) {
            var active = link.getAttribute("href") === "#" + entry.target.id;
            link.classList.toggle("active", active);
            if (active) link.setAttribute("aria-current", "page");
            else link.removeAttribute("aria-current");
          });
        }
      });
    },
    { rootMargin: "-35% 0px -55% 0px", threshold: 0 },
  );
  navSections.forEach(function (section) {
    sectionObserver.observe(section);
  });

  /* ============ CIRCULACIÓN DEL ESTUDIANTE ============ */
  var reservationsButton = document.getElementById("misReservasBtn");
  var reservationsPanel = document.getElementById("misReservasPanel");
  var reservationsClose = document.getElementById("misReservasClose");
  var reservationsList = document.getElementById("misReservasList");
  var reservationsEmpty = document.getElementById("misReservasEmpty");
  var reservationsCount = document.getElementById("misReservasCount");

  function formatMovementDate(value, includeTime) {
    if (!value) return "";
    return new Intl.DateTimeFormat("es-CO", {
      timeZone: "America/Bogota",
      day: "numeric",
      month: "short",
      year: "numeric",
      hour: includeTime ? "numeric" : undefined,
      minute: includeTime ? "2-digit" : undefined,
    }).format(new Date(value));
  }

  function movementAction(record) {
    if (
      record.status === circulation.status.PENDING ||
      record.status === circulation.status.APPROVED
    ) {
      return (
        '<button type="button" data-movement-action="cancel" data-movement-id="' +
        record.id +
        '">Cancelar</button>'
      );
    }
    if (record.status === circulation.status.LOANED) {
      return (
        '<button class="primary" type="button" data-movement-action="request-return" data-movement-id="' +
        record.id +
        '">Solicitar devolución</button>'
      );
    }
    return "";
  }

  function movementMarkup(record) {
    var book = findBookById(record.bookId);
    if (!book) return "";
    var dateLine = record.dueAt
      ? "Vence el " + formatMovementDate(record.dueAt, false)
      : "Solicitado el " + formatMovementDate(record.requestedAt, false);

    return (
      '<li class="movement-item">' +
      '<div class="movement-item-top"><span class="movement-status status-' +
      record.status +
      '">' +
      circulation.statusLabels[record.status] +
      "</span><small>" +
      dateLine +
      "</small></div>" +
      '<div class="reserva-info"><strong>' +
      book.title +
      "</strong><span>" +
      book.author +
      " · " +
      book.code +
      "</span><small>" +
      book.location +
      "</small></div>" +
      '<div class="movement-actions">' +
      movementAction(record) +
      "</div>" +
      "</li>"
    );
  }

  function studentMovements() {
    var session = circulation.getSession();
    if (session.role !== "student") return [];
    return circulation
      .list()
      .filter(function (record) {
        return record.studentId === session.id;
      })
      .reverse();
  }

  function renderCirculation() {
    var movements = studentMovements();
    var activeCount = movements.filter(circulation.isOpen).length;
    if (reservationsCount) reservationsCount.textContent = activeCount;
    if (!reservationsList) return;

    reservationsEmpty.style.display = movements.length ? "none" : "block";
    reservationsList.innerHTML = movements.map(movementMarkup).join("");
    renderAdminDashboard();
    updateCatalogMetrics();
  }

  function closeReservationsPanel() {
    reservationsPanel.classList.remove("open");
    reservationsButton.setAttribute("aria-expanded", "false");
  }

  function finishMovementUpdate(record, message) {
    var book = record && findBookById(record.bookId);
    renderCirculation();
    refreshCatalogAvailability();
    if (book && activeBookId === book.id) fillModal(book);
    showToast(message);
  }

  function handleStudentMovement(action, movementId) {
    try {
      if (action === "cancel") {
        finishMovementUpdate(circulation.cancel(movementId), "Solicitud cancelada correctamente.");
      } else if (action === "request-return") {
        finishMovementUpdate(
          circulation.requestReturn(movementId),
          "Devolución reportada. Falta la confirmación de biblioteca.",
        );
      }
    } catch (error) {
      showToast(error.message);
    }
  }

  if (reservationsButton) {
    reservationsButton.addEventListener("click", function () {
      var isOpen = reservationsPanel.classList.toggle("open");
      reservationsButton.setAttribute("aria-expanded", String(isOpen));
    });
  }

  if (reservationsClose) reservationsClose.addEventListener("click", closeReservationsPanel);

  if (reservationsList) {
    reservationsList.addEventListener("click", function (event) {
      var actionButton = event.target.closest("[data-movement-action]");
      if (actionButton)
        handleStudentMovement(
          actionButton.getAttribute("data-movement-action"),
          actionButton.getAttribute("data-movement-id"),
        );
    });
  }

  /* ============ PERFILES DEMO Y PANEL ADMINISTRATIVO ============ */
  var accountButton = document.getElementById("accountBtn");
  var accountOverlay = document.getElementById("accountOverlay");
  var accountClose = document.getElementById("accountClose");
  var accountRoleLabel = document.getElementById("accountRoleLabel");
  var adminAccessButton = document.getElementById("adminAccessBtn");
  var adminPendingCount = document.getElementById("adminPendingCount");
  var adminPanel = document.getElementById("adminPanel");
  var adminPanelClose = document.getElementById("adminPanelClose");
  var adminBackdrop = document.getElementById("adminBackdrop");
  var adminKpis = document.getElementById("adminKpis");
  var adminQueue = document.getElementById("adminQueue");
  var adminQueueSummary = document.getElementById("adminQueueSummary");

  function closeAccountOverlay() {
    accountOverlay.classList.remove("open");
    accountOverlay.setAttribute("aria-hidden", "true");
  }

  function openAdminPanel() {
    if (circulation.getSession().role !== "admin") return;
    adminPanel.classList.add("open");
    adminPanel.setAttribute("aria-hidden", "false");
    adminBackdrop.classList.add("open");
    adminAccessButton.setAttribute("aria-expanded", "true");
  }

  function closeAdminPanel() {
    adminPanel.classList.remove("open");
    adminPanel.setAttribute("aria-hidden", "true");
    adminBackdrop.classList.remove("open");
    if (adminAccessButton) adminAccessButton.setAttribute("aria-expanded", "false");
  }

  function adminActionMarkup(record) {
    if (record.status === circulation.status.PENDING) {
      return (
        '<button class="primary" data-admin-action="approve" data-movement-id="' +
        record.id +
        '" type="button">Aprobar</button>' +
        '<button data-admin-action="reject" data-movement-id="' +
        record.id +
        '" type="button">Rechazar</button>'
      );
    }
    if (record.status === circulation.status.APPROVED) {
      return (
        '<button class="primary" data-admin-action="checkout" data-movement-id="' +
        record.id +
        '" type="button">Registrar entrega</button>'
      );
    }
    if (
      record.status === circulation.status.LOANED ||
      record.status === circulation.status.RETURN_REQUESTED
    ) {
      return (
        '<button class="primary" data-admin-action="confirm-return" data-movement-id="' +
        record.id +
        '" type="button">Confirmar devolución</button>'
      );
    }
    return "";
  }

  function adminMovementMarkup(record) {
    var book = findBookById(record.bookId);
    if (!book) return "";
    var metadata = record.dueAt
      ? "Vence: " + formatMovementDate(record.dueAt, false)
      : "Solicitud: " + formatMovementDate(record.requestedAt, true);

    return (
      '<article class="admin-movement status-' +
      record.status +
      '">' +
      '<div class="admin-movement-main"><span class="movement-status">' +
      circulation.statusLabels[record.status] +
      "</span>" +
      "<h4>" +
      book.title +
      "</h4><p>" +
      record.studentName +
      " · " +
      record.studentId +
      "</p><small>" +
      metadata +
      " · " +
      book.code +
      "</small></div>" +
      '<div class="admin-movement-actions">' +
      adminActionMarkup(record) +
      "</div>" +
      "</article>"
    );
  }

  function renderAdminDashboard() {
    if (!adminQueue || !adminKpis) return;
    var records = circulation.list();
    var openRecords = records.filter(circulation.isOpen).reverse();
    var pending = records.filter(function (record) {
      return record.status === circulation.status.PENDING;
    }).length;
    var loaned = records.filter(function (record) {
      return record.status === circulation.status.LOANED;
    }).length;
    var returns = records.filter(function (record) {
      return record.status === circulation.status.RETURN_REQUESTED;
    }).length;
    var overdue = records.filter(function (record) {
      return (
        record.status === circulation.status.LOANED &&
        record.dueAt &&
        new Date(record.dueAt) < new Date()
      );
    }).length;

    adminPendingCount.textContent = pending + returns;
    adminKpis.innerHTML = [
      { value: pending, label: "Por aprobar" },
      { value: loaned, label: "Préstamos activos" },
      { value: returns, label: "Devoluciones" },
      { value: overdue, label: "Vencidos" },
    ]
      .map(function (item) {
        return "<div><strong>" + item.value + "</strong><span>" + item.label + "</span></div>";
      })
      .join("");
    adminQueueSummary.textContent =
      openRecords.length +
      (openRecords.length === 1 ? " movimiento abierto" : " movimientos abiertos");
    adminQueue.innerHTML = openRecords.length
      ? openRecords.map(adminMovementMarkup).join("")
      : '<div class="admin-empty"><span aria-hidden="true">✓</span><h4>Todo al día</h4><p>No hay solicitudes o devoluciones pendientes.</p></div>';
  }

  function refreshRoleUi() {
    var session = circulation.getSession();
    var isAdmin = session.role === "admin";
    accountRoleLabel.textContent = isAdmin ? "Administrativo" : "Estudiante";
    accountButton.querySelector(".account-avatar").textContent = isAdmin ? "A" : "E";
    adminAccessButton.hidden = !isAdmin;
    reservationsButton.hidden = isAdmin;
    document.body.classList.toggle("admin-mode", isAdmin);
    forEachElement(document.querySelectorAll("[data-role-switch]"), function (button) {
      var isCurrent = button.getAttribute("data-role-switch") === session.role;
      button.classList.toggle("active", isCurrent);
      button.setAttribute("aria-pressed", String(isCurrent));
    });
    if (isAdmin) closeReservationsPanel();
    else closeAdminPanel();
    if (activeBookId) {
      var book = findBookById(activeBookId);
      if (book) fillModal(book);
    }
    renderCirculation();
  }

  function runAdminAction(action, movementId) {
    try {
      var updated;
      var message;
      if (action === "approve") {
        updated = circulation.approve(movementId);
        message = "Préstamo aprobado; una copia quedó apartada.";
      } else if (action === "reject") {
        updated = circulation.reject(movementId);
        message = "Solicitud rechazada.";
      } else if (action === "checkout") {
        updated = circulation.registerCheckout(movementId);
        message = "Entrega registrada con fecha de devolución en 8 días hábiles.";
      } else if (action === "confirm-return") {
        updated = circulation.confirmReturn(movementId);
        message = "Devolución confirmada; la copia volvió a estar disponible.";
      }
      if (updated) finishMovementUpdate(updated, message);
    } catch (error) {
      showToast(error.message);
    }
  }

  accountButton.addEventListener("click", function () {
    accountOverlay.classList.add("open");
    accountOverlay.setAttribute("aria-hidden", "false");
    accountClose.focus();
  });
  accountClose.addEventListener("click", closeAccountOverlay);
  accountOverlay.addEventListener("click", function (event) {
    if (event.target === accountOverlay) closeAccountOverlay();
  });
  forEachElement(document.querySelectorAll("[data-role-switch]"), function (button) {
    button.addEventListener("click", function () {
      var profile = circulation.switchRole(button.getAttribute("data-role-switch"));
      refreshRoleUi();
      closeAccountOverlay();
      if (profile.role === "admin") openAdminPanel();
      showToast(
        "Perfil cambiado a " + (profile.role === "admin" ? "administrativo" : "estudiante") + ".",
      );
    });
  });
  adminAccessButton.addEventListener("click", openAdminPanel);
  adminPanelClose.addEventListener("click", closeAdminPanel);
  adminBackdrop.addEventListener("click", closeAdminPanel);
  adminQueue.addEventListener("click", function (event) {
    var actionButton = event.target.closest("[data-admin-action]");
    if (actionButton)
      runAdminAction(
        actionButton.getAttribute("data-admin-action"),
        actionButton.getAttribute("data-movement-id"),
      );
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      closeAccountOverlay();
      closeAdminPanel();
    }
  });

  refreshRoleUi();

  /* ============ UTILIDADES DE EXPERIENCIA ============ */
  var backToTopButton = document.getElementById("backToTopBtn");
  var connectionStatus = document.getElementById("connectionStatus");

  function updateConnectionStatus() {
    if (connectionStatus) connectionStatus.classList.toggle("show", !navigator.onLine);
  }

  if (backToTopButton) {
    backToTopButton.addEventListener("click", function () {
      window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    });
  }

  window.addEventListener("online", updateConnectionStatus);
  window.addEventListener("offline", updateConnectionStatus);
  updateConnectionStatus();

  function animateCount(el) {
    var target = parseInt(el.getAttribute("data-count"), 10);
    if (reduceMotion) {
      el.textContent = target.toLocaleString("es-CO");
      return;
    }
    var startTime = null;
    function step(ts) {
      if (!startTime) startTime = ts;
      var progress = Math.min((ts - startTime) / 1200, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString("es-CO");
      if (progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString("es-CO");
    }
    requestAnimationFrame(step);
  }

  var revealEls = document.querySelectorAll(".reveal");
  var io = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          if (entry.target.classList.contains("stat")) {
            var num = entry.target.querySelector(".stat-num");
            if (num && !num.dataset.done) {
              num.dataset.done = "1";
              animateCount(num);
            }
          }
          io.unobserve(entry.target);
        }
      });
    },
    { threshold: 0.2 },
  );
  revealEls.forEach(function (el) {
    io.observe(el);
  });

  /* ============ MI BIBLIOTECA, FAVORITOS, TEMA Y RESPALDO ============ */
  var personalPanel = document.getElementById("miBibliotecaPanel");
  var personalBackdrop = document.getElementById("personalBackdrop");
  var personalButton = document.getElementById("miBibliotecaBtn");
  var personalClose = document.getElementById("miBibliotecaClose");
  var modalFavorite = document.getElementById("modalFavorite");
  var favoriteList = document.getElementById("favoriteList");
  var recentList = document.getElementById("recentList");
  var favoriteCount = document.getElementById("favoriteCount");
  var recentCount = document.getElementById("recentCount");
  var personalTabs = document.querySelectorAll("[data-personal-tab]");
  var personalTabPanels = document.querySelectorAll("[data-personal-panel]");

  function readStoredArray(key) {
    var value = storage.readJson(key, []);
    return Array.isArray(value) ? value : [];
  }

  function getFavorites() {
    return readStoredArray(STORAGE_KEYS.favorites).filter(function (bookId) {
      return Number.isInteger(bookId) && Boolean(findBookById(bookId));
    });
  }

  function getRecent() {
    return readStoredArray(STORAGE_KEYS.recent).filter(function (item) {
      return item && Number.isInteger(item.id) && Boolean(findBookById(item.id));
    });
  }

  function isFavorite(id) {
    return getFavorites().indexOf(id) > -1;
  }

  function updateFavoriteButton(id) {
    if (!modalFavorite) return;
    var saved = isFavorite(id);
    modalFavorite.classList.toggle("is-favorite", saved);
    modalFavorite.setAttribute("aria-pressed", String(saved));
    modalFavorite.textContent = saved ? "★ Guardado en favoritos" : "☆ Guardar en favoritos";
  }

  function toggleFavorite(id) {
    var list = getFavorites();
    var index = list.indexOf(id);

    if (index > -1) {
      list.splice(index, 1);
      showToast("Libro eliminado de favoritos.");
    } else {
      list.unshift(id);
      showToast("Libro guardado en favoritos.");
    }

    storage.writeJson(STORAGE_KEYS.favorites, list.slice(0, 100));
    updateFavoriteButton(id);
    renderPersonalLibrary();
  }

  function addRecentBook(id) {
    var list = getRecent().filter(function (item) {
      return item.id !== id;
    });
    list.unshift({ id: id, visitedAt: new Date().toISOString() });
    storage.writeJson(STORAGE_KEYS.recent, list.slice(0, 12));
    renderPersonalLibrary();
  }

  function personalBookMarkup(book, removable, dateText) {
    return (
      '<article class="personal-book" data-id="' +
      book.id +
      '">' +
      "<h3>" +
      book.title +
      "</h3>" +
      "<p>" +
      book.author +
      " · " +
      programLabels[book.program] +
      "</p>" +
      (dateText ? "<p>" + dateText + "</p>" : "") +
      '<div class="personal-book-actions">' +
      '<button class="personal-open" data-personal-open="' +
      book.id +
      '" type="button">Ver ficha</button>' +
      (removable
        ? '<button class="personal-remove" data-personal-remove="' +
          book.id +
          '" type="button">Quitar</button>'
        : "") +
      "</div>" +
      "</article>"
    );
  }

  function recentBookMarkup(item) {
    var book = findBookById(item.id);
    var visitedAt = new Date(item.visitedAt);
    var formattedDate = visitedAt.toLocaleString("es-CO", {
      day: "numeric",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
    return personalBookMarkup(book, false, "Consultado " + formattedDate);
  }

  function renderPersonalLibrary() {
    var favorites = getFavorites();
    var recent = getRecent();
    if (favoriteCount) favoriteCount.textContent = favorites.length;
    if (recentCount) recentCount.textContent = recent.length;

    if (favoriteList) {
      var favoriteBooks = favorites.map(findBookById).filter(Boolean);
      favoriteList.innerHTML = favoriteBooks.length
        ? favoriteBooks
            .map(function (book) {
              return personalBookMarkup(book, true, "");
            })
            .join("")
        : '<div class="personal-empty">Aún no has guardado libros.<br>Abre una ficha y pulsa “Guardar en favoritos”.</div>';
    }

    if (recentList) {
      recentList.innerHTML = recent.length
        ? recent.map(recentBookMarkup).join("")
        : '<div class="personal-empty">Tu historial aparecerá aquí cuando consultes libros.</div>';
    }
  }

  function openPersonalPanel() {
    personalPanel.classList.add("open");
    personalBackdrop.classList.add("show");
    personalPanel.setAttribute("aria-hidden", "false");
    personalButton.setAttribute("aria-expanded", "true");
    renderPersonalLibrary();
    personalClose.focus();
  }

  function closePersonalPanel() {
    personalPanel.classList.remove("open");
    personalBackdrop.classList.remove("show");
    personalPanel.setAttribute("aria-hidden", "true");
    personalButton.setAttribute("aria-expanded", "false");
  }

  if (personalButton) {
    personalButton.addEventListener("click", function () {
      if (personalPanel.classList.contains("open")) closePersonalPanel();
      else openPersonalPanel();
    });
  }
  if (personalClose) personalClose.addEventListener("click", closePersonalPanel);
  if (personalBackdrop) personalBackdrop.addEventListener("click", closePersonalPanel);
  if (modalFavorite) {
    modalFavorite.addEventListener("click", function () {
      if (activeBookId !== null) toggleFavorite(activeBookId);
    });
  }

  forEachElement(personalTabs, function (tab) {
    tab.addEventListener("click", function () {
      var selectedTab = tab.getAttribute("data-personal-tab");
      forEachElement(personalTabs, function (item) {
        var isSelected = item === tab;
        item.classList.toggle("active", isSelected);
        item.setAttribute("aria-selected", String(isSelected));
      });
      forEachElement(personalTabPanels, function (panel) {
        panel.classList.toggle("active", panel.getAttribute("data-personal-panel") === selectedTab);
      });
    });
  });

  if (personalPanel)
    personalPanel.addEventListener("click", function (event) {
      var openButton = event.target.closest("[data-personal-open]");
      var removeButton = event.target.closest("[data-personal-remove]");
      if (openButton) {
        closePersonalPanel();
        openModal(getDataId(openButton, "data-personal-open"));
      }
      if (removeButton) toggleFavorite(getDataId(removeButton, "data-personal-remove"));
    });

  var themeToggle = document.getElementById("themeToggle");
  var themeColorMeta = document.querySelector('meta[name="theme-color"]');

  function applyTheme(theme, animate) {
    if (animate) {
      document.documentElement.classList.add("theme-transition");
      window.setTimeout(function () {
        document.documentElement.classList.remove("theme-transition");
      }, 320);
    }
    document.documentElement.setAttribute("data-theme", theme);

    if (themeToggle) {
      var isDark = theme === "dark";
      themeToggle.innerHTML = '<span aria-hidden="true">' + (isDark ? "☀" : "☾") + "</span>";
      themeToggle.setAttribute("aria-label", isDark ? "Activar tema claro" : "Activar tema oscuro");
      themeToggle.setAttribute("title", isDark ? "Cambiar a modo claro" : "Cambiar a modo oscuro");
      themeToggle.setAttribute("aria-pressed", String(isDark));
    }

    if (themeColorMeta)
      themeColorMeta.setAttribute("content", theme === "dark" ? "#0b1411" : "#1F4B3F");
  }

  var storedTheme = storage.readText(STORAGE_KEYS.theme, "");
  var prefersDarkTheme =
    window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
  var preferredTheme = prefersDarkTheme ? "dark" : "light";
  var initialTheme =
    storedTheme === "dark" || storedTheme === "light" ? storedTheme : preferredTheme;
  applyTheme(initialTheme);

  if (themeToggle) {
    themeToggle.addEventListener("click", function () {
      var currentTheme = document.documentElement.getAttribute("data-theme");
      var nextTheme = currentTheme === "dark" ? "light" : "dark";
      applyTheme(nextTheme, true);
      storage.writeText(STORAGE_KEYS.theme, nextTheme);
    });
  }

  document.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      closePersonalPanel();
      heroSearchInput.focus();
      heroSearchInput.select();
    }
    if (e.key === "Escape") closePersonalPanel();
  });

  function downloadLocalData() {
    var data = storage.exportData();
    var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    var url = URL.createObjectURL(blob);
    var downloadLink = document.createElement("a");
    downloadLink.href = url;
    downloadLink.download = LOCAL_DATA_FILENAME;
    downloadLink.click();
    window.setTimeout(function () {
      URL.revokeObjectURL(url);
    }, 500);
    showToast("Respaldo exportado correctamente.");
  }

  function importLocalData(file) {
    var reader = new FileReader();
    reader.onload = function () {
      try {
        var data = JSON.parse(reader.result);
        if (!storage.importData(data)) throw new Error("Invalid backup");
        showToast("Respaldo importado. Recargando la página…");
        window.setTimeout(function () {
          location.reload();
        }, 700);
      } catch (error) {
        showToast("El archivo no es un respaldo válido.");
      }
    };
    reader.readAsText(file);
  }

  var exportDataButton = document.getElementById("exportDataBtn");
  var importDataInput = document.getElementById("importDataInput");
  var clearDataButton = document.getElementById("clearLocalDataBtn");

  if (exportDataButton) exportDataButton.addEventListener("click", downloadLocalData);

  if (importDataInput) {
    importDataInput.addEventListener("change", function () {
      var file = importDataInput.files && importDataInput.files[0];
      if (file) importLocalData(file);
    });
  }

  if (clearDataButton) {
    clearDataButton.addEventListener("click", function () {
      var confirmed = window.confirm(
        "¿Borrar circulación, perfil demo, favoritos, historial y progreso guardado en este navegador?",
      );
      if (!confirmed) return;

      storage.clear();
      location.reload();
    });
  }

  var digitalGrid = document.getElementById("digitalBooksGrid");
  var digitalEmpty = document.getElementById("digitalBooksEmpty");

  function digitalCoverMarkup(book) {
    if (book.digitalCover) {
      return (
        '<img class="digital-card-cover" src="' +
        book.digitalCover +
        '" alt="Portada de ' +
        book.title +
        '" loading="lazy">'
      );
    }
    return (
      '<div class="digital-card-cover generated-cover" role="img" aria-label="Portada generada para ' +
      book.title +
      '">' +
      "<span>Biblioteca digital</span><strong>" +
      book.title +
      "</strong><small>" +
      book.author +
      "</small>" +
      "</div>"
    );
  }

  function renderDigitalBooks() {
    if (!digitalGrid) return;

    var digitalBooks = books.filter(function (book) {
      return Boolean(book.digitalUrl);
    });
    digitalGrid.innerHTML = digitalBooks
      .map(function (book) {
        return (
          "" +
          '<article class="digital-catalog-card">' +
          '<div class="digital-card-heading">' +
          '<span class="book-tab">' +
          programLabels[book.program] +
          "</span>" +
          '<span class="digital-status-badge">📖 Digital</span>' +
          "</div>" +
          '<div class="digital-card-cover-wrap">' +
          digitalCoverMarkup(book) +
          "</div>" +
          '<h3 class="book-title">' +
          book.title +
          "</h3>" +
          '<p class="book-author">' +
          book.author +
          " · " +
          book.year +
          "</p>" +
          '<p class="book-area">Área: ' +
          book.area +
          "</p>" +
          '<p class="digital-card-synopsis">' +
          book.synopsis +
          "</p>" +
          '<div class="digital-card-meta">' +
          '<span class="book-code">' +
          book.code +
          "</span>" +
          '<span class="digital-availability">● En línea</span>' +
          "</div>" +
          '<div class="digital-book-actions">' +
          '<button class="digital-read-btn" data-digital-read="' +
          book.id +
          '" type="button">Leer ahora</button>' +
          '<button class="digital-details-btn" data-digital-details="' +
          book.id +
          '" type="button">Ver ficha</button>' +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    if (digitalEmpty) digitalEmpty.hidden = digitalBooks.length > 0;
  }

  if (digitalGrid) {
    digitalGrid.addEventListener("click", function (event) {
      var readButton = event.target.closest("[data-digital-read]");
      var detailsButton = event.target.closest("[data-digital-details]");

      if (readButton) {
        var book = findBookById(getDataId(readButton, "data-digital-read"));
        if (book) openPdfViewer(book.digitalUrl, book.title);
      }

      if (detailsButton) openModal(getDataId(detailsButton, "data-digital-details"));
    });
  }

  if (heroFeaturedRead) {
    heroFeaturedRead.addEventListener("click", function () {
      var featuredBook = findBookById(FEATURED_BOOK_ID);
      if (featuredBook && featuredBook.digitalUrl) {
        window.openPdfViewer(featuredBook.digitalUrl, featuredBook.title);
      }
    });
  }

  if (heroFeaturedDetails) {
    heroFeaturedDetails.addEventListener("click", function () {
      openModal(FEATURED_BOOK_ID);
    });
  }

  window.addEventListener("scroll", scheduleViewportUpdate, { passive: true });
  window.addEventListener("resize", scheduleViewportUpdate);

  renderDigitalBooks();
  renderPersonalLibrary();
  updateLibraryLiveStatus();
  updateTodayTutoringSummary();
  updateViewportUi();
  initializeHeroSpotlight();
  window.setInterval(updateLibraryLiveStatus, 60000);
})();

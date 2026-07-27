(function(){
  "use strict";

  var state = { category:null, program:"todos", area:"todos", search:"" };
  /* ============ CAPA AVANZADA SIN BASE DE DATOS ============ */
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) {
    window.addEventListener("load", function(){ navigator.serviceWorker.register("sw.js").catch(function(){}); });
  }
  var RESERVAS_KEY = "utrp_reservas_v2";
  function getReservas(){ try{ return JSON.parse(localStorage.getItem(RESERVAS_KEY) || "[]"); }catch(e){ return []; } }
  function saveReservas(list){ try{ localStorage.setItem(RESERVAS_KEY, JSON.stringify(list)); }catch(e){} }
  function applyStoredReservations(){
    getReservas().forEach(function(r){
      var book=books.filter(function(b){return b.id===r.id;})[0];
      if(book && book.availableCopies>0) book.availableCopies-=1;
    });
  }
  applyStoredReservations();

  var categoryGrid = document.getElementById("categoryGrid");
  var catalogPanel = document.getElementById("catalogPanel");
  var selectedCategoryTitle = document.getElementById("selectedCategoryTitle");
  var selectedCategoryDescription = document.getElementById("selectedCategoryDescription");
  var backToCategories = document.getElementById("backToCategories");
  var grid = document.getElementById("catalogGrid");
  var emptyMsg = document.getElementById("catalogEmpty");
  var catalogSearch = document.getElementById("catalogSearch");
  var subcategoryRow = document.getElementById("subcategoryRow");
  var areaRow = document.getElementById("areaRow");
  var catalogSearchClear = document.getElementById("catalogSearchClear");
  var catalogResultSummary = document.getElementById("catalogResultSummary");
  var emptyReset = document.getElementById("emptyReset");
  var heroSearchInput = document.getElementById("heroSearchInput");
  var heroSuggestions = document.getElementById("heroSuggestions");
  var heroSection = document.getElementById("hero");

  function normalizeText(text){
    return String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  }

  function getCategoryInfo(categoryId){
    return categories.filter(function(c){ return c.id === categoryId; })[0];
  }

  function getProgramInfo(categoryId, programId){
    var category = getCategoryInfo(categoryId);
    if(!category) return null;
    return category.programs.filter(function(p){ return p.id === programId; })[0];
  }

  function countBooksByCategory(categoryId){
    return books.filter(function(b){ return b.category === categoryId; }).length;
  }

  function countBooksByProgram(programId){
    return books.filter(function(b){ return b.program === programId; }).length;
  }

  function countBooksByArea(programId, area){
    return books.filter(function(b){ return b.program === programId && b.area === area; }).length;
  }

  function countCopies(categoryId){
    var filtered = books.filter(function(b){ return !categoryId || b.category === categoryId; });
    return filtered.reduce(function(total, book){ return total + book.availableCopies; }, 0);
  }

  function statusMarkup(book){
    return book.availableCopies > 0
      ? '<span class="status-dot disponible">Disponible</span>'
      : '<span class="status-dot prestado">Prestado</span>';
  }

  function renderCategories(){
    categoryGrid.innerHTML = categories.map(function(category){
      var programPreview = category.programs.map(function(program){
        return '<span>'+program.label+'</span>';
      }).join("");

      return '' +
        '<button class="category-card" type="button" data-category="'+category.id+'" style="--category-accent:'+category.accent+'">' +
          '<div>' +
            '<div class="category-icon">'+category.icon+'</div>' +
            '<h3>'+category.label+'</h3>' +
            '<p>'+category.description+'</p>' +
            '<div class="subcategory-preview">'+programPreview+'</div>' +
          '</div>' +
          '<div class="category-footer">' +
            '<span>Explorar programas</span>' +
            '<span class="category-count">'+countBooksByCategory(category.id)+' títulos · '+countCopies(category.id)+' copias libres</span>' +
          '</div>' +
        '</button>';
    }).join("");

    Array.prototype.forEach.call(categoryGrid.querySelectorAll(".category-card"), function(card){
      card.addEventListener("click", function(){ selectCategory(card.getAttribute("data-category")); });
    });
  }

  function renderPrograms(categoryId){
    var category = getCategoryInfo(categoryId);
    if(!category) return;

    var total = countBooksByCategory(categoryId);
    var html = '<button class="subcategory-chip '+(state.program === "todos" ? "active" : "")+'" type="button" data-program="todos">Todos los programas <span>'+total+'</span></button>';

    html += category.programs.map(function(program){
      return '<button class="subcategory-chip '+(state.program === program.id ? "active" : "")+'" type="button" data-program="'+program.id+'">'+program.label+' <span>'+countBooksByProgram(program.id)+'</span></button>';
    }).join("");

    subcategoryRow.innerHTML = html;

    Array.prototype.forEach.call(subcategoryRow.querySelectorAll(".subcategory-chip"), function(chip){
      chip.addEventListener("click", function(){
        state.program = chip.getAttribute("data-program");
        state.area = "todos";
        renderPrograms(state.category);
        renderAreas();
        renderBooks();
      });
    });
  }

  function renderAreas(){
    if(!areaRow) return;

    if(state.program === "todos"){
      var category = getCategoryInfo(state.category);
      var allAreas = [];
      if(category){
        category.programs.forEach(function(program){
          program.areas.forEach(function(area){ if(allAreas.indexOf(area) === -1) allAreas.push(area); });
        });
      }
      areaRow.innerHTML = '<button class="area-chip active" type="button" data-area="todos">Todas las áreas</button>' + allAreas.map(function(area){
        return '<button class="area-chip" type="button" data-area="'+area+'">'+area+'</button>';
      }).join("");
    } else {
      var programInfo = getProgramInfo(state.category, state.program);
      if(!programInfo){ areaRow.innerHTML = ""; return; }
      areaRow.innerHTML = '<button class="area-chip '+(state.area === "todos" ? "active" : "")+'" type="button" data-area="todos">Todas las áreas <span>'+countBooksByProgram(state.program)+'</span></button>' +
        programInfo.areas.map(function(area){
          return '<button class="area-chip '+(state.area === area ? "active" : "")+'" type="button" data-area="'+area+'">'+area+' <span>'+countBooksByArea(state.program, area)+'</span></button>';
        }).join("");
    }

    Array.prototype.forEach.call(areaRow.querySelectorAll(".area-chip"), function(chip){
      chip.addEventListener("click", function(){
        state.area = chip.getAttribute("data-area");
        Array.prototype.forEach.call(areaRow.querySelectorAll(".area-chip"), function(c){ c.classList.remove("active"); });
        chip.classList.add("active");
        renderBooks();
      });
    });
  }

  function selectCategory(categoryId){
    var category = getCategoryInfo(categoryId);
    if(!category) return;

    state.category = categoryId;
    state.program = "todos";
    state.area = "todos";
    state.search = "";
    catalogSearch.value = "";

    selectedCategoryTitle.textContent = category.icon + " " + category.label;
    selectedCategoryDescription.textContent = category.description + " Selecciona un programa y luego un área para encontrar más rápido el libro físico.";
    categoryGrid.style.display = "none";
    catalogPanel.classList.add("show");
    renderPrograms(categoryId);
    renderAreas();
    renderBooks();
  }

  function showCategories(){
    state.category = null;
    state.program = "todos";
    state.area = "todos";
    state.search = "";
    catalogSearch.value = "";
    categoryGrid.style.display = "grid";
    catalogPanel.classList.remove("show");
    emptyMsg.classList.remove("show");
    subcategoryRow.innerHTML = "";
    if(areaRow) areaRow.innerHTML = "";
  }

  function renderBooks(){
    var term = normalizeText(state.search.trim());
    var filtered = books.filter(function(book){
      var text = normalizeText(
        book.title + " " + book.author + " " + book.code + " " + book.isbn + " " +
        categoryLabels[book.category] + " " + programLabels[book.program] + " " + book.area + " " + book.badge
      );
      var matchesCategory = book.category === state.category;
      var matchesProgram = state.program === "todos" || book.program === state.program;
      var matchesArea = state.area === "todos" || book.area === state.area;
      var matchesTerm = !term || text.indexOf(term) > -1;
      return matchesCategory && matchesProgram && matchesArea && matchesTerm;
    });

    grid.innerHTML = filtered.map(function(book){
      var borrowed = book.totalCopies - book.availableCopies;
      return '' +
        '<button class="book-card" data-category="'+book.category+'" data-program="'+book.program+'" data-id="'+book.id+'" type="button">' +
          '<span class="book-tab">'+programLabels[book.program]+'</span>' +
          '<span class="book-card-badges">' +
            '<span class="book-badge">'+book.badge+'</span>' +
            (book.digitalUrl ? '<span class="book-digital-flag">📖 Digital</span>' : '') +
          '</span>' +
          '<span class="book-title">'+book.title+'</span>' +
          '<span class="book-author">'+book.author+' · '+book.year+'</span>' +
          '<span class="book-area">Área: '+book.area+'</span>' +
          '<span class="book-meta"><span class="book-code">'+book.code+'</span>'+statusMarkup(book)+'</span>' +
          '<span class="copy-summary">'+book.availableCopies+' de '+book.totalCopies+' disponibles · '+borrowed+' prestadas</span>' +
        '</button>';
    }).join("");

    emptyMsg.classList.toggle("show", filtered.length === 0);
    if(catalogResultSummary){
      var label = filtered.length === 1 ? "1 libro encontrado" : filtered.length + " libros encontrados";
      var activeFilters = [];
      if(state.program !== "todos") activeFilters.push(programLabels[state.program]);
      if(state.area !== "todos") activeFilters.push(state.area);
      if(state.search.trim()) activeFilters.push('búsqueda: “' + state.search.trim() + '”');
      catalogResultSummary.textContent = label + (activeFilters.length ? " · " + activeFilters.join(" · ") : "");
    }
    if(catalogSearchClear){
      catalogSearchClear.classList.toggle("visible", Boolean(state.search.trim()));
    }

    Array.prototype.forEach.call(grid.querySelectorAll(".book-card"), function(card){
      card.addEventListener("click", function(){ openModal(parseInt(card.getAttribute("data-id"), 10)); });
    });
  }

  backToCategories.addEventListener("click", showCategories);

  catalogSearch.addEventListener("input", function(e){
    state.search = e.target.value;
    renderBooks();
  });

  catalogSearchClear.addEventListener("click", function(){
    state.search = "";
    catalogSearch.value = "";
    renderBooks();
    catalogSearch.focus();
  });

  emptyReset.addEventListener("click", function(){
    state.program = "todos";
    state.area = "todos";
    state.search = "";
    catalogSearch.value = "";
    renderPrograms(state.category);
    renderAreas();
    renderBooks();
    catalogSearch.focus();
  });

  function matchingBooks(value){
    var term = normalizeText(value.trim());
    if(!term) return [];
    return books.filter(function(book){
      return normalizeText(book.title + " " + book.author + " " + book.code + " " + book.isbn + " " + categoryLabels[book.category] + " " + programLabels[book.program] + " " + book.area).indexOf(term) > -1;
    });
  }

  var heroSuggestionsAreOpen = false;

  function setHeroSuggestionsOpen(isOpen){
    if(heroSuggestionsAreOpen === isOpen) return;

    heroSuggestionsAreOpen = isOpen;
    heroSuggestions.classList.toggle("show", isOpen);
    heroSearchInput.setAttribute("aria-expanded", String(isOpen));
    document.body.classList.toggle("hero-suggestions-open", isOpen);

    if(isOpen){
      requestAnimationFrame(function(){
        var dropdownHeight = heroSuggestions.scrollHeight;
        document.documentElement.style.setProperty("--hero-suggestions-space", (dropdownHeight + 24) + "px");
      });
    } else {
      document.documentElement.style.setProperty("--hero-suggestions-space", "0px");
    }
  }

  function openBookFromSearch(book, searchValue){
    selectCategory(book.category);
    state.program = book.program;
    state.area = "todos";
    state.search = searchValue || book.title;
    catalogSearch.value = state.search;
    renderPrograms(state.category);
    renderAreas();
    renderBooks();
    setHeroSuggestionsOpen(false);
    document.getElementById("catalogo").scrollIntoView({behavior:"smooth"});
  }

  function renderHeroSuggestions(){
    var value = heroSearchInput.value.trim();
    var matches = matchingBooks(value).slice(0, 5);
    if(!value || matches.length === 0){
      heroSuggestions.innerHTML = "";
      setHeroSuggestionsOpen(false);
      return;
    }
    heroSuggestions.innerHTML = matches.map(function(book){
      return '<button type="button" role="option" data-book-id="'+book.id+'"><strong>'+book.title+'</strong><span>'+book.author+' · '+programLabels[book.program]+'</span></button>';
    }).join("");
    setHeroSuggestionsOpen(true);
    Array.prototype.forEach.call(heroSuggestions.querySelectorAll("button"), function(button){
      button.addEventListener("click", function(){
        var id = parseInt(button.getAttribute("data-book-id"), 10);
        var book = books.filter(function(item){ return item.id === id; })[0];
        if(book) openBookFromSearch(book, heroSearchInput.value.trim());
      });
    });
  }

  heroSearchInput.addEventListener("input", renderHeroSuggestions);
  heroSearchInput.addEventListener("keydown", function(e){
    if(e.key === "ArrowDown" && heroSuggestions.classList.contains("show")){
      e.preventDefault();
      var first = heroSuggestions.querySelector("button");
      if(first) first.focus();
    }
  });

  document.getElementById("heroSearchForm").addEventListener("submit", function(e){
    e.preventDefault();
    var val = heroSearchInput.value.trim();
    var term = normalizeText(val);

    if(!term){
      showToast("Escribe un título, autor o tema antes de buscar.");
      document.getElementById("heroSearchInput").focus();
      return;
    }

    var foundBook = matchingBooks(val)[0];

    if(foundBook){
      openBookFromSearch(foundBook, val);
    } else {
      showToast("No encontramos coincidencias exactas. Prueba entrando a una facultad.");
    }

    if(!foundBook) document.getElementById("catalogo").scrollIntoView({behavior:"smooth"});
  });

  Array.prototype.forEach.call(document.querySelectorAll(".hero-chips button"), function(btn){
    btn.addEventListener("click", function(){
      selectCategory(btn.getAttribute("data-quick"));
      document.getElementById("catalogo").scrollIntoView({behavior:"smooth"});
    });
  });

  renderCategories();

  var serviceData = {
    prestamo: {
      title: "Préstamo a domicilio",
      intro: "Permite retirar materiales físicos de la colección general para consultarlos fuera de la biblioteca.",
      items: ["Presentar el carné institucional vigente al momento del retiro.", "El préstamo regular es de 8 días hábiles.", "La renovación está sujeta a que el ejemplar no tenga reservas pendientes.", "El material debe devolverse en las mismas condiciones en que fue entregado."],
      note: "La información es demostrativa y puede ajustarse al reglamento oficial de la biblioteca."
    },
    salas: {
      title: "Salas de estudio grupal",
      intro: "Espacios pensados para reuniones académicas, trabajos colaborativos y preparación de exposiciones.",
      items: ["Capacidad recomendada de 3 a 8 estudiantes.", "Reserva por bloques de hasta 2 horas.", "Incluyen pizarra, mesa de trabajo y conexión eléctrica.", "Se solicita mantener un volumen moderado y entregar el espacio organizado."],
      note: "La reserva mostrada en esta página es informativa; puede conectarse posteriormente con el procedimiento institucional."
    },
    disponibilidad: {
      title: "Consulta de disponibilidad",
      intro: "El catálogo permite conocer el estado actual de cada ejemplar antes de desplazarte a la biblioteca.",
      items: ["Disponible: existe al menos una copia para préstamo.", "Prestado: todas las copias están fuera de la biblioteca.", "La ficha indica copias totales, disponibles y prestadas.", "También muestra ubicación, código topográfico y fecha estimada de devolución cuando aplica."],
      note: "Los datos actuales son parte de la demostración local del proyecto y no requieren una base de datos."
    },
    investigacion: {
      title: "Asesoría en investigación",
      intro: "Orientación para buscar, seleccionar y organizar fuentes académicas de manera más efectiva.",
      items: ["Definición de palabras clave y ecuaciones de búsqueda.", "Localización de libros, artículos y documentos confiables.", "Organización inicial del marco teórico.", "Orientación básica para citas, referencias y evaluación de fuentes."],
      note: "La asesoría acompaña el proceso de investigación, pero no reemplaza las indicaciones del docente o tutor del trabajo."
    },
    tutorias: {
      title: "Tutorías académicas",
      intro: "Espacios de acompañamiento para reforzar temas vistos en clase y resolver dudas puntuales.",
      tutoring: true,
      note: "Horarios de ejemplo para el prototipo. Pueden modificarse directamente en el archivo js/script.js."
    },
    interbibliotecario: {
      title: "Préstamo interbibliotecario",
      intro: "Facilita la consulta de materiales que no forman parte de la colección local mediante bibliotecas aliadas.",
      items: ["Verifica primero que el título no esté disponible en el catálogo institucional.", "Entrega los datos bibliográficos completos del material solicitado.", "La disponibilidad y el tiempo de entrega dependen de la biblioteca propietaria.", "Algunos materiales solo pueden consultarse dentro de las instalaciones."],
      note: "La aprobación del préstamo depende de las políticas y convenios vigentes entre las instituciones."
    }
  };

  var serviceOverlay = document.getElementById("serviceModalOverlay");
  var serviceClose = document.getElementById("serviceModalClose");
  var serviceAction = document.getElementById("serviceModalAction");
  var serviceLastFocus = null;

  function serviceContentMarkup(service){
    if(service.tutoring){
      return '<table class="tutoring-table"><thead><tr><th>Área</th><th>Día</th><th>Horario</th></tr></thead><tbody>' +
        '<tr><td>Matemáticas y cálculo</td><td>Martes y jueves</td><td>3:00–5:00 p. m.</td></tr>' +
        '<tr><td>Programación</td><td>Miércoles</td><td>2:00–4:00 p. m.</td></tr>' +
        '<tr><td>Física</td><td>Viernes</td><td>10:00 a. m.–12:00 m.</td></tr>' +
        '<tr><td>Lectura y escritura</td><td>Lunes</td><td>4:00–6:00 p. m.</td></tr>' +
        '</tbody></table>';
    }
    return '<ul class="service-detail-list">' + service.items.map(function(item){ return '<li>'+item+'</li>'; }).join('') + '</ul>';
  }

  function openServiceModal(serviceId){
    var service = serviceData[serviceId];
    if(!service) return;
    serviceLastFocus = document.activeElement;
    document.getElementById("serviceModalTitle").textContent = service.title;
    document.getElementById("serviceModalIntro").textContent = service.intro;
    document.getElementById("serviceModalContent").innerHTML = serviceContentMarkup(service);
    document.getElementById("serviceModalNote").textContent = service.note;
    serviceOverlay.classList.add("open");
    serviceOverlay.setAttribute("aria-hidden", "false");
    serviceClose.focus();
  }

  function closeServiceModal(){
    if(!serviceOverlay.classList.contains("open")) return;
    serviceOverlay.classList.remove("open");
    serviceOverlay.setAttribute("aria-hidden", "true");
    if(serviceLastFocus && typeof serviceLastFocus.focus === "function") serviceLastFocus.focus();
    serviceLastFocus = null;
  }

  Array.prototype.forEach.call(document.querySelectorAll(".service-card[data-service]"), function(card){
    card.addEventListener("click", function(){ openServiceModal(card.getAttribute("data-service")); });
  });
  serviceClose.addEventListener("click", closeServiceModal);
  serviceAction.addEventListener("click", closeServiceModal);
  serviceOverlay.addEventListener("click", function(e){ if(e.target === serviceOverlay) closeServiceModal(); });

  var overlay = document.getElementById("modalOverlay");
  var modalReserve = document.getElementById("modalReserve");
  var modalClose = document.getElementById("modalClose");
  var activeBookId = null;
  var lastFocusedElement = null;

  function fillModal(book){
    var borrowed = book.totalCopies - book.availableCopies;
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
    document.getElementById("modalBadges").innerHTML = '<span>'+book.badge+'</span><span>Catálogo físico</span>';

    var statusEl = document.getElementById("modalStatus");
    statusEl.className = "status-dot " + (book.availableCopies > 0 ? "disponible" : "prestado");
    statusEl.textContent = book.availableCopies > 0 ? "Disponible" : "Prestado";

    var returnDate = document.getElementById("modalReturnDate");
    if(book.availableCopies === 0 && book.returnDate){
      returnDate.textContent = "Fecha estimada de devolución: " + book.returnDate;
      returnDate.style.display = "block";
    } else {
      returnDate.textContent = "";
      returnDate.style.display = "none";
    }

    modalReserve.classList.remove("waiting");
    modalReserve.disabled = false;
    modalReserve.textContent = book.availableCopies > 0 ? "Reservar copia física" : "Todas las copias están prestadas";
    if(book.availableCopies === 0){
      modalReserve.classList.add("waiting");
      modalReserve.disabled = true;
    }

    updateFavoriteButton(book.id);

    var digitalBtn = document.getElementById("modalDigital");
    if(book.digitalUrl){
      digitalBtn.style.display = "flex";
      digitalBtn.onclick = function(){ openPdfViewer(book.digitalUrl, book.title); };
    } else {
      digitalBtn.style.display = "none";
      digitalBtn.onclick = null;
    }
  }

  function openModal(id){
    var book = books.filter(function(x){return x.id === id;})[0];
    if(!book) return;
    activeBookId = id;
    addRecentBook(id);
    lastFocusedElement = document.activeElement;
    fillModal(book);
    overlay.classList.add("open");
    overlay.setAttribute("aria-hidden", "false");
    modalClose.focus();
  }

  function closeModal(){
    if(!overlay.classList.contains("open")) return;
    overlay.classList.remove("open");
    overlay.setAttribute("aria-hidden", "true");
    activeBookId = null;
    if(lastFocusedElement && typeof lastFocusedElement.focus === "function"){
      lastFocusedElement.focus();
    }
    lastFocusedElement = null;
  }

  modalClose.addEventListener("click", closeModal);
  overlay.addEventListener("click", function(e){ if(e.target === overlay) closeModal(); });
  document.addEventListener("keydown", function(e){ if(e.key === "Escape"){ closeModal(); closeServiceModal(); } });

  modalReserve.addEventListener("click", function(){
    var book = books.filter(function(x){return x.id === activeBookId;})[0];
    if(!book) return;
    if(book.availableCopies > 0){
      book.availableCopies = book.availableCopies - 1;
      if(book.availableCopies === 0 && !book.returnDate){ book.returnDate = "29 de junio de 2026"; }
      var reservas = getReservas();
      if(!reservas.some(function(r){ return r.id === book.id; })){
        reservas.push({id:book.id,title:book.title,author:book.author,code:book.code,location:book.location,createdAt:new Date().toISOString()});
        saveReservas(reservas);
      }
      renderMisReservas();
      fillModal(book);
      renderCategories();
      renderPrograms(state.category);
      renderAreas();
      renderBooks();
      showToast("Reserva confirmada. La copia física quedó apartada para recoger en biblioteca.");
    } else {
      showToast("No hay copias disponibles en este momento.");
    }
  });

  var toast = document.getElementById("toast");
  var toastTimer = null;
  function showToast(msg){
    toast.textContent = msg;
    toast.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function(){ toast.classList.remove("show"); }, 3800);
  }

  document.getElementById("suggestForm").addEventListener("submit", function(e){
    e.preventDefault();
    var msg = document.getElementById("formMsg");
    msg.style.color = "#3F7D58";
    msg.textContent = "¡Gracias! Tu sugerencia de libro físico fue enviada al equipo de biblioteca.";
    msg.classList.add("show");
    this.reset();
    showToast("Sugerencia de libro enviada con éxito.");
  });

  var header = document.getElementById("siteHeader");
  window.addEventListener("scroll", function(){ header.classList.toggle("scrolled", window.scrollY > 12); });

  var navToggle = document.getElementById("navToggle");
  var mainNav = document.getElementById("mainNav");
  navToggle.addEventListener("click", function(){
    var isOpen = mainNav.classList.toggle("open");
    navToggle.setAttribute("aria-expanded", isOpen ? "true" : "false");
  });
  Array.prototype.forEach.call(mainNav.querySelectorAll("a"), function(a){
    a.addEventListener("click", function(){
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    });
  });

  document.addEventListener("click", function(e){
    if(mainNav.classList.contains("open") && !mainNav.contains(e.target) && !navToggle.contains(e.target)){
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
    }
    if(!document.getElementById("heroSearchForm").contains(e.target)){
      setHeroSuggestionsOpen(false);
    }
  });

  document.addEventListener("keydown", function(e){
    if(e.key === "Escape"){
      mainNav.classList.remove("open");
      navToggle.setAttribute("aria-expanded", "false");
      setHeroSuggestionsOpen(false);
    }
  });

  var navLinks = Array.prototype.slice.call(mainNav.querySelectorAll('a[href^="#"]'));
  var navSections = navLinks.map(function(link){ return document.querySelector(link.getAttribute("href")); }).filter(Boolean);
  var sectionObserver = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        navLinks.forEach(function(link){
          var active = link.getAttribute("href") === "#" + entry.target.id;
          link.classList.toggle("active", active);
          if(active) link.setAttribute("aria-current", "page"); else link.removeAttribute("aria-current");
        });
      }
    });
  }, {rootMargin:"-35% 0px -55% 0px", threshold:0});
  navSections.forEach(function(section){ sectionObserver.observe(section); });

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ============ PANEL MIS RESERVAS ============ */
  var misReservasBtn=document.getElementById("misReservasBtn");
  var misReservasPanel=document.getElementById("misReservasPanel");
  var misReservasClose=document.getElementById("misReservasClose");
  var misReservasList=document.getElementById("misReservasList");
  var misReservasEmpty=document.getElementById("misReservasEmpty");
  var misReservasCount=document.getElementById("misReservasCount");
  function renderMisReservas(){
    var reservas=getReservas();
    if(misReservasCount) misReservasCount.textContent=reservas.length;
    if(!misReservasList) return;
    misReservasEmpty.style.display=reservas.length?"none":"block";
    misReservasList.innerHTML=reservas.map(function(r){return '<li><div><strong>'+r.title+'</strong><span>'+r.author+' · '+r.code+'</span><small>'+r.location+'</small></div><button type="button" data-cancel-reserva="'+r.id+'">Cancelar</button></li>';}).join("");
  }
  if(misReservasBtn) misReservasBtn.addEventListener("click",function(){var open=misReservasPanel.classList.toggle("open");misReservasBtn.setAttribute("aria-expanded",open?"true":"false");});
  if(misReservasClose) misReservasClose.addEventListener("click",function(){misReservasPanel.classList.remove("open");misReservasBtn.setAttribute("aria-expanded","false");});
  if(misReservasList) misReservasList.addEventListener("click",function(e){
    var b=e.target.closest("[data-cancel-reserva]"); if(!b)return; var id=parseInt(b.getAttribute("data-cancel-reserva"),10);
    var reservas=getReservas().filter(function(r){return r.id!==id;}); saveReservas(reservas);
    var book=books.filter(function(x){return x.id===id;})[0]; if(book) book.availableCopies=Math.min(book.totalCopies,book.availableCopies+1);
    renderMisReservas(); renderCategories(); if(state.category){renderPrograms(state.category);renderAreas();renderBooks();}
    showToast("Reserva cancelada correctamente.");
  });
  renderMisReservas();

  /* ============ UTILIDADES DE EXPERIENCIA ============ */
  var backToTopBtn=document.getElementById("backToTopBtn");
  if(backToTopBtn){window.addEventListener("scroll",function(){backToTopBtn.classList.toggle("show",window.scrollY>650);});backToTopBtn.addEventListener("click",function(){window.scrollTo({top:0,behavior:"smooth"});});}
  var connectionStatus=document.getElementById("connectionStatus");
  function updateConnection(){if(!connectionStatus)return;if(!navigator.onLine){connectionStatus.classList.add("show");}else{connectionStatus.classList.remove("show");}}
  window.addEventListener("online",updateConnection);window.addEventListener("offline",updateConnection);updateConnection();

  function animateCount(el){
    var target = parseInt(el.getAttribute("data-count"), 10);
    if(reduceMotion){ el.textContent = target.toLocaleString("es-CO"); return; }
    var startTime = null;
    function step(ts){
      if(!startTime) startTime = ts;
      var progress = Math.min((ts - startTime) / 1200, 1);
      var eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.floor(eased * target).toLocaleString("es-CO");
      if(progress < 1) requestAnimationFrame(step);
      else el.textContent = target.toLocaleString("es-CO");
    }
    requestAnimationFrame(step);
  }

  function startActiveUsersCounter(){
    var activeUsers = document.getElementById("activeUsersCounter");
    if(!activeUsers) return;
    var current = parseInt(activeUsers.getAttribute("data-count"), 10) || 128;
    activeUsers.textContent = current.toLocaleString("es-CO");
    setInterval(function(){
      var variation = Math.floor(Math.random() * 11) - 5;
      current = Math.max(95, Math.min(180, current + variation));
      activeUsers.textContent = current.toLocaleString("es-CO");
    }, 3500);
  }

  var revealEls = document.querySelectorAll(".reveal");
  var io = new IntersectionObserver(function(entries){
    entries.forEach(function(entry){
      if(entry.isIntersecting){
        entry.target.classList.add("is-visible");
        if(entry.target.classList.contains("stat")){
          var num = entry.target.querySelector(".stat-num");
          if(num && !num.dataset.done){ num.dataset.done = "1"; animateCount(num); }
        }
        io.unobserve(entry.target);
      }
    });
  },{threshold:0.2});
  revealEls.forEach(function(el){ io.observe(el); });

  /* ============ MI BIBLIOTECA, FAVORITOS, TEMA Y RESPALDO ============ */
  var FAVORITES_KEY = "utrp_favorites_v1";
  var RECENT_KEY = "utrp_recent_v1";
  var THEME_KEY = "utrp_theme_v1";
  var personalPanel = document.getElementById("miBibliotecaPanel");
  var personalBackdrop = document.getElementById("personalBackdrop");
  var personalButton = document.getElementById("miBibliotecaBtn");
  var personalClose = document.getElementById("miBibliotecaClose");
  var modalFavorite = document.getElementById("modalFavorite");

  function readLocalArray(key){
    try{ var value=JSON.parse(localStorage.getItem(key)||"[]"); return Array.isArray(value)?value:[]; }catch(e){ return []; }
  }
  function writeLocalArray(key,value){ try{ localStorage.setItem(key,JSON.stringify(value)); }catch(e){} }
  function getFavorites(){ return readLocalArray(FAVORITES_KEY); }
  function getRecent(){ return readLocalArray(RECENT_KEY); }
  function isFavorite(id){ return getFavorites().indexOf(id)>-1; }

  function updateFavoriteButton(id){
    if(!modalFavorite) return;
    var saved=isFavorite(id);
    modalFavorite.classList.toggle("is-favorite",saved);
    modalFavorite.setAttribute("aria-pressed",String(saved));
    modalFavorite.textContent=saved?"★ Guardado en favoritos":"☆ Guardar en favoritos";
  }

  function toggleFavorite(id){
    var list=getFavorites();
    var index=list.indexOf(id);
    if(index>-1){ list.splice(index,1); showToast("Libro eliminado de favoritos."); }
    else{ list.unshift(id); showToast("Libro guardado en favoritos."); }
    writeLocalArray(FAVORITES_KEY,list.slice(0,100));
    updateFavoriteButton(id);
    renderPersonalLibrary();
  }

  function addRecentBook(id){
    var list=getRecent().filter(function(item){return item.id!==id;});
    list.unshift({id:id,visitedAt:new Date().toISOString()});
    writeLocalArray(RECENT_KEY,list.slice(0,12));
    renderPersonalLibrary();
  }

  function personalBookMarkup(book, removable, dateText){
    return '<article class="personal-book" data-id="'+book.id+'"><h3>'+book.title+'</h3><p>'+book.author+' · '+programLabels[book.program]+'</p>'+(dateText?'<p>'+dateText+'</p>':'')+'<div class="personal-book-actions"><button class="personal-open" data-personal-open="'+book.id+'" type="button">Ver ficha</button>'+(removable?'<button class="personal-remove" data-personal-remove="'+book.id+'" type="button">Quitar</button>':'')+'</div></article>';
  }

  function renderPersonalLibrary(){
    var favorites=getFavorites();
    var recent=getRecent();
    var favoriteList=document.getElementById("favoriteList");
    var recentList=document.getElementById("recentList");
    var favoriteCount=document.getElementById("favoriteCount");
    var recentCount=document.getElementById("recentCount");
    if(favoriteCount) favoriteCount.textContent=favorites.length;
    if(recentCount) recentCount.textContent=recent.length;
    if(favoriteList){
      var favoriteBooks=favorites.map(function(id){return books.filter(function(book){return book.id===id;})[0];}).filter(Boolean);
      favoriteList.innerHTML=favoriteBooks.length?favoriteBooks.map(function(book){return personalBookMarkup(book,true,"");}).join(""):'<div class="personal-empty">Aún no has guardado libros.<br>Abre una ficha y pulsa “Guardar en favoritos”.</div>';
    }
    if(recentList){
      var recentBooks=recent.map(function(item){var book=books.filter(function(b){return b.id===item.id;})[0];return book?{book:book,visitedAt:item.visitedAt}:null;}).filter(Boolean);
      recentList.innerHTML=recentBooks.length?recentBooks.map(function(item){var date=new Date(item.visitedAt);return personalBookMarkup(item.book,false,"Consultado "+date.toLocaleDateString("es-CO",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}));}).join(""):'<div class="personal-empty">Tu historial aparecerá aquí cuando consultes libros.</div>';
    }
  }

  function openPersonalPanel(){
    personalPanel.classList.add("open"); personalBackdrop.classList.add("show");
    personalPanel.setAttribute("aria-hidden","false"); personalButton.setAttribute("aria-expanded","true");
    renderPersonalLibrary(); personalClose.focus();
  }
  function closePersonalPanel(){
    personalPanel.classList.remove("open"); personalBackdrop.classList.remove("show");
    personalPanel.setAttribute("aria-hidden","true"); personalButton.setAttribute("aria-expanded","false");
  }

  if(personalButton) personalButton.addEventListener("click",function(){ personalPanel.classList.contains("open")?closePersonalPanel():openPersonalPanel(); });
  if(personalClose) personalClose.addEventListener("click",closePersonalPanel);
  if(personalBackdrop) personalBackdrop.addEventListener("click",closePersonalPanel);
  if(modalFavorite) modalFavorite.addEventListener("click",function(){ if(activeBookId!==null) toggleFavorite(activeBookId); });

  Array.prototype.forEach.call(document.querySelectorAll("[data-personal-tab]"),function(tab){
    tab.addEventListener("click",function(){
      Array.prototype.forEach.call(document.querySelectorAll("[data-personal-tab]"),function(t){t.classList.toggle("active",t===tab);t.setAttribute("aria-selected",String(t===tab));});
      Array.prototype.forEach.call(document.querySelectorAll("[data-personal-panel]"),function(panel){panel.classList.toggle("active",panel.getAttribute("data-personal-panel")===tab.getAttribute("data-personal-tab"));});
    });
  });

  if(personalPanel) personalPanel.addEventListener("click",function(e){
    var openBtn=e.target.closest("[data-personal-open]");
    var removeBtn=e.target.closest("[data-personal-remove]");
    if(openBtn){ closePersonalPanel(); openModal(parseInt(openBtn.getAttribute("data-personal-open"),10)); }
    if(removeBtn){ toggleFavorite(parseInt(removeBtn.getAttribute("data-personal-remove"),10)); }
  });

  var themeToggle=document.getElementById("themeToggle");
  function applyTheme(theme, animate){
    if(animate){
      document.documentElement.classList.add("theme-transition");
      window.setTimeout(function(){document.documentElement.classList.remove("theme-transition");},320);
    }
    document.documentElement.setAttribute("data-theme",theme);
    if(themeToggle){
      themeToggle.innerHTML='<span aria-hidden="true">'+(theme==="dark"?"☀":"☾")+'</span>';
      themeToggle.setAttribute("aria-label",theme==="dark"?"Activar tema claro":"Activar tema oscuro");
      themeToggle.setAttribute("title",theme==="dark"?"Cambiar a modo claro":"Cambiar a modo oscuro");
      themeToggle.setAttribute("aria-pressed",theme==="dark"?"true":"false");
    }
    var metaTheme=document.querySelector('meta[name="theme-color"]');
    if(metaTheme) metaTheme.setAttribute("content",theme==="dark"?"#0b1411":"#1F4B3F");
  }
  var storedTheme=""; try{storedTheme=localStorage.getItem(THEME_KEY)||"";}catch(e){}
  applyTheme(storedTheme||(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light"));
  if(themeToggle) themeToggle.addEventListener("click",function(){var next=document.documentElement.getAttribute("data-theme")==="dark"?"light":"dark";applyTheme(next,true);try{localStorage.setItem(THEME_KEY,next);}catch(e){}});

  document.addEventListener("keydown",function(e){
    if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="k"){
      e.preventDefault(); closePersonalPanel(); heroSearchInput.focus(); heroSearchInput.select();
    }
    if(e.key==="Escape") closePersonalPanel();
  });

  function collectLocalData(){
    var keys=[RESERVAS_KEY,FAVORITES_KEY,RECENT_KEY,THEME_KEY,"utrp_pdf_resume_v1","utrp_webp_support_v1"];
    var data={version:1,exportedAt:new Date().toISOString(),items:{}};
    keys.forEach(function(key){try{var value=localStorage.getItem(key);if(value!==null)data.items[key]=value;}catch(e){}});
    return data;
  }
  var exportDataBtn=document.getElementById("exportDataBtn");
  if(exportDataBtn) exportDataBtn.addEventListener("click",function(){
    var blob=new Blob([JSON.stringify(collectLocalData(),null,2)],{type:"application/json"});
    var url=URL.createObjectURL(blob);var a=document.createElement("a");a.href=url;a.download="biblioteca-unitropico-respaldo.json";a.click();setTimeout(function(){URL.revokeObjectURL(url);},500);showToast("Respaldo exportado correctamente.");
  });
  var importInput=document.getElementById("importDataInput");
  if(importInput) importInput.addEventListener("change",function(){
    var file=importInput.files&&importInput.files[0];if(!file)return;
    var reader=new FileReader();reader.onload=function(){try{var data=JSON.parse(reader.result);if(!data.items)throw new Error();Object.keys(data.items).forEach(function(key){localStorage.setItem(key,data.items[key]);});showToast("Respaldo importado. Recargando la página…");setTimeout(function(){location.reload();},700);}catch(e){showToast("El archivo no es un respaldo válido.");}};reader.readAsText(file);
  });
  var clearDataBtn=document.getElementById("clearLocalDataBtn");
  if(clearDataBtn) clearDataBtn.addEventListener("click",function(){
    if(!window.confirm("¿Borrar reservas, favoritos, historial y progreso guardado en este navegador?"))return;
    [RESERVAS_KEY,FAVORITES_KEY,RECENT_KEY,THEME_KEY,"utrp_pdf_resume_v1","utrp_webp_support_v1"].forEach(function(key){try{localStorage.removeItem(key);}catch(e){}});location.reload();
  });

  function renderDigitalBooks(){
    var digitalGrid = document.getElementById("digitalBooksGrid");
    var digitalEmpty = document.getElementById("digitalBooksEmpty");
    if(!digitalGrid) return;

    var digitalBooks = books.filter(function(book){ return Boolean(book.digitalUrl); });
    digitalGrid.innerHTML = digitalBooks.map(function(book){
      var cover = book.digitalCover || "pdfs/estructuras-de-datos-en-cpp-paginas/pagina-001.webp";
      return '' +
        '<article class="digital-catalog-card">' +
          '<div class="digital-card-heading">' +
            '<span class="book-tab">' + programLabels[book.program] + '</span>' +
            '<span class="digital-status-badge">📖 Digital</span>' +
          '</div>' +
          '<div class="digital-card-cover-wrap">' +
            '<img class="digital-card-cover" src="' + cover + '" alt="Portada de ' + book.title + '" loading="lazy">' +
          '</div>' +
          '<h3 class="book-title">' + book.title + '</h3>' +
          '<p class="book-author">' + book.author + ' · ' + book.year + '</p>' +
          '<p class="book-area">Área: ' + book.area + '</p>' +
          '<p class="digital-card-synopsis">' + book.synopsis + '</p>' +
          '<div class="digital-card-meta">' +
            '<span class="book-code">' + book.code + '</span>' +
            '<span class="digital-availability">● En línea</span>' +
          '</div>' +
          '<div class="digital-book-actions">' +
            '<button class="digital-read-btn" data-digital-read="' + book.id + '" type="button">Leer ahora</button>' +
            '<button class="digital-details-btn" data-digital-details="' + book.id + '" type="button">Ver ficha</button>' +
          '</div>' +
        '</article>';
    }).join("");

    if(digitalEmpty) digitalEmpty.hidden = digitalBooks.length > 0;

    Array.prototype.forEach.call(digitalGrid.querySelectorAll("[data-digital-read]"), function(button){
      button.addEventListener("click", function(){
        var book = books.find(function(item){ return item.id === parseInt(button.getAttribute("data-digital-read"), 10); });
        if(book) openPdfViewer(book.digitalUrl, book.title);
      });
    });

    Array.prototype.forEach.call(digitalGrid.querySelectorAll("[data-digital-details]"), function(button){
      button.addEventListener("click", function(){
        openModal(parseInt(button.getAttribute("data-digital-details"), 10));
      });
    });
  }

  renderDigitalBooks();
  renderPersonalLibrary();

  startActiveUsersCounter();
})();

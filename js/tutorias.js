(function () {
  "use strict";

  var ALL_DAYS = "todos";
  var searchInput = document.getElementById("tutSearch");
  var dayFilter = document.getElementById("tutDayFilter");
  var grid = document.getElementById("tutGrid");
  var emptyState = document.getElementById("tutEmpty");

  if (!grid || !dayFilter) return;

  var cards = grid.querySelectorAll(".tut-card");
  var activeDay = ALL_DAYS;

  function normalizeText(text) {
    return String(text || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  }

  function cardMatchesFilters(card, query) {
    var matchesDay = activeDay === ALL_DAYS || card.getAttribute("data-day") === activeDay;
    var matchesText = !query || normalizeText(card.textContent).indexOf(query) !== -1;
    return matchesDay && matchesText;
  }

  function applyFilters() {
    var query = normalizeText(searchInput ? searchInput.value.trim() : "");
    var visibleCount = 0;

    Array.prototype.forEach.call(cards, function (card) {
      var isVisible = cardMatchesFilters(card, query);
      card.style.display = isVisible ? "" : "none";
      if (isVisible) visibleCount += 1;
    });

    if (emptyState) emptyState.classList.toggle("show", visibleCount === 0);
  }

  function selectDay(chip) {
    Array.prototype.forEach.call(dayFilter.querySelectorAll(".chip"), function (item) {
      item.classList.toggle("active", item === chip);
    });
    activeDay = chip.getAttribute("data-day");
    applyFilters();
  }

  dayFilter.addEventListener("click", function (event) {
    var chip = event.target.closest("[data-day]");
    if (chip) selectDay(chip);
  });

  if (searchInput) searchInput.addEventListener("input", applyFilters);
})();

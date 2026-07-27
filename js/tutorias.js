(function(){

  var searchInput = document.getElementById("tutSearch");
  var dayFilter = document.getElementById("tutDayFilter");
  var grid = document.getElementById("tutGrid");
  var emptyState = document.getElementById("tutEmpty");

  if(!grid || !dayFilter) return;

  var cards = grid.querySelectorAll(".tut-card");
  var dayChips = dayFilter.querySelectorAll(".chip");
  var activeDay = "todos";

  function normalizar(texto){
    return texto
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, ""); // quita tildes para que la búsqueda sea flexible
  }

  function aplicarFiltros(){
    var consulta = normalizar(searchInput ? searchInput.value.trim() : "");
    var visibles = 0;

    Array.prototype.forEach.call(cards, function(card){
      var coincideDia = activeDay === "todos" || card.getAttribute("data-day") === activeDay;
      var coincideTexto = !consulta || normalizar(card.textContent).indexOf(consulta) !== -1;
      var mostrar = coincideDia && coincideTexto;
      card.style.display = mostrar ? "" : "none";
      if(mostrar) visibles++;
    });

    if(emptyState){
      emptyState.classList.toggle("show", visibles === 0);
    }
  }

  Array.prototype.forEach.call(dayChips, function(chip){
    chip.addEventListener("click", function(){
      Array.prototype.forEach.call(dayChips, function(c){ c.classList.remove("active"); });
      chip.classList.add("active");
      activeDay = chip.getAttribute("data-day");
      aplicarFiltros();
    });
  });

  if(searchInput){
    searchInput.addEventListener("input", aplicarFiltros);
  }

})();

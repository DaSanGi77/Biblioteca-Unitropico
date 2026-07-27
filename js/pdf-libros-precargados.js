window.LIBROS_PRECARGADOS = window.LIBROS_PRECARGADOS || {};

window.LIBROS_PRECARGADOS["pdfs/estructuras-de-datos-en-cpp.pdf"] = {
  carpeta: "pdfs/estructuras-de-datos-en-cpp-paginas/",
  prefijo: "pagina-",
  formatos: [".webp", ".jpg"],
  extension: ".jpg", // respaldo por compatibilidad con versiones anteriores del visor
  digitos: 3,        // pagina-001.jpg, pagina-002.jpg, ...
  totalPaginas: 640,
  ancho: 938,         // dimensiones de referencia (para calcular la proporción del libro)
  alto: 1235
};

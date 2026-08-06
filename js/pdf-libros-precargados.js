window.LIBROS_PRECARGADOS = window.LIBROS_PRECARGADOS || {};

(window.DIGITAL_BOOKS || []).forEach(function (digitalBook) {
  if (!digitalBook.file || !digitalBook.pages) return;

  window.LIBROS_PRECARGADOS[digitalBook.file] = {
    carpeta: digitalBook.pages.folder,
    prefijo: digitalBook.pages.prefix || "pagina-",
    formatos: digitalBook.pages.formats || [".webp", ".jpg"],
    extension: digitalBook.pages.extension || ".jpg",
    digitos: digitalBook.pages.digits || 3,
    totalPaginas: digitalBook.pages.total,
    ancho: digitalBook.pages.width,
    alto: digitalBook.pages.height,
  };
});

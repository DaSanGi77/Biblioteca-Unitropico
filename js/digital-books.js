/*
 * CATÁLOGO DIGITAL
 * --------------------------------------------------------------------------
 * Para agregar otro libro digital, copia este bloque, cambia los datos y deja
 * el PDF dentro de la carpeta /pdfs. Si el id ya existe en books.js, basta con
 * indicar id, file y cover. Consulta docs/AGREGAR-LIBROS-DIGITALES.md.
 */
window.DIGITAL_BOOKS = [
  {
    id: 4,
    file: "pdfs/estructuras-de-datos-en-cpp.pdf",
    cover: "pdfs/estructuras-de-datos-en-cpp-paginas/pagina-001.webp",
    pages: {
      folder: "pdfs/estructuras-de-datos-en-cpp-paginas/",
      prefix: "pagina-",
      formats: [".webp", ".jpg"],
      extension: ".jpg",
      digits: 3,
      total: 640,
      width: 938,
      height: 1235,
    },
  },
];

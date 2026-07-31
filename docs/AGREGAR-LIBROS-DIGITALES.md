# Agregar libros digitales

La integración se concentra en `js/digital-books.js`. No es necesario tocar el lector ni escribir otro manifiesto.

## Caso A: el libro ya existe en el catálogo

1. Copia el PDF dentro de `pdfs/`.
2. Si tienes portada, guárdala en `img/` o dentro de `pdfs/`.
3. Añade un objeto a `window.DIGITAL_BOOKS`:

```js
{
  id: 25,
  file: "pdfs/fundamentos-de-marketing.pdf",
  cover: "img/portadas/fundamentos-de-marketing.webp"
}
```

`id` debe coincidir con el registro de `books.js`. `cover` es opcional: si se omite, la página crea una portada visual con el título y autor.

## Caso B: el libro todavía no existe

Puedes crear la ficha y el acceso digital en el mismo objeto:

```js
{
  id: 65,
  file: "pdfs/nuevo-libro.pdf",
  cover: "img/portadas/nuevo-libro.webp",
  metadata: {
    title: "Título del libro",
    author: "Nombre del autor",
    category: "ingenierias",
    program: "ingenieria-sistemas",
    area: "Programación",
    code: "005.1 AUT",
    isbn: "ISBN verificado",
    year: 2026,
    synopsis: "Descripción breve y útil para el catálogo."
  }
}
```

Los valores de `category`, `program` y `area` deben existir en `books.js`. Un libro creado de esta forma es digital: tendrá cero copias físicas y ubicación “Biblioteca digital”.

## Páginas precargadas para lectura sin servidor

Esta parte es opcional. Úsala cuando quieras que el lector animado funcione incluso al abrir `index.html` con doble clic.

```js
{
  id: 65,
  file: "pdfs/nuevo-libro.pdf",
  cover: "pdfs/nuevo-libro-paginas/pagina-001.webp",
  pages: {
    folder: "pdfs/nuevo-libro-paginas/",
    prefix: "pagina-",
    formats: [".webp", ".jpg"],
    extension: ".jpg",
    digits: 3,
    total: 240,
    width: 938,
    height: 1235
  }
}
```

Las imágenes deben llamarse `pagina-001.webp`, `pagina-002.webp`, etc. Ajusta `total`, `width` y `height` a ese libro. El manifiesto del visor se genera automáticamente desde esta configuración.

## Lista de comprobación

- El `id` no se repite.
- El PDF existe exactamente en la ruta indicada.
- La portada, si se declara, existe.
- Los metadatos bibliográficos fueron validados.
- Tienes autorización para publicar y distribuir la obra.
- Las pruebas del catálogo terminan correctamente.

## Nota de derechos de autor

Agregar técnicamente un PDF no concede permiso para publicarlo. Antes del despliegue, confirma que la universidad posee licencia, autorización o una excepción legal aplicable para ofrecer la copia digital.

# Biblioteca Unitropico

Sitio web académico desarrollado con **HTML, CSS y JavaScript**. No utiliza backend ni base de datos.

## Funcionalidades actuales

- Catálogo organizado por facultad, programa y área.
- Buscador por título, autor, código, ISBN, programa o asignatura.
- Ficha bibliográfica con disponibilidad y ubicación física.
- Reserva simulada de copias dentro de la sesión actual.
- Formulario de sugerencias simulado.
- Lector digital tipo libro con páginas animadas.
- Libro precargado en imágenes para funcionar al abrir `index.html` directamente.
- Diseño adaptable a computadores, tabletas y celulares.

## Estructura

```text
Biblioteca-Unitropico/
├── index.html
├── css/
│   └── styles.css
├── js/
│   ├── books.js
│   ├── pdf-book-viewer.js
│   ├── pdf-libros-precargados.js
│   └── script.js
├── img/
├── pdfs/
│   ├── LEEME.txt
│   └── estructuras-de-datos-en-cpp-paginas/
└── README.md
```

## Cómo ejecutar

Abre `index.html` en un navegador moderno. El libro que ya tiene páginas precargadas puede leerse sin instalar programas ni iniciar un servidor.

Para que PDF.js procese otros archivos PDF directamente, el proyecto deberá abrirse mediante un servidor local o publicarse en un sitio web. Si se abre con doble clic, el navegador puede bloquear esa lectura y utilizará el visor alternativo.

## Dependencias externas

El lector carga desde internet:

- PDF.js 3.11.174.
- PageFlip 2.0.7.

Por esta razón, algunas funciones del lector requieren conexión a internet, aunque las páginas precargadas continúan disponibles localmente.

## Importante

Las reservas, sugerencias, cifras del catálogo y usuarios activos son demostraciones realizadas con JavaScript. Al no existir backend ni base de datos, los cambios no se comparten con otros usuarios y se reinician al recargar la página.

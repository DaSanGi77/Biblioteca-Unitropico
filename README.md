# Biblioteca Unitropico

Experiencia web académica para explorar el catálogo, leer copias digitales y demostrar el ciclo completo de circulación de una biblioteca universitaria. Está construida con **HTML, CSS y JavaScript**, sin backend ni base de datos.

## Qué incluye

- Catálogo ampliado a **64 títulos** en las cuatro colecciones académicas.
- Búsqueda por título, autor, código, ISBN, programa o área.
- Disponibilidad y métricas calculadas desde los registros que carga la página.
- Flujo demostrativo de solicitud, aprobación, entrega, devolución y confirmación.
- Perfiles locales de estudiante y administrativo para recorrer ambos lados del proceso.
- Panel administrativo con solicitudes pendientes, préstamos activos, devoluciones y vencimientos.
- Favoritos, historial, tema, respaldo local y progreso de lectura.
- Lector digital animado con páginas precargadas y alternativa PDF.js.
- Alta simplificada de libros digitales desde un único archivo de configuración.
- Diseño fluido desde 320 px hasta 4K y monitores ultrapanorámicos, con ajustes específicos para pantallas de poca altura y orientación horizontal.
- Modo oscuro, navegación por teclado y movimiento reducido.
- Identidad visual basada en los colores dominantes del logotipo: verde `#015C57` y dorado `#B5A260`.
- Enlaces accesibles a las seis redes sociales publicadas por Unitropico: Facebook, Instagram, X, YouTube, LinkedIn y TikTok.
- Iconografía vectorial unificada para las colecciones académicas y contrastes verificados en los modos claro y oscuro.
- Barra de perfiles y gestión con contraste AA, foco visible, iconos vectoriales y adaptación a áreas seguras del móvil.
- Radiografía visual del flujo entre estudiante y personal bibliotecario para explicar la trazabilidad durante una demostración.
- Búsqueda indexada, un único ciclo de actualización al desplazarse y CSS consolidado para reducir trabajo repetido del navegador.

## Importante: alcance de esta versión

Los perfiles y movimientos de circulación son una **demostración local**, no cuentas reales. Se guardan en `localStorage`, por lo que:

- solo existen en el navegador y dispositivo actuales;
- no se sincronizan con otras personas;
- cualquier usuario puede cambiar de perfil;
- no existe autenticación segura, auditoría institucional ni control de concurrencia;
- los datos pueden perderse al borrar el almacenamiento del navegador.

Para convertirla en un sistema institucional se necesita una API, base de datos, autenticación y autorización en el servidor. La propuesta está detallada en [Arquitectura y paso a producción](docs/ARQUITECTURA-Y-PRODUCCION.md).

## Datos del catálogo

Las cuatro cifras de portada se derivan automáticamente de `books.js`:

- títulos catalogados;
- suma de copias físicas;
- suma de copias disponibles;
- títulos con copia digital.

No se muestran usuarios activos ni cifras institucionales inventadas. Los 24 registros añadidos sirven como semilla demostrativa y tienen el ISBN y la edición marcados como pendientes de validación; antes de publicar deben contrastarse con el inventario real o importarse desde el sistema bibliotecario.

## Archivos principales

```text
Biblioteca-Unitropico/
├── .editorconfig
├── .prettierignore
├── .prettierrc.json
├── index.html
├── css/styles.css
├── js/
│   ├── books.js
│   ├── digital-books.js
│   ├── library-circulation.js
│   ├── library-storage.js
│   ├── pdf-book-viewer.js
│   ├── pdf-libros-precargados.js
│   ├── tutorias.js
│   └── script.js
├── docs/
│   ├── AGREGAR-LIBROS-DIGITALES.md
│   ├── ARQUITECTURA-Y-PRODUCCION.md
│   └── CAMBIOS-IMPLEMENTADOS.md
├── img/
├── pdfs/
├── tests/
└── sw.js
```

## Cómo ejecutar

Abre `index.html` en un navegador moderno. El libro con páginas precargadas puede leerse incluso al abrir el archivo directamente.

Para que PDF.js procese nuevos PDF sin páginas precargadas, publica el proyecto o sírvelo desde un servidor local. Los navegadores suelen bloquear esa operación cuando la página se abre con doble clic.

## Verificación para desarrollo

El sitio no necesita Node.js para funcionar. Si modificas el código, ejecuta:

```bash
node --test tests/catalog-data.test.js tests/library-storage.test.js tests/library-circulation.test.js tests/ui-contracts.test.js
```

La indentación está normalizada a dos espacios. La matriz visual recomendada incluye `320×568`, `390×844`, `812×375`, `1024×600`, `1366×600`, `1440×900`, `1920×1080`, `2560×1440`, `3440×1440` y `3840×2160`.

Para comprobar el formato sin tocar las librerías de terceros:

```bash
npx prettier@3 --check index.html css/styles.css js/*.js sw.js tests/*.test.js
```

## Guías

- [Resumen completo de cambios](docs/CAMBIOS-IMPLEMENTADOS.md)
- [Agregar un libro digital](docs/AGREGAR-LIBROS-DIGITALES.md)
- [Límites actuales y arquitectura recomendada](docs/ARQUITECTURA-Y-PRODUCCION.md)

## Dependencias externas

El lector usa PDF.js 3.11.174 y PageFlip 2.0.7. Las páginas ya precargadas continúan disponibles localmente; el procesamiento dinámico de PDF puede requerir conexión y un servidor web.

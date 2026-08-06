# Cambios implementados

Última actualización: 6 de agosto de 2026.

## Resultado de esta mejora

La versión actual conserva la identidad verde y dorada de Unitropico, corrige los controles que perdían contraste en modo oscuro, añade una explicación visual del flujo de circulación y adopta un sistema fluido para pantallas desde 320 px hasta 4K y formatos ultrapanorámicos.

## Contraste y controles

- Se corrigió el botón de perfil que mostraba texto blanco sobre un fondo casi blanco en modo oscuro.
- El avatar usa dorado `#E5B653` con verde `#014843`; esta combinación mantiene una lectura clara.
- El botón **Gestión** usa dorado con texto verde y una insignia verde con texto blanco.
- Las insignias de **Mis préstamos** y las acciones principales del panel administrativo recibieron colores explícitos para que no dependan de variables de texto del tema.
- La barra personal ahora funciona como un dock translúcido uniforme, con alturas alineadas, icono vectorial de gestión, foco visible y separación segura del borde inferior.
- Los estados `hover` y `focus-visible` se conservaron para ratón y teclado.

### Causa corregida

El modo oscuro redefine `--verde-profundo` como un tono claro porque varias superficies lo usan para texto. Los botones también utilizaban esa variable como fondo, de modo que terminaban mostrando blanco sobre verde pálido. La solución aplica pares de color semánticos y explícitos solo a los controles afectados, sin alterar la variable global ni romper otras zonas.

## Mejora para la presentación

La sección **Cómo funciona** incluye ahora una radiografía de responsabilidades:

- **Experiencia estudiante:** descubrir, solicitar, consultar el estado y reportar una devolución.
- **Operación bibliotecaria:** aprobar, registrar la entrega y confirmar la devolución.
- **Control verificado:** deja claro que un préstamo o una devolución no se completan automáticamente.

El bloque usa iconos lineales, los colores institucionales, una composición de dos columnas en escritorio y una sola columna en móvil. No añade dependencias ni modifica la lógica de circulación.

## Presentación adaptable

- El dock reduce etiquetas y mantiene objetivos táctiles de al menos 42 píxeles en pantallas pequeñas.
- Se respeta `env(safe-area-inset-bottom)` en dispositivos con áreas seguras.
- La radiografía de perfiles se reorganiza verticalmente por debajo de 780 píxeles.
- Se evita el desplazamiento horizontal causado por paneles laterales cerrados.
- Continúa activo el soporte para movimiento reducido.

## Sistema multirresolución

- Los contenedores de contenido, portada y encabezado crecen de forma independiente y controlada; ya no permanecen bloqueados en 1180 px cuando el monitor es 2K o 4K.
- A partir de 1600 px se amplían composición, espacios y tipografía sin crear líneas de lectura excesivamente largas.
- A partir de 2200 px se aprovecha mejor el espacio ultrapanorámico, se presentan los seis servicios en una sola fila y se limita el costo del fondo animado del hero.
- Las cuatro categorías mantienen columnas previsibles y un ancho máximo de tarjeta para evitar bloques gigantes.
- La rejilla digital centra sus elementos y limita su ancho, incluso cuando solo existe un libro digital.
- Las vistas de poca altura compactan el hero y mueven el dock a una zona libre; la vista horizontal de teléfono conserva dos columnas.
- El menú móvil tiene altura máxima dinámica y desplazamiento vertical, por lo que todos sus enlaces siguen disponibles en orientación horizontal.
- El footer envuelve los seis iconos sociales y permite cortar texto largo en 320 px.
- El botón **Volver arriba** ahora es realmente flotante, permanece fuera del flujo del documento y solo acepta interacción cuando está visible.
- Se eliminaron los desbordamientos de los paneles laterales y del fondo ambiental; la página ya no depende de recortar horizontalmente todo el documento.

## Optimización de carga e interacción

- Se eliminaron 843 líneas CSS duplicadas u obsoletas: el archivo bajó de 151 545 a 135 664 bytes antes de incorporar la nueva capa responsive, una reducción del 10,5 % sobre la base auditada.
- El buscador precalcula una sola vez el texto normalizado de cada libro y usa un índice por identificador.
- Los conteos estáticos de categorías, programas y áreas se calculan una vez en lugar de filtrar todo el catálogo en cada renderizado.
- Los tres listeners de desplazamiento se consolidaron en un único ciclo con `requestAnimationFrame`.
- El efecto de luz del hero también se limita a una actualización por cuadro.
- Los scripts conservan el orden y ahora usan `defer`.
- Las imágenes principales declaran dimensiones, decodificación asíncrona y carga diferida cuando no son críticas, reduciendo saltos de composición.

## Orden e indentación

Se añadieron `.editorconfig`, `.prettierrc.json` y `.prettierignore` con estas reglas:

- dos espacios y sin tabulaciones;
- UTF-8 y finales de línea LF;
- ancho orientativo de 100 caracteres;
- exclusión del código de terceros en `js/vendor/`, además de imágenes y PDF.

Se formatearon explícitamente `index.html`, `css/styles.css`, los módulos JavaScript propios, el service worker y las pruebas. El archivo minificado de PageFlip no fue modificado.

También se reparó un bloque de estilos de copias digitales que contenía secuencias `\\n` literales en vez de saltos de línea reales.

## Caché y actualización

El identificador del service worker cambió a `biblioteca-unitropico-v18-fluid-layout`. Así los navegadores descartan la caché visual anterior y descargan la nueva composición fluida.

## Verificación

La validación incluye:

- comprobación sintáctica de todos los JavaScript propios;
- 22 pruebas automáticas de catálogo, persistencia, circulación y contratos visuales;
- revisión en navegador de perfiles estudiante y administrativo;
- revisión de modo claro y oscuro;
- matriz de navegador en `320×568`, `390×844`, `812×375`, `1024×600`, `1366×600`, `1440×900`, `1920×1080`, `2560×1440`, `3440×1440` y `3840×2160`;
- comprobación de ancho natural sin desplazamiento horizontal en las diez resoluciones;
- comprobación del menú móvil desplazable, búsqueda indexada, botón **Volver arriba** y apertura de paneles laterales.

Comando principal:

```bash
node --test tests/*.test.js
```

## Alcance real

Los perfiles, movimientos e inventario de esta entrega siguen siendo una demostración local guardada en el navegador. Para una operación institucional se necesita backend, base de datos y autenticación. La propuesta está en [Arquitectura y paso a producción](ARQUITECTURA-Y-PRODUCCION.md).

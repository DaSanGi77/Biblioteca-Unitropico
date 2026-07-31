# Cambios implementados

## 1. Identidad visual

La paleta se tomó del archivo del logotipo incluido en el proyecto. Sus colores dominantes son:

- verde institucional: `#015C57`;
- dorado institucional: `#B5A260`.

Se armonizaron el hero, botones, indicadores, tarjetas, paneles y acentos de las colecciones con esos tonos. También se añadieron estilos adaptables para los nuevos paneles, modo oscuro y estados de interacción accesibles.

## 2. Métricas verificables

Se retiraron los valores fijos de volúmenes y el contador aleatorio de usuarios activos. `getCatalogMetrics()` calcula al cargar y después de cada movimiento:

| Indicador | Cálculo |
| --- | --- |
| Títulos catalogados | Número de registros en `books` |
| Copias físicas registradas | Suma de `totalCopies` |
| Copias disponibles ahora | Suma de `availableCopies` |
| Títulos con copia digital | Registros con `digitalUrl` |

Estas cifras son reales respecto de los datos locales de esta versión, pero no representan el inventario institucional hasta importar el catálogo oficial.

## 3. Catálogo ampliado

El catálogo pasó de 40 a 64 títulos. Se añadieron registros en:

- Ingenierías;
- Ciencias de la Salud y Biológicas;
- Ciencias Administrativas y Económicas;
- Humanidades y Ciencias Jurídicas.

Cada colección tiene al menos diez títulos y conserva la relación categoría → programa → área. Para evitar presentar datos bibliográficos no confirmados como oficiales, las nuevas semillas muestran `Pendiente de validación` en ISBN y `Edición por validar` en año. Esos campos deben actualizarse contra el inventario de biblioteca antes de publicar.

## 4. Circulación y roles demostrativos

Se reemplazó la reserva automática por estados explícitos:

```text
pendiente → aprobado → entregado → devolución solicitada → devuelto
          ↘ rechazado
pendiente/aprobado → cancelado
```

Comportamiento del inventario:

- solicitar no descuenta una copia;
- aprobar aparta una copia y reduce disponibilidad;
- registrar entrega crea el préstamo y calcula ocho días hábiles;
- reportar devolución no libera la copia;
- confirmar devolución libera la copia;
- cancelar una solicitud aprobada también libera la copia.

El perfil estudiante puede solicitar, cancelar y reportar devoluciones. El perfil administrativo puede aprobar, rechazar, registrar entregas y confirmar devoluciones. La lógica valida el rol además de ocultar los controles en la interfaz.

Las reservas antiguas guardadas en el navegador se migran como solicitudes pendientes para no dar por aprobado un préstamo que nunca fue verificado.

## 5. Panel administrativo

El panel de gestión incluye:

- solicitudes por aprobar;
- préstamos activos;
- devoluciones por confirmar;
- préstamos vencidos;
- cola de movimientos con acciones según estado.

El panel está claramente marcado como demostración local porque el selector de perfiles no equivale a autenticación.

## 6. Libros digitales

`js/digital-books.js` es ahora la fuente única para enlazar PDF, portada y páginas precargadas. `books.js` enlaza la copia digital con la ficha y `pdf-libros-precargados.js` construye automáticamente el manifiesto del lector.

También existe una portada generada con CSS cuando el registro no trae imagen. La guía paso a paso está en [AGREGAR-LIBROS-DIGITALES.md](AGREGAR-LIBROS-DIGITALES.md).

## 7. Persistencia y respaldo

`library-storage.js` administra ahora:

- circulación;
- perfil de demostración;
- favoritos;
- historial reciente;
- tema;
- progreso de lectura.

La exportación e importación de respaldo incluye esos datos y conserva aisladas las claves ajenas al proyecto.

## 8. Verificación

Las pruebas automatizadas cubren:

- consistencia y expansión del catálogo;
- existencia de archivos digitales;
- cálculo de métricas;
- almacenamiento, importación y exportación;
- permisos por rol;
- ciclo completo de préstamo y devolución;
- migración de reservas antiguas;
- cálculo de la fecha límite en días hábiles.

## 9. Contacto institucional

Se retiraron el teléfono y el correo ficticios. El pie de página y los datos estructurados usan la dirección, el PBX, la extensión de atención al ciudadano y la ventanilla única publicados por el sitio oficial de Unitropico. No se inventó un correo específico para biblioteca.

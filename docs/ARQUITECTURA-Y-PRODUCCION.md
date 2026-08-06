# Arquitectura y paso a producción

## Qué existe hoy

La página funciona como una demostración completa en un solo navegador. El catálogo vive en archivos JavaScript; favoritos, perfil y movimientos se guardan en `localStorage`; y la interfaz aplica las mismas reglas de circulación que se usarían en un sistema real.

Esto permite presentar y probar el flujo sin servidor, pero no permite compartir datos entre usuarios, autenticar identidades ni impedir que alguien manipule el almacenamiento local.

## Qué necesita una versión institucional

### Backend

Una API debe ser la única responsable de aprobar solicitudes, registrar entregas, confirmar devoluciones y actualizar inventario. La interfaz enviaría solicitudes, pero nunca decidiría por sí sola si una copia cambia de estado.

### Base de datos

Modelo mínimo recomendado:

| Entidad          | Responsabilidad                                            |
| ---------------- | ---------------------------------------------------------- |
| `users`          | Identidad institucional y estado de la cuenta              |
| `roles`          | Permisos de estudiante, bibliotecario y administrador      |
| `books`          | Datos bibliográficos del título                            |
| `copies`         | Cada ejemplar físico, código de barras, ubicación y estado |
| `loans`          | Solicitud, aprobación, entrega, vencimiento y devolución   |
| `loan_events`    | Historial inmutable de cada transición y responsable       |
| `digital_assets` | PDF, portada, licencia y reglas de acceso                  |

Las operaciones de préstamo deben ejecutarse dentro de transacciones para evitar que dos personas reciban la última copia disponible.

### Autenticación y autorización

- Inicio de sesión con la identidad institucional.
- Sesiones seguras y expiración controlada.
- Permisos verificados en el servidor, no solo botones ocultos en la página.
- Segundo factor para cuentas con privilegios administrativos, si la política institucional lo exige.

## Estados recomendados del préstamo

```text
solicitado
  ├── rechazado
  └── aprobado
        ├── cancelado
        └── entregado
              └── devolución reportada
                    └── devuelto
```

Cada transición debe registrar fecha, usuario responsable y observación opcional. El inventario se reserva al aprobar, se mantiene ocupado durante el préstamo y solo vuelve a estar disponible cuando biblioteca confirma la recepción física.

## Ruta de migración

1. Importar y validar el catálogo institucional.
2. Crear la base de datos y migrar títulos y ejemplares.
3. Implementar autenticación y roles.
4. Exponer consultas de catálogo y disponibilidad desde la API.
5. Trasladar el motor de circulación al servidor con transacciones.
6. Añadir auditoría, notificaciones, renovaciones y reportes.
7. Ejecutar pruebas de seguridad, accesibilidad, carga y recuperación.
8. Publicar primero como piloto con personal de biblioteca.

## Qué se puede reutilizar

La interfaz, el catálogo visual, el lector digital, las vistas por rol, los estados de circulación y las pruebas de reglas son una base útil. Principalmente habría que sustituir el almacenamiento local por llamadas autenticadas a la API y poblar los datos desde el inventario real.

## Privacidad y licencias

Antes de producción deben definirse tiempos de retención, acceso a historiales, copias de seguridad y tratamiento de datos personales. Cada recurso digital debe registrar su licencia o autorización; cargar técnicamente un PDF no concede derecho a distribuirlo.

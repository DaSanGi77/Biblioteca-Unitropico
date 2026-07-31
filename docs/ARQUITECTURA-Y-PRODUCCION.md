# Arquitectura actual y paso a producción

## Qué se puede hacer sin base de datos

La versión actual permite demostrar la experiencia completa en un solo navegador: perfiles, solicitudes, aprobaciones, entregas y devoluciones. Es adecuada para una exposición universitaria, validación de diseño o prototipo funcional.

`localStorage` no puede convertirla en un sistema bibliotecario real porque no ofrece identidad confiable, sincronización entre dispositivos, transacciones concurrentes, copias de seguridad institucionales ni trazabilidad protegida.

## Riesgos de publicar esta versión como sistema real

- Cualquier persona puede activar el perfil administrativo.
- Dos navegadores pueden aprobar la misma última copia sin conocerse entre sí.
- Un estudiante puede editar o borrar sus datos desde las herramientas del navegador.
- No existe historial de auditoría inmutable.
- No hay recuperación ante pérdida de datos.
- No se aplican políticas institucionales de privacidad o retención.

Por eso la interfaz dice “demo local” y no presenta estos perfiles como cuentas seguras.

## Arquitectura mínima recomendada

Una evolución institucional debería incorporar:

1. **Autenticación:** inicio de sesión institucional, idealmente SSO, y sesiones seguras.
2. **Autorización en servidor:** permisos de estudiante, administrativo y, si aplica, superadministrador.
3. **API:** operaciones de catálogo, inventario, solicitudes, préstamos, renovaciones y devoluciones.
4. **Base de datos relacional:** por ejemplo PostgreSQL, con transacciones para impedir dobles préstamos.
5. **Auditoría:** quién hizo cada cambio, cuándo y desde qué rol.
6. **Notificaciones:** aprobación, fecha de recogida, vencimiento y devolución confirmada.
7. **Copias de seguridad y monitoreo:** restauración, métricas técnicas y alertas.

## Modelo de datos sugerido

| Entidad | Campos esenciales |
| --- | --- |
| users | id, código institucional, nombre, correo, estado |
| roles | student, admin, superadmin |
| books | id, título, autores, ISBN, clasificación, edición |
| copies | id, book_id, código de barras, ubicación, estado |
| loan_requests | id, user_id, book_id, estado, fechas |
| loans | id, copy_id, user_id, aprobado_por, entrega, vencimiento |
| returns | id, loan_id, reportada_en, confirmada_en, confirmada_por |
| audit_events | actor, acción, entidad, valor anterior, valor nuevo, fecha |

Los estados y cambios de inventario deben ejecutarse dentro de transacciones en el servidor. Ocultar un botón en el navegador nunca debe ser la única barrera de seguridad.

## Ruta de migración recomendada

### Fase 1 · Datos oficiales

- Exportar el catálogo real desde el sistema bibliotecario.
- Validar ISBN, edición, códigos topográficos y número de ejemplares.
- Asignar un identificador o código de barras único a cada copia física.

### Fase 2 · Backend y autenticación

- Crear la API y la base de datos.
- Integrar acceso institucional.
- Mover las validaciones de rol y disponibilidad al servidor.

### Fase 3 · Circulación operativa

- Conectar las pantallas actuales a la API.
- Registrar entrega y devolución mediante código de barras o QR.
- Añadir renovaciones, multas o bloqueos según la política real.

### Fase 4 · Operación

- Auditoría, reportes, respaldos, monitoreo y pruebas de seguridad.
- Capacitación del personal y prueba piloto antes del lanzamiento general.

## Lo que puede conservarse

La interfaz, los componentes visuales, el catálogo navegable, el lector digital y el modelo de estados son reutilizables. La persistencia local debe sustituirse por llamadas autenticadas a la API; la lógica de autorización y los cambios de inventario deben residir en el servidor.

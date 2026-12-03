# Confirmación de grados 2026

Herramienta de Secretaría Académica de Dunamis. Frontend en GitHub Pages y datos en Firebase Firestore, proyecto `dunamis-grados-2026`.

## Uso

El estudiante ingresa documento y **teléfono original registrado**, revisa su nombre y contacto, elige uno o dos títulos de su programa y conserva o cambia la modalidad. Para envío contraentrega se exigen destinatario, teléfono y dirección completa; para retiro en oficina se exige la sede exacta de Interrapidísimo. Antes de confirmar se presenta un resumen y una aceptación explícita. La confirmación se realiza una sola vez: una transacción y reglas de Firestore comprueban el estado pendiente y exigen una auditoría atómica. El bloqueo también se aplica a llamadas directas a la base de datos.

En **Acceso administrativo**, el correo autorizado solicita un enlace de acceso por email. Al abrirlo vuelve al sitio, donde pulsa **Completar acceso**. No se necesita una contraseña de la herramienta. En otro dispositivo debe usar el mismo correo. El administrador puede buscar, filtrar y corregir registros, revisar fuentes y versiones, exportar Excel con cuatro hojas y PDF para emisión. El PDF incluye sólo confirmados y una fila por diploma; no contiene direcciones de entrega.

## Fuentes e importación

Los dos Excel originales permanecen localmente, excluidos de Git. Se encontraron 119 inscripciones y 104 documentos únicos; 14 estudiantes tienen inscripciones repetidas. Se conserva cada inscripción original con hoja, fila, fecha y valores crudos. La inscripción más reciente determina la modalidad inicial. Un caso con conflicto de programa requiere revisión administrativa; cuatro selecciones sencillas ambiguas comienzan sin título seleccionado para que el estudiante lo elija explícitamente. No se cambia la elegibilidad por la selección errónea de otro programa.

Las opciones de las fuentes son San Andrés presencial (7 dic. 2026, 3 p. m.), Cartagena presencial (14 dic. 2026, 10 a. m., Facultad de Medicina), envío contraentrega y retiro en Interrapidísimo (despachos del 15 dic. 2026 al 10 ene. 2027). Los originales tienen variaciones ortográficas; se presentan etiquetas normalizadas conservando los valores originales. El nombre jurídico completo, logo oficial y títulos oficiales de diplomas pueden ser ajustados por la institución si difieren de las etiquetas de la inscripción.

`prepare_records.py` usa un lector tipado para preparar archivos dentro de `private/`. No debe ejecutarse de nuevo sobre una base en uso sin un plan de migración. `tools/import-records.mjs` tiene una precondición de no existencia y no sobrescribe confirmaciones. Los scripts administrativos reutilizan la sesión local autorizada de Firebase CLI, sin copiar tokens al proyecto.

## Protección de datos

- No hay datos de estudiantes en el frontend, el repositorio ni los archivos desplegados.
- Cada ruta de registro se deriva con SHA-256 de documento y teléfono original completo. No hay índice público por cédula ni listados para estudiantes. Es una verificación por conocimiento de datos, no una verificación de posesión por SMS: quien conozca ambos datos podría consultar y confirmar. No distribuir ambos datos públicamente. Para mayor exigencia, migrar a códigos aleatorios individuales u OTP con un backend de verificación.
- El acceso administrativo se valida en las reglas con el correo autorizado **verificado**, no con una variable de la interfaz.
- Los originales y documentos no pueden modificarse desde el cliente; los eventos de auditoría son inmutables. Cada corrección administrativa requiere motivo, versión, fecha del servidor, actor y valores antes/después.
- Cambiar el teléfono de contacto no cambia el teléfono original usado para consultar. El administrador puede corregir el número final para el diploma; la consulta sigue usando el documento original de inscripción. Los casos de pérdida de acceso requieren administración técnica y migración controlada de la ruta.
- Las claves de configuración del SDK web identifican el proyecto y son públicas por diseño. No hay claves de servicio ni credenciales privadas publicadas.
- Los permisos de IAM del propietario del proyecto siguen permitiendo administración técnica; las reglas protegen el acceso desde el cliente. Debe restringirse quién administra Firebase/GitHub.

## Desarrollo y publicación

Requiere Node 24. `npm ci`, `npm test`, `npm run build`. `npm run dev -- --force` fuerza la actualización de la caché de desarrollo al cambiar el SDK. El despliegue de Pages se ejecuta con GitHub Actions desde `main`. Los Excel y PDF se generan sólo después del acceso de administración, en el navegador; los datos no se suben a servicios de exportación.

`npm run test:rules` requiere Java 21 o compatible y el emulador de Firestore. Las pruebas usan exclusivamente datos sintéticos y verifican lectura, listado, privilegios, carreras elegibles, entrega completa, auditoría, bloqueo, confirmaciones simultáneas y correcciones administrativas. `tools/test-record.mjs` permite una prueba sintética temporal en el proyecto real; debe retirarse con `--remove` al terminar.

Para cambios en reglas: `npx firebase deploy --only firestore:rules --project dunamis-grados-2026`. Revisar pruebas antes del despliegue. Las exportaciones de pruebas se guardan en `private/test-exports/` y nunca se publican.

## Operación

En el panel, **Inscribir estudiantes** permite copiar un enlace público de inscripción (`#inscripcion`) y **Agregar estudiante manualmente**. Las solicitudes públicas se guardan de forma privada y se revisan antes de incorporarlas al listado. El administrador puede ajustar los datos al revisar; se conservan la solicitud original, la fecha y el motivo. Cerrar una solicitud no elimina su fuente. Incorporar o agregar un estudiante lo deja pendiente de confirmación: el estudiante debe consultar y confirmar después.

Las altas administrativas crean el registro, un índice privado de documento y la auditoría inicial en una transacción. El índice impide duplicados incluso ante altas simultáneas. El formulario público no permite listar ni consultar solicitudes, sobrescribir una solicitud ya enviada desde la misma sesión, modificar registros oficiales ni marcar estudiantes como confirmados. El acceso administrativo exige escribir el correo manualmente.

El administrador debe resolver el caso de programa en conflicto antes de que ese estudiante confirme. La confirmación del estudiante no acredita pago ni paz y salvo. La fuente no fija fecha de cierre de esta herramienta; por ello no se impuso un vencimiento inventado. Firebase usa el plan Spark, sin habilitar facturación; cuotas y disponibilidad de Firebase/GitHub aplican.

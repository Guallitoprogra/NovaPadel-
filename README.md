# Nova Pádel

Base de la web de Nova Pádel en Quetzaltenango, Guatemala. Next.js App Router,
TypeScript y Supabase Auth. La landing pública presenta el club, sus deportes,
los pasos de reserva y la ubicación con acceso a Waze.

El diseño toma como referencia la composición editorial del proyecto de
donaciones de Ingeniería de Software: tipografía Sora/Manrope, secciones amplias,
galería y pasos ilustrados. Conserva la identidad de Nova en negro, blanco y
amarillo. Las fuentes se sirven desde la aplicación.

La ilustración de pádel tiene superficie azul, cerramiento de cristal y malla,
líneas de servicio y red central. Pickleball tiene su zona de no volea y pelota
perforada. Al cambiar deporte o cancha se reproduce una transición breve, sin
bucles y respetando movimiento reducido. El ejemplo público de «Cómo reservar»
permite explorar esos dibujos, pero no consultar disponibilidad ni crear reservas.

## Desarrollo local

Requisitos: Node.js 22.15 o superior (recomendado: Node.js 24) y pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abrir `http://127.0.0.1:3000`. Para comprobar la base:

```sh
pnpm typecheck
pnpm test
pnpm build
```

GitHub Actions ejecuta esas comprobaciones en cada pull request y en `main`.
Los cambios se preparan en ramas `codex/` para revisar antes de integrar.

## Cuentas y acceso

La landing es pública. `/reservas`, `/partidos`, `/mi-cuenta` y `/admin` comprueban
la sesión **en el servidor**, incluso si se introduce directamente su URL.
Los registros públicos crean exclusivamente clientes. El permiso de
administrador se asigna mediante una operación privada, nunca desde un selector
de roles ni un formulario público.

Copiar `.env.example` a `.env.local` y seguir [la configuración de Supabase](supabase/README.md).
Es necesario crear el proyecto, ejecutar las tres migraciones, configurar la confirmación
de correo y añadir sus valores públicos. No se incluyen credenciales. Sin esa
configuración, la landing funciona, los formularios indican que las cuentas aún
no están habilitadas y las áreas privadas permanecen cerradas. No existe una
sesión ficticia que permita saltar el acceso.

## Reservas y pagos de prueba

Después del acceso, el flujo de reservas de prueba permite:

- Seleccionar visualmente una de las cuatro canchas, por clic, teclado o toque.
- Abrir el panel de fechas y horarios, revisar los detalles y confirmar.
- Reserva privada con el importe completo de la cancha.
- Partido abierto con cuatro cupos y pago individual por jugador.
- Creación de un partido o incorporación a uno existente.

Las reservas se guardan en Supabase y se conservan al recargar o cerrar sesión.
Clientes y administración comparten la misma agenda: los bloques privados y
abiertos ocupan una sola cancha y no pueden solaparse. Un partido abierto tiene
cuatro cupos; la creación añade únicamente al organizador y cada acompañante se
une con su propia cuenta. Las incorporaciones se serializan en PostgreSQL y cada
usuario tiene un solo cupo por partido. Las solicitudes usan una clave de
idempotencia para evitar duplicados por reintentos.

El proyecto debe configurarse en un entorno de pruebas. **Los importes y pagos
son simulados**: las tarifas de referencia son Q300 por cancha de pádel y Q125
por cancha de pickleball, con duración de una hora. No se consulta el sistema
actual del club, no hay campos ni almacenamiento de tarjetas y no se realiza
ningún cobro. Recurrente se evaluará en una fase posterior.

La selección visual toma como referencia la interacción del video facilitado:
resaltar cancha, abrir un panel, elegir día/hora y revisar antes de confirmar.
Los dibujos son propios y su distribución es ilustrativa. La landing permite
probar solo la selección de dibujos; disponibilidad y reservas requieren sesión.

La regla acordada para la futura agenda real es avisar al organizador **una hora
antes** si faltan jugadores, para que decida si mantiene la reserva. La base no
envía notificaciones reales y no cobra saldos faltantes automáticamente. Antes de
activar esa función se definirán el plazo de respuesta, el saldo a cubrir y las
reglas de cancelación y reembolso.

## Fotografías y contenido

El logo proviene de la referencia facilitada por Nova. Las imágenes de las
instalaciones están pendientes: se muestran composiciones conceptuales claramente
identificadas, sin hacerlas pasar por fotografías reales. Para incorporar las
fotos aprobadas, guardarlas en `public/instalaciones/` y actualizar
`facilitySlides` en `src/lib/site.ts` con su ruta y texto alternativo.

La galería puede avanzar sola, tiene controles y pausa, se detiene al interactuar
y respeta la preferencia de movimiento reducido. La URL de Waze y los datos de
contacto también están centralizados en `src/lib/site.ts`.

## Agenda del administrador

`/admin` muestra una agenda por fecha de Pádel 1, Pádel 2, Pickleball 1 y
Pickleball 2. El administrador puede crear reservas manuales y cancelar con un
motivo. Cancelar libera el horario sin borrar el historial ni procesar cobros.

El resumen diario muestra reservas confirmadas y canceladas, horas reservadas
y una gráfica de ocupación por cancha. Usa exclusivamente la agenda guardada;
si la consulta falla no presenta ceros como si fueran datos válidos. Las horas
se calculan dentro del horario de referencia, sin sumar cancelaciones ni solapes.
No se muestran ingresos porque todavía no existen cobros conectados.

La migración `202612140002_courts_and_reservations.sql` añade tablas y operaciones
protegidas. El servidor y PostgreSQL comprueban el rol en cada cambio. La exclusión
por cancha y rango horario impide solapamientos; se registran la identidad del
operador y los datos de cancelación. No se utilizan claves administrativas en el
navegador.

La tercera migración `202612140003_client_test_bookings.sql` conecta las reservas
y los cupos de clientes a la agenda compartida. La proyección para clientes
oculta nombres, contactos e identificadores de reservas privadas ajenas. En el
panel se distingue entre reservas manuales y las de clientes con pago simulado.
Cancelar desde administración conserva el historial y libera el bloque, sin
procesar devoluciones ni reactivar reservas al reintentar una solicitud antigua.

Para usar la agenda hay que configurar Supabase y aplicar las tres migraciones
en orden. Las pruebas con PGlite
ejecutan las migraciones en PostgreSQL local y comprueban permisos, auditoría y
ocupación; la integración con Supabase desplegado sigue pendiente de configurar.

## Antes de reemplazar el sistema actual

La nueva web sustituirá a `nova-sport.vercel.app`. Antes del cambio deben migrarse
las reservas vigentes y utilizarse una única agenda para impedir ventas duplicadas.
Todavía faltan verificar los flujos completos y la concurrencia en Supabase,
confirmar tarifas y duraciones, activar notificaciones, conectar una pasarela de
pagos en pruebas y conciliar eventos firmados. No presentar pagos simulados como
cobros reales ni usar la agenda de pruebas para vender horarios del sistema actual.

La comprobación de cuentas y políticas RLS contra Supabase requiere el proyecto
configurado. Las pruebas sin credenciales no sustituyen esa validación.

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
Es necesario crear el proyecto, ejecutar la migración, configurar la confirmación
de correo y añadir sus valores públicos. No se incluyen credenciales. Sin esa
configuración, la landing funciona, los formularios indican que las cuentas aún
no están habilitadas y las áreas privadas permanecen cerradas. No existe una
sesión ficticia que permita saltar el acceso.

## Reservas y pagos de prueba

Después del acceso, los componentes de demostración permiten explorar:

- Pádel y pickleball, fecha, cancha y horario.
- Reserva privada con el importe completo de la cancha.
- Partido abierto con cuatro cupos y pago individual por jugador.
- Creación de un partido o incorporación a uno existente.

Los datos, tarifas y duraciones son ilustrativos. El estado se mantiene solo en
memoria y desaparece al recargar: **no bloquea instalaciones, no consulta la
agenda actual y no hace cobros**. No hay campos ni almacenamiento de tarjetas.
Recurrente se evaluará en una fase posterior; este repositorio no crea sesiones
de pago ni usa claves de una pasarela.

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

La agenda persistente contiene reservas manuales. Los ejemplos de clientes siguen
en memoria y no aparecen como reservas reales. Para usar la agenda hay que
configurar Supabase y aplicar ambas migraciones en orden. Las pruebas con PGlite
ejecutan las migraciones en PostgreSQL local y comprueban permisos, auditoría y
ocupación; la integración con Supabase desplegado sigue pendiente de configurar.

## Antes de reemplazar el sistema actual

La nueva web sustituirá a `nova-sport.vercel.app`. Antes del cambio deben migrarse
las reservas vigentes y utilizarse una única agenda para impedir ventas duplicadas.
Todavía faltan conectar las reservas de clientes a esa misma agenda,
comprobación atómica de cupos, notificaciones, conexión de pagos de
prueba y conciliación por eventos firmados. No publicar los componentes de
simulación como un servicio de reservas real.

La comprobación de cuentas y políticas RLS contra Supabase requiere el proyecto
configurado. Las pruebas sin credenciales no sustituyen esa validación.

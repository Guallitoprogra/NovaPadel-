# Nova Pádel

Base de la web de Nova Pádel en Quetzaltenango, Guatemala. Next.js App Router,
TypeScript y Supabase Auth. La landing pública presenta el club, sus deportes,
los pasos de reserva y la ubicación con acceso a Waze.

El diseño toma como referencia la composición editorial del proyecto de
donaciones de Ingeniería de Software: tipografía Sora/Manrope, secciones amplias,
galería y pasos ilustrados. Conserva la identidad de Nova en negro, blanco y
amarillo. Las fuentes se sirven desde la aplicación.

## Desarrollo local

Requisitos: Node.js 22.15 o superior (recomendado: Node.js 24) y pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

Abrir `http://localhost:3000`. Para comprobar la base:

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

## Antes de reemplazar el sistema actual

La nueva web sustituirá a `nova-sport.vercel.app`. Antes del cambio deben migrarse
las reservas vigentes y utilizarse una única agenda para impedir ventas duplicadas.
Todavía faltan la persistencia real de reservas, restricciones de solapamientos en
PostgreSQL, comprobación atómica de cupos, notificaciones, conexión de pagos de
prueba y conciliación por eventos firmados. No publicar los componentes de
simulación como un servicio de reservas real.

La comprobación de cuentas y políticas RLS contra Supabase requiere el proyecto
configurado. Las pruebas sin credenciales no sustituyen esa validación.

# Configurar las cuentas de Nova Pádel

La aplicación integra Supabase Auth, pero este repositorio no incluye cuentas,
claves reales ni un acceso de demostración. Sin configuración, la landing sigue
disponible y los formularios de acceso permanecen deshabilitados. Las rutas
`/reservas`, `/partidos`, `/mi-cuenta` y `/admin` verifican la sesión en servidor.

## Preparación

1. Crear un proyecto Supabase de Nova y aplicar, en este orden,
   `migrations/202612140001_profiles_and_roles.sql` y
   `migrations/202612140002_courts_and_reservations.sql`, seguidas de
   `migrations/202612140003_client_test_bookings.sql` mediante el flujo de
   migraciones de Supabase. La migración no se ejecuta automáticamente al iniciar
   Next.js.
2. Configurar `NEXT_PUBLIC_SUPABASE_URL`,
   `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` y `NEXT_PUBLIC_SITE_URL` en `.env.local`
   y en el alojamiento. La URL del sitio debe ser el origen real de la web
   (por ejemplo `http://127.0.0.1:3000` en desarrollo), sin una ruta adicional.
   La clave publishable es pública por diseño; nunca colocar una clave
   `service_role` ni una clave secreta en una variable `NEXT_PUBLIC_*`.
3. En Supabase Auth habilitar **Confirm email**. Configurar Site URL con el
   dominio correcto y añadir a Redirect URLs las rutas
   `/auth/callback` y `/auth/confirm` del dominio y del entorno local.
4. Configurar correo SMTP de producción, límites de intentos y protección
   contra abuso antes de abrir registros reales. Usar proyectos separados para
   pruebas y producción.

Para la primera prueba, el servicio de correo incluido en Supabase solo permite
destinatarios del equipo del proyecto y tiene límites bajos. Si se usa ese
servicio, registrar una cuenta con un correo que ya pertenezca al equipo. Para
probar con otros destinatarios o recibir clientes, configurar un proveedor SMTP.
Un dominio web y un buzón del negocio se pueden contratar por separado; ninguno
es necesario para abrir la vista local. Mantener el mismo origen local
`http://127.0.0.1:3000` en el navegador y en Auth para conservar las cookies del
flujo de confirmación.

## Verificación y recuperación por correo

Se soporta el callback PKCE estándar (`/auth/callback?code=...`) y la
verificación directa de `token_hash` (`/auth/confirm`). La confirmación PKCE
requiere abrir el correo en el navegador que inició el flujo.

Para permitir verificación mediante token desde otro dispositivo, se pueden
configurar estas plantillas de Supabase:

- Confirm signup: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=signup`
- Reset password: `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`

La plantilla de recuperación dirige siempre a `/actualizar-contrasena`.
Las contraseñas se procesan únicamente mediante Supabase Auth y nunca se
almacenan en nuestras tablas de perfil. No registrar tokens, contraseñas ni
enlaces de confirmación en logs de aplicación.

## Roles

Los roles admitidos son `cliente` y `administrador`. El trigger de registro
escribe siempre `cliente`, independientemente de cualquier metadato enviado
por el navegador. La tabla `user_roles` no concede INSERT, UPDATE ni DELETE a
usuarios autenticados. Los perfiles solo permiten modificar `full_name` de su
propio registro.

No hay formulario ni endpoint público para crear administradores. Para asignar
el primer administrador, una persona autorizada debe ejecutar en privado,
desde SQL Editor o una migración operativa controlada, una operación como esta
después de verificar la cuenta y su correo:

```sql
update public.user_roles
set role = 'administrador'
where user_id = (
  select id from auth.users
  where email = 'administrador-verificado@example.com'
    and email_confirmed_at is not null
);
```

Reemplazar el correo de ejemplo por la cuenta aprobada. Revisar que se actualizó
exactamente el usuario previsto. No ejecutar esta asignación desde el cliente,
no convertirla en una Server Action y no compartir claves administrativas.
El panel `/admin` vuelve a verificar el rol contra la base de datos.

## Validación antes de producción

- Registrar dos cuentas de prueba y verificar sus correos.
- Comprobar registro, inicio, recuperación, cambio de contraseña y cierre de sesión.
- Confirmar que un usuario no puede leer ni modificar el perfil de otro.
- Intentar cambiar su rol mediante la API: debe ser rechazado por PostgreSQL/RLS.
- Confirmar que un cliente no accede a `/admin`, incluso con su URL directa.
- Confirmar que sin sesión `/reservas` y `/partidos` redirigen al acceso.
- Intentar destinos `next` externos o codificados: deben volver a `/reservas`.

Las pruebas locales sin credenciales verifican redirecciones y compilación;
no acreditan por sí solas el funcionamiento del proveedor ni las políticas en
una base desplegada. La agenda manual requiere la segunda migración. Las reservas
persistentes de clientes y sus cupos requieren también la tercera migración.

## Agenda compartida de pruebas

Las cinco RPC de clientes requieren una cuenta con correo confirmado. Las
lecturas entregan solo disponibilidad, datos mínimos del partido abierto y las
reservas propias. Los bloques privados ajenos no exponen nombres, contactos ni
identificadores. Las tablas de cupos y solicitudes no admiten acceso directo.

`create_client_test_reservation` y `join_open_test_match` derivan la identidad de
`auth.uid()`. Un UUID de solicitud por usuario hace idempotentes los reintentos;
reutilizarlo con otros datos se rechaza. Las reservas usan la misma exclusión de
horarios que administración. Un bloqueo de fila y asientos únicos limitan el
partido a cuatro jugadores. Los importes se calculan en la base y quedan marcados
como simulados; no se reciben datos de tarjeta.

Probar con dos cuentas verificadas: crear una reserva privada, intentar ocupar
el mismo bloque desde otra cuenta o desde administración y comprobar el rechazo.
Crear un partido abierto, unirse con la segunda cuenta, comprobar la persistencia
al recargar y cancelar desde administración. Verificar que desaparece de los
partidos y que el horario se libera, conservando el historial de los participantes.
Para comprobar capacidad, usar cinco cuentas de prueba y enviar incorporaciones
simultáneas: solo cuatro deben terminar con cupo incluido el organizador.

Las pruebas con PGlite ejecutan las migraciones y casos de permisos, idempotencia,
cancelación y capacidad secuencial. La concurrencia y los flujos de correo del
servicio Supabase se verifican después de conectarlo.

Referencias oficiales:
[SSR en Next.js](https://supabase.com/docs/guides/auth/server-side/nextjs),
[contraseñas y recuperación](https://supabase.com/docs/guides/auth/passwords),
[envío de correos](https://supabase.com/docs/guides/auth/auth-smtp),
[seguridad por fila](https://supabase.com/docs/guides/database/postgres/row-level-security).

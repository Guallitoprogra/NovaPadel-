import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CLIENT = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OTHER = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";

/** PostgreSQL en memoria: solo auth.uid() representa la identidad de Supabase. */
test("la agenda aplica permisos, auditoría y exclusión de horarios en PostgreSQL", async (t) => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create schema extensions;
      create table auth.users (
        id uuid primary key,
        email text,
        email_confirmed_at timestamptz,
        raw_user_meta_data jsonb not null default '{}'
      );
      create function auth.uid() returns uuid language sql stable as $$
        select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid
      $$;
      grant usage on schema auth to anon, authenticated;
      grant execute on function auth.uid() to anon, authenticated;
    `);
    for (const name of [
      "202612140001_profiles_and_roles.sql",
      "202612140002_courts_and_reservations.sql",
    ]) {
      await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8"));
    }
    await db.query(
      `insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
       values ($1,'admin@example.com',now(),'{}'),
              ($2,'client@example.com',now(),'{"role":"administrador"}'),
              ($3,'other@example.com',now(),'{}')`,
      [ADMIN, CLIENT, OTHER],
    );
    await db.query("update public.user_roles set role='administrador' where user_id=$1", [ADMIN]);
    const courts = await db.query<{ id: string; sport: string; name: string }>("select id,sport,name from public.courts order by sport,court_number");
    assert.equal(courts.rows.length, 4);
    const court = courts.rows[0].id;

    async function asUser(userId: string) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [userId]);
      await db.exec("set role authenticated");
    }
    async function create(courtId = court, hour = 10) {
      return db.query<{ id: string }>(
        "select public.create_admin_reservation($1,'2099-01-05'::date,$2,'Jugador de prueba',null) as id",
        [courtId, hour],
      );
    }
    const denied = (error: unknown) => (error as { code?: string }).code === "42501";
    let reservationId = "";

    await t.test("los metadatos públicos no convierten un cliente en administrador", async () => {
      const role = await db.query<{ role: string }>("select role from public.user_roles where user_id=$1", [CLIENT]);
      assert.equal(role.rows[0].role, "cliente");
    });
    await t.test("un cliente no crea reservas administrativas ni modifica roles", async () => {
      await asUser(CLIENT);
      await assert.rejects(create(), denied);
      await assert.rejects(db.query("update public.user_roles set role='administrador' where user_id=$1", [CLIENT]), denied);
    });
    await t.test("el administrador crea y consulta las reservas de distintas canchas", async () => {
      await asUser(ADMIN);
      const first = await create();
      reservationId = first.rows[0].id;
      const actor=await db.query<{created_by:string}>("select created_by from public.reservations where id=$1",[reservationId]);
      assert.equal(actor.rows[0].created_by, ADMIN);
      for(const item of courts.rows.slice(1)) await create(item.id);
      const all = await db.query("select distinct court_id from public.reservations");
      assert.equal(all.rows.length, 4);
    });
    await t.test("la misma cancha rechaza un cruce pero acepta el bloque siguiente", async () => {
      await assert.rejects(create(), (error: unknown) => (error as { code?: string }).code === "23P01");
      await create(court, 11);
    });
    await t.test("la base rechaza fechas no finitas enviadas directamente a la operación", async () => {
      await assert.rejects(db.query("select public.create_admin_reservation($1,'infinity'::date,10,'Prueba',null)",[court]),
        (error:unknown)=>(error as {code?:string}).code==="22023");
    });
    await t.test("un cliente no ve datos privados de la agenda ni puede cancelar", async () => {
      await asUser(CLIENT);
      const hidden = await db.query("select id from public.reservations");
      assert.equal(hidden.rows.length, 0);
      await assert.rejects(db.query("select * from public.cancel_admin_reservation($1,'Intento sin permiso')", [reservationId]), denied);
    });
    await t.test("cancelar conserva historial y libera el horario para reservar otra vez", async () => {
      await asUser(ADMIN);
      await db.query("select * from public.cancel_admin_reservation($1,'Cambio solicitado por el jugador')", [reservationId]);
      const cancelled = await db.query<{ status: string; cancelled_by: string; cancellation_reason: string }>(
        "select status,cancelled_by,cancellation_reason from public.reservations where id=$1", [reservationId],
      );
      assert.equal(cancelled.rows[0].status, "cancelled");
      assert.equal(cancelled.rows[0].cancelled_by, ADMIN);
      assert.equal(cancelled.rows[0].cancellation_reason, "Cambio solicitado por el jugador");
      const replacement = await create();
      assert.notEqual(replacement.rows[0].id, reservationId);
    });
    await t.test("los cambios directos de la tabla están bloqueados incluso para el rol autenticado", async () => {
      await assert.rejects(db.query("delete from public.reservations where id=$1", [reservationId]), denied);
      await assert.rejects(db.query("update public.reservations set status='confirmed' where id=$1", [reservationId]), denied);
    });
    await t.test("una persona anónima no puede consultar ni modificar reservas", async () => {
      await db.exec("reset role;set role anon");
      await assert.rejects(db.query("select * from public.reservations"), denied);
      await assert.rejects(create(), denied);
    });
  } finally {
    await db.close();
  }
});

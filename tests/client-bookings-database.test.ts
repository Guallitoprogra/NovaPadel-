import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import { btree_gist } from "@electric-sql/pglite/contrib/btree_gist";

const ADMIN = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CLIENTS = [1, 2, 3, 4, 5].map((number) => `bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbb${number}`);
const UNCONFIRMED = "cccccccc-cccc-4ccc-8ccc-cccccccccccc";
const PADEL = "00000000-0000-4000-8000-000000000001";
const PICKLEBALL = "00000000-0000-4000-8000-000000000003";
const codeIs = (code: string) => (error: unknown) => (error as { code?: string }).code === code;

interface OpenMatch {
  reservation_id: string; court_id: string; starts_at: Date; ends_at: Date;
  player_count: number; joined: boolean; is_organizer: boolean; total_cents: number; seat_cents: number;
}

test("las reservas de prueba comparten agenda, protegen datos y conservan cuatro cupos", async (t) => {
  const db = new PGlite({ extensions: { btree_gist } });
  try {
    await db.exec(`
      create role anon;
      create role authenticated;
      create role service_role;
      create schema auth;
      create schema extensions;
      create table auth.users (
        id uuid primary key, email text, email_confirmed_at timestamptz,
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
      "202612140003_client_test_bookings.sql",
    ]) await db.exec(await readFile(new URL(`../supabase/migrations/${name}`, import.meta.url), "utf8"));
    for (const [index, id] of [ADMIN, ...CLIENTS].entries()) {
      await db.query(`insert into auth.users(id,email,email_confirmed_at,raw_user_meta_data)
        values ($1,$2,now(),$3::jsonb)`, [id, `player${index}@example.com`, JSON.stringify({ full_name: `Persona ${index}`, role: "administrador" })]);
    }
    await db.query("insert into auth.users(id,email) values ($1,'pending@example.com')", [UNCONFIRMED]);
    await db.query("update public.user_roles set role='administrador' where user_id=$1", [ADMIN]);
    const day = (await db.query<{ value: string }>("select ((now() at time zone 'America/Guatemala')::date + 1)::text as value")).rows[0].value;
    const farDay = (await db.query<{ value: string }>("select ((now() at time zone 'America/Guatemala')::date + 61)::text as value")).rows[0].value;
    async function asUser(id: string) {
      await db.exec("reset role");
      await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]);
      await db.exec("set role authenticated");
    }
    async function create(hour: number, mode = "private", request = randomUUID(), court = PADEL, date = day) {
      return (await db.query<{ id: string }>("select public.create_client_test_reservation($1,$2::date,$3,$4,$5::uuid) as id", [court, date, hour, mode, request])).rows[0].id;
    }
    async function join(id: string, request = randomUUID()) {
      return (await db.query<{ id: string }>("select public.join_open_test_match($1::uuid,$2::uuid) as id", [id, request])).rows[0].id;
    }
    async function matches() {
      return (await db.query<OpenMatch>("select * from public.list_open_matches($1::date)", [day])).rows;
    }
    let privateId = "";
    let matchId = "";
    const createRequest = randomUUID();
    const matchCreateRequest = randomUUID();
    const matchJoinRequest = randomUUID();

    await t.test("la cuenta pública conserva rol de cliente aunque envíe metadatos de administrador", async () => {
      await asUser(CLIENTS[0]);
      const role = await db.query<{ role: string }>("select role from public.user_roles where user_id=$1", [CLIENTS[0]]);
      assert.equal(role.rows[0].role, "cliente");
      await assert.rejects(db.query("update public.user_roles set role='administrador' where user_id=$1", [CLIENTS[0]]), codeIs("42501"));
    });
    await t.test("una reserva privada persiste con propietario derivado y pago exclusivamente simulado", async () => {
      privateId = await create(10, "private", createRequest);
      const result = await db.query<{ customer_id: string; created_by: string; guest_name: string; payment_status: string; booking_source: string; test_total_cents: number }>(
        "select customer_id,created_by,guest_name,payment_status,booking_source,test_total_cents from public.reservations where id=$1", [privateId]);
      assert.deepEqual(result.rows[0], {
        customer_id: CLIENTS[0], created_by: CLIENTS[0], guest_name: "Persona 1",
        payment_status: "simulated", booking_source: "client_test", test_total_cents: 30000,
      });
      const mine = await db.query<{ reservation_id: string; amount_cents: number; organizer: boolean }>("select * from public.list_my_test_bookings()");
      assert.equal(mine.rows[0].reservation_id, privateId);
      assert.equal(mine.rows[0].amount_cents, 30000);
      assert.equal(mine.rows[0].organizer, true);
    });
    await t.test("repetir una solicitud devuelve la misma reserva y cambiar su contenido se rechaza", async () => {
      assert.equal(await create(10, "private", createRequest), privateId);
      await assert.rejects(create(11, "private", createRequest), codeIs("22023"));
      await assert.rejects(create(10, "open", createRequest), codeIs("22023"));
      await assert.rejects(join(privateId, createRequest), codeIs("22023"));
      const mine = await db.query("select * from public.list_my_test_bookings()");
      assert.equal(mine.rows.length, 1);
    });
    await t.test("los horarios comunes no revelan identidad, contacto ni IDs de reservas privadas", async () => {
      await asUser(CLIENTS[1]);
      const slots = await db.query<{ reservation_id: null; booking_mode: string; player_count: number }>("select * from public.list_client_booking_slots($1::date)", [day]);
      assert.equal(slots.rows.length, 1);
      assert.deepEqual(Object.keys(slots.rows[0]).sort(), ["booking_mode", "court_id", "ends_at", "player_count", "reservation_id", "starts_at"]);
      assert.equal(slots.rows[0].reservation_id, null);
      assert.equal(slots.rows[0].booking_mode, "private");
      assert.equal(slots.rows[0].player_count, 0);
      assert.equal((await db.query("select * from public.reservations")).rows.length, 0);
      assert.equal((await db.query("select * from public.list_my_test_bookings()")).rows.length, 0);
      await assert.rejects(join(privateId), codeIs("P0002"));
    });
    await t.test("administración y clientes no venden el mismo bloque de la agenda compartida", async () => {
      await asUser(ADMIN);
      await assert.rejects(db.query("select public.create_admin_reservation($1,$2::date,10,'Reserva admin',null)", [PADEL, day]), codeIs("23P01"));
      await db.query("select public.create_admin_reservation($1,$2::date,11,'Reserva admin','contacto privado')", [PADEL, day]);
      assert.equal((await db.query("select id from public.reservations")).rows.length, 2);
      await asUser(CLIENTS[0]);
      await assert.rejects(create(11), codeIs("23P01"));
      await assert.rejects(create(10), codeIs("23P01"));
      await create(10, "private", randomUUID(), PICKLEBALL);
    });
    await t.test("crear un partido abierto cobra de prueba solo el cupo del organizador", async () => {
      matchId = await create(12, "open", matchCreateRequest);
      const open = (await matches())[0];
      assert.equal(open.reservation_id, matchId);
      assert.equal(open.player_count, 1);
      assert.equal(open.joined, true);
      assert.equal(open.is_organizer, true);
      assert.equal(open.total_cents, 30000);
      assert.equal(open.seat_cents, 7500);
      assert.deepEqual(Object.keys(open).sort(), ["court_id", "ends_at", "is_organizer", "joined", "player_count", "reservation_id", "seat_cents", "starts_at", "total_cents"]);
      await assert.rejects(create(12), codeIs("23P01"));
    });
    await t.test("unirse es idempotente y cada cliente conserva un único cupo", async () => {
      await asUser(CLIENTS[1]);
      const request = matchJoinRequest;
      assert.equal(await join(matchId, request), matchId);
      assert.equal(await join(matchId, request), matchId);
      assert.equal(await join(matchId), matchId);
      await assert.rejects(join(privateId, request), codeIs("22023"));
      const open = (await matches())[0];
      assert.equal(open.player_count, 2);
      assert.equal(open.joined, true);
      assert.equal(open.is_organizer, false);
      const mine = await db.query<{ amount_cents: number; organizer: boolean }>("select * from public.list_my_test_bookings()");
      assert.equal(mine.rows.length, 1);
      assert.equal(mine.rows[0].amount_cents, 7500);
      assert.equal(mine.rows[0].organizer, false);
    });
    await t.test("el quinto jugador no entra y cuatro cupos suman el total exacto de la cancha", async () => {
      for (const id of CLIENTS.slice(2, 4)) { await asUser(id); await join(matchId); }
      await asUser(CLIENTS[4]);
      await assert.rejects(join(matchId), codeIs("22023"));
      assert.equal((await matches())[0].player_count, 4);
      await db.exec("reset role");
      const total = await db.query<{ count: number; amount: number }>("select count(*)::integer as count,sum(amount_cents)::integer as amount from public.reservation_participants where reservation_id=$1", [matchId]);
      assert.deepEqual(total.rows[0], { count: 4, amount: 30000 });
      await assert.rejects(db.query("insert into public.reservation_participants(reservation_id,user_id,seat_number,amount_cents) values ($1,$2,5,7500)", [matchId, CLIENTS[4]]), codeIs("23514"));
    });
    await t.test("los importes de pickleball se guardan como centavos exactos por cupo", async () => {
      await asUser(CLIENTS[0]);
      const id = await create(12, "open", randomUUID(), PICKLEBALL);
      const open = (await matches()).find((item) => item.reservation_id === id)!;
      assert.equal(open.total_cents, 12500);
      assert.equal(open.seat_cents, 3125);
    });
    await t.test("cada usuario tiene su propio espacio de IDs de solicitud", async () => {
      const sharedRequest = randomUUID();
      await asUser(CLIENTS[0]);
      const first = await create(15, "private", sharedRequest, PADEL);
      await asUser(CLIENTS[1]);
      const second = await create(15, "private", sharedRequest, PICKLEBALL);
      assert.notEqual(first, second);
    });
    await t.test("anónimos y cuentas sin correo confirmado no pueden leer ni crear ni unirse", async () => {
      const calls = [
        () => db.query("select * from public.list_client_booking_slots($1::date)", [day]),
        () => db.query("select * from public.list_open_matches()"),
        () => db.query("select * from public.list_my_test_bookings()"),
        () => create(13), () => join(matchId),
      ];
      await asUser(UNCONFIRMED);
      for (const call of calls) await assert.rejects(call(), codeIs("42501"));
      await db.exec("reset role; set role anon");
      for (const call of calls) await assert.rejects(call(), codeIs("42501"));
      await asUser("");
      for (const call of calls) await assert.rejects(call(), codeIs("42501"));
    });
    await t.test("el cliente no altera cupos, importes, auditoría ni tablas directamente", async () => {
      await asUser(CLIENTS[0]);
      for (const sql of [
        "select * from public.reservation_participants",
        "select * from public.client_booking_requests",
        "delete from public.reservation_participants",
        "update public.client_booking_requests set operation='join'",
        "update public.reservations set test_total_cents=1",
        "delete from public.reservations",
      ]) await assert.rejects(db.query(sql), codeIs("42501"));
      await assert.rejects(db.query("select public.cancel_admin_reservation($1,'Intento de cliente')", [matchId]), codeIs("42501"));
    });
    await t.test("las fechas no finitas, pasadas o fuera de ventana, canchas y modalidades inválidas se rechazan", async () => {
      await assert.rejects(create(14, "private", randomUUID(), PADEL, "infinity"), codeIs("22023"));
      await assert.rejects(create(14, "private", randomUUID(), PADEL, "2000-01-01"), codeIs("22023"));
      await assert.rejects(create(14, "private", randomUUID(), PADEL, farDay), codeIs("22023"));
      await assert.rejects(create(9), codeIs("22023"));
      await assert.rejects(create(23), codeIs("22023"));
      await assert.rejects(create(14, "public"), codeIs("22023"));
      await assert.rejects(create(14, "private", randomUUID(), randomUUID()), codeIs("22023"));
      await assert.rejects(db.query("select * from public.list_client_booking_slots('infinity'::date)"), codeIs("22023"));
      await assert.rejects(db.query("select * from public.list_open_matches('2000-01-01'::date)"), codeIs("22023"));
      await db.exec("reset role");
      await db.query("update public.courts set is_active=false where id=$1", [PADEL]);
      await asUser(CLIENTS[0]);
      await assert.rejects(create(14), codeIs("22023"));
      assert.ok(!(await matches()).some((item) => item.reservation_id === matchId));
      await asUser(CLIENTS[4]);
      await assert.rejects(join(matchId), codeIs("22023"));
      await db.exec("reset role");
      await db.query("update public.courts set is_active=true where id=$1", [PADEL]);
    });
    await t.test("cancelar desde administración oculta el partido, conserva cupos e historial y libera el bloque", async () => {
      await asUser(ADMIN);
      await db.query("select public.cancel_admin_reservation($1,'Cancelación de prueba')", [matchId]);
      await asUser(CLIENTS[1]);
      assert.ok(!(await matches()).some((item) => item.reservation_id === matchId));
      const mine = await db.query<{ reservation_id: string; status: string; amount_cents: number }>("select * from public.list_my_test_bookings()");
      const cancelled = mine.rows.find((item) => item.reservation_id === matchId)!;
      assert.equal(cancelled.status, "cancelled");
      assert.equal(cancelled.amount_cents, 7500);
      await assert.rejects(join(matchId), codeIs("P0002"));
      const replacement = await create(12);
      assert.notEqual(replacement, matchId);
      await db.exec("reset role");
      assert.equal((await db.query<{ count: number }>("select count(*)::integer as count from public.reservation_participants where reservation_id=$1", [matchId])).rows[0].count, 4);
    });
    await t.test("reintentar solicitudes canceladas rechaza la confirmación sin reactivar ni duplicar reservas o cupos", async () => {
      await asUser(ADMIN);
      await db.query("select public.cancel_admin_reservation($1,'Cancelar privada de prueba')", [privateId]);
      await db.exec("reset role");
      const snapshotSql = `select
        (select count(*)::integer from public.reservations) as reservations,
        (select count(*)::integer from public.reservation_participants) as participants,
        (select count(*)::integer from public.client_booking_requests) as requests`;
      const before = (await db.query(snapshotSql)).rows[0];
      await asUser(CLIENTS[0]);
      await assert.rejects(create(10, "private", createRequest), codeIs("P0002"));
      await assert.rejects(create(12, "open", matchCreateRequest), codeIs("P0002"));
      await asUser(CLIENTS[1]);
      await assert.rejects(join(matchId, matchJoinRequest), codeIs("P0002"));
      await db.exec("reset role");
      assert.deepEqual((await db.query(snapshotSql)).rows[0], before);
      const statuses = await db.query<{ status: string }>("select status from public.reservations where id in ($1,$2)", [privateId, matchId]);
      assert.equal(statuses.rows.length, 2);
      assert.ok(statuses.rows.every((item) => item.status === "cancelled"));
    });
    await t.test("un partido iniciado no se ofrece ni admite jugadores nuevos", async () => {
      await asUser(CLIENTS[0]);
      const pastMatch = await create(16, "open", randomUUID(), PICKLEBALL);
      await db.exec("reset role");
      await db.query("update public.reservations set starts_at=starts_at-interval '2 days',ends_at=ends_at-interval '2 days' where id=$1", [pastMatch]);
      await asUser(CLIENTS[1]);
      assert.ok(!(await db.query<OpenMatch>("select * from public.list_open_matches()")).rows.some((item) => item.reservation_id === pastMatch));
      await assert.rejects(join(pastMatch), codeIs("P0002"));
    });
  } finally { await db.close(); }
});

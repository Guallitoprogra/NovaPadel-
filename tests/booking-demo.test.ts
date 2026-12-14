import assert from "node:assert/strict";
import test from "node:test";
import {
  addDemoDays,
  createDemoBookingState,
  demoAmount,
  demoAvailability,
  demoMoney,
  isValidDemoDate,
  joinMatchInDemo,
  reserveInDemo,
  slotsOverlap,
  todayInGuatemala,
  validateDemoSlot,
  type DemoResult,
  type DemoSlot,
} from "../src/lib/booking-demo";

const now = new Date("2026-12-13T18:00:00Z"); // Mediodía en Guatemala.
const slot: DemoSlot = { sport: "padel", court: 1, date: "2026-12-14", hour: 18 };

function success<T>(result: DemoResult<T>): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

test("el día de Guatemala no cambia a medianoche UTC", () => {
  assert.equal(todayInGuatemala(new Date("2026-12-14T03:00:00Z")), "2026-12-13");
  assert.equal(todayInGuatemala(new Date("2026-12-14T06:00:00Z")), "2026-12-14");
});

test("las fechas inválidas y pasadas se rechazan sin normalizarlas", () => {
  assert.equal(isValidDemoDate("2026-02-30"), false);
  assert.equal(isValidDemoDate("2026-02-29"), false);
  assert.equal(isValidDemoDate("2028-02-29"), true);
  assert.equal(isValidDemoDate("2026-13-01"), false);
  assert.equal(isValidDemoDate(""), false);
  assert.equal(validateDemoSlot({ ...slot, date: "2026-12-12" }, now), "No puedes elegir una fecha pasada.");
  assert.equal(addDemoDays("2026-12-31", 1), "2027-01-01");
});

test("los horarios pasados de hoy no se venden; el siguiente bloque sí", () => {
  assert.notEqual(validateDemoSlot({ ...slot, date: "2026-12-13", hour: 12 }, now), null);
  assert.equal(validateDemoSlot({ ...slot, date: "2026-12-13", hour: 13 }, now), null);
  assert.notEqual(validateDemoSlot({ ...slot, hour: 9 }, now), null);
  assert.notEqual(validateDemoSlot({ ...slot, hour: 22.5 }, now), null);
  assert.equal(validateDemoSlot({ ...slot, hour: 22 }, now), null);
});

test("los importes usan centavos y cada cupo suma exactamente el total", () => {
  assert.equal(demoAmount("padel", "private"), 30_000);
  assert.equal(demoAmount("padel", "open"), 7_500);
  assert.equal(demoAmount("pickleball", "private"), 12_500);
  assert.equal(demoAmount("pickleball", "open"), 3_125);
  assert.equal(demoAmount("pickleball", "open") * 4, demoAmount("pickleball", "private"));
  assert.equal(demoMoney(3_125), "Q31.25");
});

test("los bloques contiguos pueden coexistir y las canchas son independientes", () => {
  assert.equal(slotsOverlap(slot, { ...slot }), true);
  assert.equal(slotsOverlap(slot, { ...slot, hour: 19 }), false);
  assert.equal(slotsOverlap(slot, { ...slot, court: 2 }), false);
  assert.equal(slotsOverlap(slot, { ...slot, sport: "pickleball" }), false);
  assert.equal(slotsOverlap(slot, { ...slot, date: "2026-12-15" }), false);
});

test("una cancha privada ocupa una vez su horario y no modifica el estado anterior", () => {
  const initial = createDemoBookingState(now);
  const saved = success(reserveInDemo(initial, { ...slot, mode: "private" }, now));
  assert.equal(saved.reservation.amountCents, 30_000);
  assert.equal(initial.reservations.length, 0);
  assert.equal(saved.state.reservations.length, 1);
  assert.equal(reserveInDemo(saved.state, { ...slot, mode: "private" }, now).ok, false);
  assert.equal(reserveInDemo(saved.state, { ...slot, mode: "open" }, now).ok, false);
  assert.equal(demoAvailability(saved.state, { ...slot, court: 2 }, now).available, true);
});

test("crear un partido cobra solo un cupo y bloquea su cancha para ese grupo", () => {
  const initial = createDemoBookingState(now);
  const created = success(reserveInDemo(initial, { ...slot, mode: "open" }, now));
  const match = created.state.matches.find((item) => item.id === created.reservation.matchId);
  assert.ok(match);
  assert.equal(match.players, 1);
  assert.equal(match.joined, true);
  assert.equal(match.organizer, true);
  assert.equal(created.reservation.amountCents, 7_500);
  assert.equal(reserveInDemo(created.state, { ...slot, mode: "private" }, now).ok, false);
  assert.equal(reserveInDemo(created.state, { ...slot, mode: "open" }, now).ok, false);
  assert.equal(joinMatchInDemo(created.state, match.id, now).ok, false);
});

test("unirse al último cupo llega a cuatro y repetir la acción no vuelve a cobrar", () => {
  const initial = createDemoBookingState(now);
  const joined = success(joinMatchInDemo(initial, "demo-pickleball", now));
  assert.equal(joined.reservation.amountCents, 3_125);
  assert.equal(joined.state.matches.find((item) => item.id === "demo-pickleball")?.players, 4);
  assert.equal(initial.matches.find((item) => item.id === "demo-pickleball")?.players, 3);
  assert.equal(joined.state.reservations.length, 1);
  assert.equal(joinMatchInDemo(joined.state, "demo-pickleball", now).ok, false);
  assert.equal(joined.state.reservations.length, 1);
});

test("un partido completo, inexistente o pasado no acepta otro jugador", () => {
  const initial = createDemoBookingState(now);
  const full = { ...initial, matches: initial.matches.map((match) => ({ ...match, players: 4, joined: false })) };
  assert.equal(joinMatchInDemo(full, "demo-padel", now).ok, false);
  assert.equal(joinMatchInDemo(initial, "desconocido", now).ok, false);
  assert.equal(joinMatchInDemo(initial, "demo-padel", new Date("2026-12-15T18:00:00Z")).ok, false);
});

test("los partidos existentes y los bloqueos de ejemplo no pueden venderse como privados", () => {
  const initial = createDemoBookingState(now);
  assert.equal(reserveInDemo(initial, { ...slot, hour: 19, mode: "private" }, now).ok, false);
  assert.equal(reserveInDemo(initial, { ...slot, hour: 11, mode: "private" }, now).ok, false);
});

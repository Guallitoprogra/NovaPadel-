import test from "node:test";
import assert from "node:assert/strict";
import {
  COURTS, getReservationDayBounds, isReservationDate, parseAdminCancellation,
  parseAdminReservation, reservationTime, safeReservationDate,
} from "../src/lib/reservations";

const now = new Date("2026-12-14T15:30:00Z"); // 09:30 Guatemala.
function createForm(overrides: Record<string, string> = {}) {
  const form = new FormData();
  const fields = { court_id: COURTS[0].id, date: "2026-12-14", hour: "10", guest_name: "  Equipo   Nova  ", guest_contact: "", ...overrides };
  for (const [key, value] of Object.entries(fields)) form.set(key, value);
  return form;
}

test("the catalog contains the four physical courts and unique IDs", () => {
  assert.equal(COURTS.length, 4);
  assert.equal(new Set(COURTS.map((court) => court.id)).size, 4);
  assert.deepEqual(COURTS.map((court) => court.name), ["Pádel 1", "Pádel 2", "Pickleball 1", "Pickleball 2"]);
});

test("calendar dates are validated without normalizing impossible days", () => {
  assert.equal(isReservationDate("2028-02-29"), true);
  for (const value of ["2026-02-29", "2026-13-01", "2026-02-31", "14/12/2026", "2026-12-14T00:00:00Z"]) assert.equal(isReservationDate(value), false);
  assert.equal(safeReservationDate("bad", new Date("2026-12-14T02:00:00Z")), "2026-12-13");
  assert.equal(safeReservationDate("2026-01-01", now), "2026-01-01");
});

test("day bounds and display use Guatemala instead of UTC day boundaries", () => {
  assert.deepEqual(getReservationDayBounds("2026-12-14"), {
    start: "2026-12-14T06:00:00.000Z", end: "2026-12-15T06:00:00.000Z",
  });
  assert.equal(reservationTime("2026-12-15T04:00:00Z"), "22:00");
  assert.throws(() => getReservationDayBounds("2026-02-31"));
});

test("manual reservation validation normalizes only names and optional contact", () => {
  const parsed = parseAdminReservation(createForm(), now);
  assert.equal(parsed.ok, true);
  if (parsed.ok) assert.deepEqual(parsed.value, { courtId: COURTS[0].id, date: "2026-12-14", hour: 10, guestName: "Equipo Nova", guestContact: null });
  const ignoredActor = createForm(); ignoredActor.set("created_by", "forged"); ignoredActor.set("role", "administrador");
  const forged = parseAdminReservation(ignoredActor, now);
  assert.equal(forged.ok, true);
  if (forged.ok) assert.equal("created_by" in forged.value || "role" in forged.value, false);
});

test("manual creation rejects past slots, unknown courts, malformed hours and oversized data", () => {
  const invalidInputs: Record<string,string>[] = [
    { date: "2026-12-13" }, { date: "2026-02-31" }, { hour: "09" }, { hour: "23" },
    { hour: "10.5" }, { court_id: "unknown" }, { guest_name: "A" },
    { guest_name: "x".repeat(81) }, { guest_contact: "x".repeat(121) },
  ];
  for (const fields of invalidInputs) assert.equal(parseAdminReservation(createForm(fields), now).ok, false);
  assert.equal(parseAdminReservation(createForm(), new Date("2026-12-14T16:00:00Z")).ok, false);
  assert.equal(parseAdminReservation(createForm({ hour: "22" }), now).ok, true);
});

test("cancellation requires a real reservation ID and an auditable reason", () => {
  const form = new FormData(); form.set("reservation_id", "12345678-1234-4000-8000-123456789012"); form.set("cancellation_reason", "  Cambio   del cliente ");
  assert.deepEqual(parseAdminCancellation(form), { ok: true, value: { reservationId: "12345678-1234-4000-8000-123456789012", reason: "Cambio del cliente" } });
  form.set("cancellation_reason", "No"); assert.equal(parseAdminCancellation(form).ok, false);
  form.set("cancellation_reason", "Motivo válido"); form.set("reservation_id", "not-a-uuid"); assert.equal(parseAdminCancellation(form).ok, false);
});

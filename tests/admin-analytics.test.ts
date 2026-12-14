import test from "node:test";
import assert from "node:assert/strict";
import { buildAdminAnalytics } from "../src/lib/admin-analytics";
import { COURTS, type CourtReservation } from "../src/lib/reservations";

const date = "2026-12-14";
function reservation(id: string, startsAt: string, endsAt: string, overrides: Partial<CourtReservation> = {}): CourtReservation {
  return {
    id, court_id: COURTS[0].id, customer_id: null, guest_name: "No se muestra en métricas",
    guest_contact: null, starts_at: startsAt, ends_at: endsAt, status: "confirmed",
    created_by: "test-admin", created_at: "2026-12-13T12:00:00Z",
    cancelled_by: null, cancelled_at: null, cancellation_reason: null,
    ...overrides,
  };
}

test("la agenda vacía muestra cero y conserva las cuatro canchas", () => {
  const result = buildAdminAnalytics(COURTS, [], date);
  assert.equal(result.confirmedCount, 0);
  assert.equal(result.cancelledCount, 0);
  assert.equal(result.occupiedMinutes, 0);
  assert.equal(result.courts.length, 4);
  assert.equal(result.capacityMinutes, 4 * 13 * 60);
  assert.ok(result.courts.every(court => court.occupancyPercent === 0));
});

test("las reservas se asignan al día de Guatemala y no al día UTC", () => {
  const late = reservation("late", "2026-12-15T04:00:00Z", "2026-12-15T05:00:00Z");
  const nextDay = reservation("next", "2026-12-15T06:00:00Z", "2026-12-15T07:00:00Z");
  const result = buildAdminAnalytics(COURTS, [late, nextDay], date);
  assert.equal(result.confirmedCount, 1);
  assert.equal(result.occupiedMinutes, 60);
});

test("se recortan los intervalos al horario de 10 a 23 y se ignoran las cancelaciones en ocupación", () => {
  const rows = [
    reservation("early", "2026-12-14T15:30:00Z", "2026-12-14T16:30:00Z"),
    reservation("late", "2026-12-15T04:30:00Z", "2026-12-15T05:30:00Z"),
    reservation("cancelled", "2026-12-14T17:00:00Z", "2026-12-14T18:00:00Z", {status:"cancelled"}),
    reservation("outside", "2026-12-14T14:00:00Z", "2026-12-14T15:00:00Z"),
  ];
  const result = buildAdminAnalytics(COURTS, rows, date);
  assert.equal(result.confirmedCount, 3);
  assert.equal(result.cancelledCount, 1);
  assert.equal(result.occupiedMinutes, 60);
});

test("duplicados y solapes no inflan las horas ocupadas", () => {
  const first=reservation("same", "2026-12-14T16:00:00Z", "2026-12-14T17:00:00Z");
  const overlap=reservation("overlap", "2026-12-14T16:30:00Z", "2026-12-14T17:30:00Z");
  const otherCourt=reservation("other-court", "2026-12-14T16:00:00Z", "2026-12-14T17:00:00Z",{court_id:COURTS[1].id});
  const result=buildAdminAnalytics(COURTS,[first,{...first},overlap,otherCourt],date);
  assert.equal(result.confirmedCount,3);
  assert.equal(result.courts[0].occupiedMinutes,90);
  assert.equal(result.occupiedMinutes,150);
});

test("una reserva que cruza medianoche se cuenta solo por su intersección del día", () => {
  const result=buildAdminAnalytics(COURTS,[reservation("cross","2026-12-14T05:00:00Z","2026-12-14T17:00:00Z")],date);
  assert.equal(result.confirmedCount,1);
  assert.equal(result.occupiedMinutes,60);
  assert.equal(buildAdminAnalytics(COURTS,[reservation("ends","2026-12-14T04:00:00Z","2026-12-14T06:00:00Z")],date).confirmedCount,0);
});

test("los datos inválidos y las canchas desconocidas no generan ocupación", () => {
  const result=buildAdminAnalytics(COURTS,[
    reservation("bad","not-a-date","2026-12-14T17:00:00Z"),
    reservation("zero","2026-12-14T16:00:00Z","2026-12-14T16:00:00Z"),
    reservation("reverse","2026-12-14T17:00:00Z","2026-12-14T16:00:00Z"),
    reservation("unknown","2026-12-14T16:00:00Z","2026-12-14T17:00:00Z",{court_id:"unknown"}),
  ],date);
  assert.equal(result.confirmedCount,0);
  assert.equal(result.occupiedMinutes,0);
  assert.throws(()=>buildAdminAnalytics(COURTS,[],"2026-02-31"));
});

test("una cancha inactiva conserva sus datos pero no inventa capacidad ni porcentaje", () => {
  const courts=COURTS.map((court,index)=>({...court,is_active:index!==0}));
  const result=buildAdminAnalytics(courts,[reservation("saved","2026-12-14T16:00:00Z","2026-12-14T17:00:00Z")],date);
  assert.equal(result.courts[0].occupiedMinutes,60);
  assert.equal(result.courts[0].capacityMinutes,0);
  assert.equal(result.courts[0].occupancyPercent,null);
  assert.equal(result.capacityMinutes,3*13*60);
});

test("la ocupación nunca excede 100 por ciento aunque lleguen intervalos superpuestos largos", () => {
  const result=buildAdminAnalytics(COURTS,[
    reservation("one","2026-12-14T00:00:00Z","2026-12-16T00:00:00Z"),
    reservation("two","2026-12-14T08:00:00Z","2026-12-16T00:00:00Z"),
  ],date);
  assert.equal(result.courts[0].occupiedMinutes,13*60);
  assert.equal(result.courts[0].occupancyPercent,100);
  assert.equal(result.courts[0].freeMinutes,0);
});

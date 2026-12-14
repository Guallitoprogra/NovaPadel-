import test from "node:test";
import assert from "node:assert/strict";
import { safeNextPath } from "../src/lib/redirects";

test("keeps supported internal destinations and booking parameters", () => {
  assert.equal(safeNextPath("/reservas"), "/reservas");
  assert.equal(safeNextPath("/reservas?deporte=padel&fecha=2026-12-14"), "/reservas?deporte=padel&fecha=2026-12-14");
  assert.equal(safeNextPath("/partidos/"), "/partidos");
  assert.equal(safeNextPath("/actualizar-contrasena"), "/actualizar-contrasena");
});

test("rejects off-site, ambiguous and unrecognized redirects", () => {
  const hostile = [
    undefined, null, 5, "https://evil.example", "//evil.example", "/\\evil.example",
    "/%2f%2fevil.example", "/%252f%252fevil.example", "/%255cevil.example",
    "/reservas%0d%0aLocation:https://evil.example", "/reservas\n", "/reservas%20",
    "/unknown", "/iniciar-sesion?next=https://evil.example", "/%zz", "/" + "a".repeat(2050),
  ];
  for (const value of hostile) assert.equal(safeNextPath(value), "/reservas", String(value));
});

test("uses the explicit internal fallback for email verification", () => {
  assert.equal(safeNextPath("//evil.example", "/mi-cuenta"), "/mi-cuenta");
  assert.equal(safeNextPath("/mi-cuenta#private"), "/mi-cuenta");
});

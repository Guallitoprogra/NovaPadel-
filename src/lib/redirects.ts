const ALLOWED_DESTINATIONS = new Set([
  "/reservas",
  "/partidos",
  "/mi-cuenta",
  "/admin",
  "/actualizar-contrasena",
]);

/** Only destinations owned by this application may follow authentication. */
export function safeNextPath(value: unknown, fallback = "/reservas"): string {
  if (typeof value !== "string" || value.length > 2048) return fallback;
  if (!value.startsWith("/") || value.startsWith("//")) return fallback;

  // Browsers normalize backslashes and encoded separators differently. Reject
  // ambiguous input instead of trying to turn it into a trusted destination.
  let decoded = value;
  try {
    for (let attempt = 0; attempt < 3; attempt += 1) {
      if (/[\\\u0000-\u0020\u007f]/.test(decoded) || decoded.startsWith("//")) {
        return fallback;
      }
      const next = decodeURIComponent(decoded);
      if (next === decoded) break;
      decoded = next;
    }
  } catch {
    return fallback;
  }

  try {
    const url = new URL(value, "https://nova.invalid");
    const pathname = url.pathname.replace(/\/$/, "");
    if (url.origin !== "https://nova.invalid" || !ALLOWED_DESTINATIONS.has(pathname)) {
      return fallback;
    }
    return pathname + url.search;
  } catch {
    return fallback;
  }
}

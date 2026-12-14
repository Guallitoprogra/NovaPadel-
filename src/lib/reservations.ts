export type ReservationSport = "padel" | "pickleball";

export interface Court {
  id: string;
  name: string;
  sport: ReservationSport;
  court_number: 1 | 2;
  is_active: boolean;
}

export interface CourtReservation {
  id: string;
  court_id: string;
  customer_id: string | null;
  guest_name: string;
  guest_contact: string | null;
  starts_at: string;
  ends_at: string;
  status: "confirmed" | "cancelled";
  created_by: string;
  created_at: string;
  cancelled_by: string | null;
  cancelled_at: string | null;
  cancellation_reason: string | null;
  booking_source?: "admin" | "client_test";
  booking_mode?: "private" | "open";
  payment_status?: "not_processed" | "simulated";
}

export interface ReservationActionState {
  status: "idle" | "success" | "error";
  message: string;
}

export const COURTS: readonly Court[] = [
  { id: "00000000-0000-4000-8000-000000000001", name: "Pádel 1", sport: "padel", court_number: 1, is_active: true },
  { id: "00000000-0000-4000-8000-000000000002", name: "Pádel 2", sport: "padel", court_number: 2, is_active: true },
  { id: "00000000-0000-4000-8000-000000000003", name: "Pickleball 1", sport: "pickleball", court_number: 1, is_active: true },
  { id: "00000000-0000-4000-8000-000000000004", name: "Pickleball 2", sport: "pickleball", court_number: 2, is_active: true },
];

export const RESERVATION_HOURS = Array.from({ length: 13 }, (_, index) => index + 10);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isReservationDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

export function reservationToday(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guatemala", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const part = (name: string) => parts.find((item) => item.type === name)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

/** Historical dates remain available to the administrator for audit/review. */
export function safeReservationDate(value?: unknown, now = new Date()): string {
  return isReservationDate(value) ? value : reservationToday(now);
}

export function getReservationDayBounds(date: string): { start: string; end: string } {
  if (!isReservationDate(date)) throw new Error("Fecha inválida.");
  const start = new Date(`${date}T00:00:00-06:00`);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start: start.toISOString(), end: end.toISOString() };
}

export function reservationTime(value: string): string {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) return "—";
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala", hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  }).format(date);
}

export function reservationDateLabel(value: string): string {
  if (!isReservationDate(value)) return "Fecha inválida";
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala", weekday: "long", day: "numeric", month: "long", year: "numeric",
  }).format(new Date(`${value}T12:00:00Z`));
}

function field(form: FormData, key: string): string {
  const value = form.get(key);
  return typeof value === "string" ? value.trim().replace(/\s+/g, " ") : "";
}

export interface AdminReservationInput {
  courtId: string;
  date: string;
  hour: number;
  guestName: string;
  guestContact: string | null;
}

export type ReservationValidation<T> = { ok: true; value: T } | { ok: false; message: string };

export function parseAdminReservation(form: FormData, now = new Date()): ReservationValidation<AdminReservationInput> {
  const courtId = field(form, "court_id");
  const date = field(form, "date");
  const hourText = field(form, "hour");
  const guestName = field(form, "guest_name");
  const guestContact = field(form, "guest_contact");
  if (!COURTS.some((court) => court.id === courtId)) return { ok: false, message: "Selecciona una de las cuatro canchas." };
  if (!isReservationDate(date) || date < reservationToday(now)) return { ok: false, message: "Elige una fecha válida que no haya pasado." };
  if (!/^(1[0-9]|2[0-2])$/.test(hourText)) return { ok: false, message: "Elige un horario entre las 10:00 y las 22:00." };
  const hour = Number(hourText);
  const startsAt = new Date(`${date}T${hourText.padStart(2, "0")}:00:00-06:00`);
  if (startsAt.getTime() <= now.getTime()) return { ok: false, message: "Este horario ya pasó. Elige otro." };
  if (guestName.length < 2 || guestName.length > 80 || /[\u0000-\u001f\u007f]/.test(guestName)) {
    return { ok: false, message: "Escribe el nombre de la reserva, entre 2 y 80 caracteres." };
  }
  if (guestContact.length > 120 || /[\u0000-\u001f\u007f]/.test(guestContact)) {
    return { ok: false, message: "El contacto debe tener como máximo 120 caracteres." };
  }
  return { ok: true, value: { courtId, date, hour, guestName, guestContact: guestContact || null } };
}

export function parseAdminCancellation(form: FormData): ReservationValidation<{ reservationId: string; reason: string }> {
  const reservationId = field(form, "reservation_id");
  const reason = field(form, "cancellation_reason");
  if (!UUID_PATTERN.test(reservationId)) return { ok: false, message: "Selecciona una reserva válida." };
  if (reason.length < 3 || reason.length > 240 || /[\u0000-\u001f\u007f]/.test(reason)) {
    return { ok: false, message: "Escribe un motivo de cancelación de entre 3 y 240 caracteres." };
  }
  return { ok: true, value: { reservationId, reason } };
}

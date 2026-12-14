import { COURTS, isReservationDate, reservationToday, type Court, type ReservationSport, type ReservationValidation } from "./reservations";

export type ClientBookingMode = "private" | "open";
export interface ClientBookingSlot {
  court_id: string;
  starts_at: string;
  ends_at: string;
  booking_mode: ClientBookingMode;
  reservation_id: string | null;
  player_count: number;
}
export interface ClientOpenMatch {
  reservation_id: string;
  court_id: string;
  starts_at: string;
  ends_at: string;
  player_count: number;
  joined: boolean;
  is_organizer: boolean;
  total_cents: number;
  seat_cents: number;
}
export interface MyTestBooking {
  reservation_id: string;
  court_id: string;
  starts_at: string;
  ends_at: string;
  status: "confirmed" | "cancelled";
  booking_mode: ClientBookingMode;
  amount_cents: number;
  organizer: boolean;
}
export interface ClientBookingActionState {
  status: "idle" | "success" | "error";
  message: string;
  reservationId?: string;
}
export const INITIAL_BOOKING_ACTION: ClientBookingActionState = { status: "idle", message: "" };
export const CLIENT_TEST_RATES: Record<ReservationSport, number> = { padel: 30_000, pickleball: 12_500 };
export const BOOKING_WINDOW_DAYS = 60;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function addBookingDays(date: string, days: number): string {
  if (!isReservationDate(date) || !Number.isInteger(days)) throw new Error("Fecha inválida.");
  return new Date(Date.parse(`${date}T12:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);
}
export function clientBookingDate(value: unknown, now = new Date()): string {
  const today = reservationToday(now);
  return isReservationDate(value) && value >= today && value <= addBookingDays(today, BOOKING_WINDOW_DAYS)
    ? value : addBookingDays(today, 1);
}
export function slotStartsAt(date: string, hour: number): number {
  return Date.parse(`${date}T${String(hour).padStart(2, "0")}:00:00-06:00`);
}
export function clientSlotStatus(court: Court, slots: readonly ClientBookingSlot[], date: string, hour: number, nowMs: number) {
  if (!court.is_active) return { available: false, label: "Fuera de servicio" };
  const start = slotStartsAt(date, hour);
  if (!Number.isFinite(start) || start <= nowMs) return { available: false, label: "Horario pasado" };
  const occupied = slots.find((slot) => slot.court_id === court.id && Date.parse(slot.starts_at) < start + 3_600_000 && Date.parse(slot.ends_at) > start);
  if (occupied) return {
    available: false,
    label: occupied.booking_mode === "open" ? (occupied.player_count < 4 ? "Partido abierto" : "Completo") : "Reservada",
  };
  return { available: true, label: "Disponible" };
}
function field(form: FormData, key: string) {
  const value = form.get(key);
  return typeof value === "string" ? value.trim() : "";
}
export function parseClientBooking(form: FormData, now = new Date()): ReservationValidation<{courtId:string;date:string;hour:number;mode:ClientBookingMode;requestId:string}> {
  const courtId=field(form,"court_id"), date=field(form,"date"), hourText=field(form,"hour"), mode=field(form,"mode"), requestId=field(form,"request_id");
  if (!COURTS.some(court=>court.id===courtId)) return {ok:false,message:"Selecciona una de las cuatro canchas."};
  const today=reservationToday(now);
  if (!isReservationDate(date)||date<today||date>addBookingDays(today,BOOKING_WINDOW_DAYS)) return {ok:false,message:"Elige una fecha desde hoy hasta los próximos 60 días."};
  if (!/^(1[0-9]|2[0-2])$/.test(hourText)||slotStartsAt(date,Number(hourText))<=now.getTime()) return {ok:false,message:"Elige un horario futuro entre las 10:00 y las 22:00."};
  if (mode!=="private"&&mode!=="open") return {ok:false,message:"Elige cancha privada o partido abierto."};
  if (!UUID.test(requestId)) return {ok:false,message:"Actualiza la página antes de confirmar la reserva."};
  return {ok:true,value:{courtId,date,hour:Number(hourText),mode,requestId}};
}
export function parseClientJoin(form: FormData): ReservationValidation<{reservationId:string;requestId:string}> {
  const reservationId=field(form,"reservation_id"),requestId=field(form,"request_id");
  if(!UUID.test(reservationId)||!UUID.test(requestId)) return {ok:false,message:"Actualiza los partidos y selecciona un cupo válido."};
  return {ok:true,value:{reservationId,requestId}};
}
export function bookingMoney(cents: number) { return `Q${(cents/100).toFixed(2)}`; }

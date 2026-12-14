/**
 * Booking examples only. This module makes no network requests, collects no card
 * data and never creates a real reservation. State lives in browser memory.
 */
export const DEMO_SPORTS = {
  padel: { label: "Pádel", fullCourtCents: 30_000 },
  pickleball: { label: "Pickleball", fullCourtCents: 12_500 },
} as const;

export type DemoSport = keyof typeof DEMO_SPORTS;
export type DemoBookingMode = "private" | "open";
export type DemoCourt = 1 | 2;

export const DEMO_HOURS = Array.from({ length: 13 }, (_, index) => index + 10);
export const DEMO_PLAYER_CAPACITY = 4;
export const DEMO_DURATION_MINUTES = 60;

export interface DemoSlot {
  sport: DemoSport;
  court: DemoCourt;
  date: string;
  hour: number;
}

export interface DemoReservationInput extends DemoSlot {
  mode: DemoBookingMode;
}

export interface DemoReservation extends DemoReservationInput {
  id: string;
  amountCents: number;
  matchId?: string;
}

export interface DemoMatch extends DemoSlot {
  id: string;
  players: number;
  joined: boolean;
  organizer: boolean;
}

export interface DemoBookingState {
  readonly reservations: readonly DemoReservation[];
  readonly matches: readonly DemoMatch[];
  readonly occupied: readonly DemoSlot[];
  readonly nextId: number;
}

export type DemoResult<T> =
  | { ok: true; value: T }
  | { ok: false; error: string };

interface DemoMutation {
  state: DemoBookingState;
  reservation: DemoReservation;
}

export function todayInGuatemala(now = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Guatemala",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(now);
  const part = (type: string) => parts.find((item) => item.type === type)?.value;
  return `${part("year")}-${part("month")}-${part("day")}`;
}

export function isValidDemoDate(date: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T12:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date;
}

export function addDemoDays(date: string, days: number): string {
  if (!isValidDemoDate(date) || !Number.isInteger(days)) {
    throw new Error("La fecha y el número de días deben ser válidos.");
  }
  const parsed = new Date(`${date}T12:00:00Z`);
  parsed.setUTCDate(parsed.getUTCDate() + days);
  return parsed.toISOString().slice(0, 10);
}

export function demoDateLabel(date: string): string {
  if (!isValidDemoDate(date)) return "Selecciona una fecha";
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala",
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date(`${date}T12:00:00Z`));
}

export function demoTimeLabel(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

export function demoMoney(cents: number): string {
  return `Q${(cents / 100).toFixed(2)}`;
}

export function demoAmount(sport: DemoSport, mode: DemoBookingMode): number {
  const fullCourt = DEMO_SPORTS[sport].fullCourtCents;
  return mode === "open" ? fullCourt / DEMO_PLAYER_CAPACITY : fullCourt;
}

export function slotsOverlap(first: DemoSlot, second: DemoSlot): boolean {
  return (
    first.sport === second.sport &&
    first.court === second.court &&
    first.date === second.date &&
    first.hour < second.hour + DEMO_DURATION_MINUTES / 60 &&
    second.hour < first.hour + DEMO_DURATION_MINUTES / 60
  );
}

export function validateDemoSlot(slot: DemoSlot, now = new Date()): string | null {
  if (!isValidDemoDate(slot.date)) return "Selecciona una fecha válida.";
  if (slot.date < todayInGuatemala(now)) return "No puedes elegir una fecha pasada.";
  if (!Object.prototype.hasOwnProperty.call(DEMO_SPORTS, slot.sport) || (slot.court !== 1 && slot.court !== 2)) {
    return "Selecciona un deporte y una cancha de ejemplo válidos.";
  }
  if (!Number.isInteger(slot.hour) || slot.hour < 10 || slot.hour > 22) {
    return "Selecciona un horario entre las 10:00 y las 22:00.";
  }
  if (slot.date === todayInGuatemala(now)) {
    const parts = new Intl.DateTimeFormat("en-GB", {
      timeZone: "America/Guatemala",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).formatToParts(now);
    const hour = Number(parts.find((part) => part.type === "hour")?.value);
    const minute = Number(parts.find((part) => part.type === "minute")?.value);
    if (slot.hour * 60 <= hour * 60 + minute) return "Este horario ya pasó. Elige otro.";
  }
  return null;
}

export function demoAvailability(
  state: DemoBookingState,
  slot: DemoSlot,
  now = new Date(),
): { available: boolean; label: string; error?: string; matchId?: string } {
  const error = validateDemoSlot(slot, now);
  if (error) return { available: false, label: "No disponible", error };
  const match = state.matches.find((item) => slotsOverlap(item, slot));
  if (match) {
    return {
      available: false,
      label: match.players >= DEMO_PLAYER_CAPACITY ? "Partido completo" : "Partido abierto",
      error: "Ese horario ya pertenece a un partido. Puedes revisar sus cupos en Partidos.",
      matchId: match.id,
    };
  }
  if (
    state.occupied.some((item) => slotsOverlap(item, slot)) ||
    state.reservations.some((item) => item.mode === "private" && slotsOverlap(item, slot))
  ) {
    return { available: false, label: "Ocupado", error: "Ese horario ya está ocupado en esta simulación." };
  }
  return { available: true, label: "Disponible" };
}

export function createDemoBookingState(now = new Date()): DemoBookingState {
  const date = addDemoDays(todayInGuatemala(now), 1);
  return {
    nextId: 1,
    reservations: [],
    occupied: [{ sport: "padel", court: 1, date, hour: 11 }],
    matches: [
      { id: "demo-padel", sport: "padel", court: 1, date, hour: 19, players: 2, joined: false, organizer: false },
      { id: "demo-pickleball", sport: "pickleball", court: 2, date, hour: 17, players: 3, joined: false, organizer: false },
    ],
  };
}

export function reserveInDemo(
  state: DemoBookingState,
  input: DemoReservationInput,
  now = new Date(),
): DemoResult<DemoMutation> {
  if (input.mode !== "private" && input.mode !== "open") {
    return { ok: false, error: "Selecciona una modalidad válida." };
  }
  const availability = demoAvailability(state, input, now);
  if (!availability.available) return { ok: false, error: availability.error ?? "Horario no disponible." };
  const matchId = input.mode === "open" ? `demo-partido-${state.nextId}` : undefined;
  const reservation: DemoReservation = {
    ...input,
    id: `demo-reserva-${state.nextId}`,
    amountCents: demoAmount(input.sport, input.mode),
    ...(matchId ? { matchId } : {}),
  };
  const matches: readonly DemoMatch[] = matchId
    ? [...state.matches, { ...input, id: matchId, players: 1, joined: true, organizer: true }]
    : state.matches;
  return {
    ok: true,
    value: {
      reservation,
      state: { ...state, nextId: state.nextId + 1, matches, reservations: [...state.reservations, reservation] },
    },
  };
}

export function joinMatchInDemo(
  state: DemoBookingState,
  matchId: string,
  now = new Date(),
): DemoResult<DemoMutation> {
  const match = state.matches.find((item) => item.id === matchId);
  if (!match) return { ok: false, error: "No se encontró ese partido de ejemplo." };
  const error = validateDemoSlot(match, now);
  if (error) return { ok: false, error };
  if (match.joined) return { ok: false, error: "Ya tienes un cupo en esta simulación." };
  if (!Number.isInteger(match.players) || match.players < 1 || match.players >= DEMO_PLAYER_CAPACITY) {
    return { ok: false, error: "El partido no tiene cupos disponibles." };
  }
  const reservation: DemoReservation = {
    id: `demo-reserva-${state.nextId}`,
    sport: match.sport,
    court: match.court,
    date: match.date,
    hour: match.hour,
    mode: "open",
    matchId,
    amountCents: demoAmount(match.sport, "open"),
  };
  return {
    ok: true,
    value: {
      reservation,
      state: {
        ...state,
        nextId: state.nextId + 1,
        matches: state.matches.map((item) => item.id === matchId ? { ...item, players: item.players + 1, joined: true } : item),
        reservations: [...state.reservations, reservation],
      },
    },
  };
}

// Client-memory demonstration shared across the two protected routes. The
// server snapshot remains empty so it never pretends to contain live bookings.
const serverSnapshot: DemoBookingState = { nextId: 1, reservations: [], matches: [], occupied: [] };
let currentSnapshot: DemoBookingState | undefined;
const listeners = new Set<() => void>();

export function getDemoSnapshot(): DemoBookingState {
  currentSnapshot ??= createDemoBookingState();
  return currentSnapshot;
}

export function getServerDemoSnapshot(): DemoBookingState {
  return serverSnapshot;
}

export function subscribeToDemo(listener: () => void): () => void {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

function publishDemoMutation(result: DemoResult<DemoMutation>): DemoResult<DemoReservation> {
  if (!result.ok) return result;
  currentSnapshot = result.value.state;
  listeners.forEach((listener) => listener());
  return { ok: true, value: result.value.reservation };
}

export function simulateDemoReservation(input: DemoReservationInput): DemoResult<DemoReservation> {
  return publishDemoMutation(reserveInDemo(getDemoSnapshot(), input));
}

export function simulateDemoJoin(matchId: string): DemoResult<DemoReservation> {
  return publishDemoMutation(joinMatchInDemo(getDemoSnapshot(), matchId));
}

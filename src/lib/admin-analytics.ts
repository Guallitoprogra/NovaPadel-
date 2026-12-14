import {
  getReservationDayBounds,
  RESERVATION_HOURS,
  type Court,
  type CourtReservation,
} from "./reservations";

export interface CourtOccupancy {
  courtId: string;
  name: string;
  sport: Court["sport"];
  isActive: boolean;
  confirmedCount: number;
  cancelledCount: number;
  occupiedMinutes: number;
  capacityMinutes: number;
  freeMinutes: number;
  occupancyPercent: number | null;
}

export interface AdminAnalyticsSummary {
  date: string;
  confirmedCount: number;
  cancelledCount: number;
  occupiedMinutes: number;
  capacityMinutes: number;
  courts: CourtOccupancy[];
}

type Interval = readonly [number, number];
const MINUTE_MS = 60_000;

function intersection(first: Interval, second: Interval): Interval | null {
  const start = Math.max(first[0], second[0]);
  const end = Math.min(first[1], second[1]);
  return start < end ? [start, end] : null;
}

function unionMinutes(intervals: Interval[]): number {
  const ordered = [...intervals].sort((first, second) => first[0] - second[0]);
  let minutes = 0;
  let previous: [number, number] | null = null;
  for (const [start, end] of ordered) {
    if (previous && start <= previous[1]) {
      previous[1] = Math.max(previous[1], end);
    } else {
      if (previous) minutes += (previous[1] - previous[0]) / MINUTE_MS;
      previous = [start, end];
    }
  }
  if (previous) minutes += (previous[1] - previous[0]) / MINUTE_MS;
  return minutes;
}

/**
 * Summarizes saved agenda rows, never customer/payment demonstration state.
 * Counts refer to unique reservations intersecting the selected Guatemala day.
 * Occupancy is the union of confirmed intervals inside configured opening slots.
 * The catalog describes current court activity, not historical opening calendars.
 */
export function buildAdminAnalytics(
  courts: readonly Court[],
  reservations: readonly CourtReservation[],
  date: string,
): AdminAnalyticsSummary {
  const bounds = getReservationDayBounds(date);
  const day: Interval = [Date.parse(bounds.start), Date.parse(bounds.end)];
  const openingSlots: Interval[] = [...new Set(RESERVATION_HOURS)].map((hour) => [
    day[0] + hour * 60 * MINUTE_MS,
    day[0] + (hour + 1) * 60 * MINUTE_MS,
  ]);
  const scheduledCapacity = unionMinutes(openingSlots);
  const uniqueCourts = [...new Map(courts.map((court) => [court.id, court])).values()];
  const uniqueReservations = [...new Map(reservations.map((reservation) => [reservation.id, reservation])).values()];

  const rows = uniqueCourts.map((court): CourtOccupancy => {
    let confirmedCount = 0;
    let cancelledCount = 0;
    const occupied: Interval[] = [];
    for (const reservation of uniqueReservations) {
      if (reservation.court_id !== court.id) continue;
      const start = Date.parse(reservation.starts_at);
      const end = Date.parse(reservation.ends_at);
      if (!Number.isFinite(start) || !Number.isFinite(end) || start >= end) continue;
      const selectedDay = intersection([start, end], day);
      if (!selectedDay) continue;
      if (reservation.status === "cancelled") {
        cancelledCount += 1;
        continue;
      }
      if (reservation.status !== "confirmed") continue;
      confirmedCount += 1;
      for (const slot of openingSlots) {
        const clipped = intersection(selectedDay, slot);
        if (clipped) occupied.push(clipped);
      }
    }
    const occupiedMinutes = unionMinutes(occupied);
    const capacityMinutes = court.is_active ? scheduledCapacity : 0;
    return {
      courtId: court.id,
      name: court.name,
      sport: court.sport,
      isActive: court.is_active,
      confirmedCount,
      cancelledCount,
      occupiedMinutes,
      capacityMinutes,
      freeMinutes: Math.max(0, capacityMinutes - occupiedMinutes),
      occupancyPercent: capacityMinutes ? Math.min(100, occupiedMinutes / capacityMinutes * 100) : null,
    };
  });

  return {
    date,
    confirmedCount: rows.reduce((total, row) => total + row.confirmedCount, 0),
    cancelledCount: rows.reduce((total, row) => total + row.cancelledCount, 0),
    occupiedMinutes: rows.reduce((total, row) => total + row.occupiedMinutes, 0),
    capacityMinutes: rows.reduce((total, row) => total + row.capacityMinutes, 0),
    courts: rows,
  };
}

export function formatAdminHours(minutes: number): string {
  return `${new Intl.NumberFormat("es-GT", { maximumFractionDigits: 2 }).format(minutes / 60)} h`;
}

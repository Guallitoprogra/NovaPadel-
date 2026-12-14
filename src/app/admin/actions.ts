"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { parseAdminCancellation, parseAdminReservation, type ReservationActionState } from "@/lib/reservations";

function mutationError(code?: string): ReservationActionState {
  if (code === "23P01") return { status: "error", message: "Ese horario ya está reservado. Actualiza la agenda y elige otro." };
  if (code === "42501") return { status: "error", message: "No tienes permiso para cambiar esta agenda." };
  if (code === "P0002") return { status: "error", message: "La reserva ya fue cancelada o no está disponible. Actualiza la agenda." };
  if (code === "22023" || code === "23514") return { status: "error", message: "Revisa la cancha, la fecha y los datos de la reserva." };
  return { status: "error", message: "No pudimos guardar el cambio. Intenta de nuevo o actualiza la agenda." };
}

function refreshAgenda() {
  revalidatePath("/admin");
  revalidatePath("/reservas");
  revalidatePath("/partidos");
}

export async function createAdminReservationAction(
  _previous: ReservationActionState,
  form: FormData,
): Promise<ReservationActionState> {
  await requireAdmin();
  const parsed = parseAdminReservation(form);
  if (!parsed.ok) return { status: "error", message: parsed.message };
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { status: "error", message: "La agenda no está disponible en este momento." };
  const input = parsed.value;
  try {
    const { error } = await supabase.rpc("create_admin_reservation", {
      p_court_id: input.courtId,
      p_date: input.date,
      p_start_hour: input.hour,
      p_guest_name: input.guestName,
      p_guest_contact: input.guestContact,
    });
    if (error) return mutationError(error.code);
  } catch {
    return mutationError();
  }
  refreshAgenda();
  return { status: "success", message: "Reserva creada. La cancha y el horario ya aparecen ocupados en la agenda." };
}

export async function cancelAdminReservationAction(
  _previous: ReservationActionState,
  form: FormData,
): Promise<ReservationActionState> {
  await requireAdmin();
  const parsed = parseAdminCancellation(form);
  if (!parsed.ok) return { status: "error", message: parsed.message };
  const supabase = await createServerSupabaseClient();
  if (!supabase) return { status: "error", message: "La agenda no está disponible en este momento." };
  try {
    const { error } = await supabase.rpc("cancel_admin_reservation", {
      p_reservation_id: parsed.value.reservationId,
      p_reason: parsed.value.reason,
    });
    if (error) return mutationError(error.code);
  } catch {
    return mutationError();
  }
  refreshAgenda();
  return { status: "success", message: "Reserva cancelada. El horario vuelve a estar disponible y el historial se conserva." };
}

"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { parseClientBooking, parseClientJoin, type ClientBookingActionState } from "@/lib/client-bookings";

function failed(code?:string):ClientBookingActionState {
  if(code==="23P01") return {status:"error",message:"Ese horario acaba de ocuparse. Actualiza los horarios y elige otro."};
  if(code==="42501") return {status:"error",message:"Verifica tu correo e inicia sesión para reservar."};
  if(code==="P0002") return {status:"error",message:"La reserva o el partido ya no están disponibles. Actualiza la agenda antes de continuar."};
  if(code==="22023"||code==="23514"||code==="23505"||code==="P0001") return {status:"error",message:"La selección o el cupo ya no están disponibles. Revisa los datos y actualiza la agenda."};
  return {status:"error",message:"No pudimos guardar la reserva. Puedes volver a intentarlo; una misma solicitud no crea reservas duplicadas."};
}
function refresh() {
  revalidatePath("/reservas"); revalidatePath("/partidos"); revalidatePath("/admin");
}
export async function createClientTestReservationAction(_previous:ClientBookingActionState,form:FormData):Promise<ClientBookingActionState> {
  await requireUser("/reservas");
  const parsed=parseClientBooking(form);
  if(!parsed.ok)return {status:"error",message:parsed.message};
  const supabase=await createServerSupabaseClient();
  if(!supabase)return failed();
  try {
    const input=parsed.value;
    const {data,error}=await supabase.rpc("create_client_test_reservation",{p_court_id:input.courtId,p_date:input.date,p_start_hour:input.hour,p_mode:input.mode,p_request_id:input.requestId});
    if(error)return failed(error.code);
    if(typeof data!=="string")return failed();
    refresh();
    return {status:"success",reservationId:data,message:input.mode==="open"?"Partido de prueba creado con tu cupo. Otros clientes pueden unirse desde Partidos abiertos. No se realizó ningún cobro.":"Reserva de prueba guardada en la agenda compartida. No se realizó ningún cobro."};
  }catch{return failed();}
}
export async function joinOpenTestMatchAction(_previous:ClientBookingActionState,form:FormData):Promise<ClientBookingActionState> {
  await requireUser("/partidos");
  const parsed=parseClientJoin(form);
  if(!parsed.ok)return {status:"error",message:parsed.message};
  const supabase=await createServerSupabaseClient();
  if(!supabase)return failed();
  try {
    const {data,error}=await supabase.rpc("join_open_test_match",{p_reservation_id:parsed.value.reservationId,p_request_id:parsed.value.requestId});
    if(error)return failed(error.code);
    if(typeof data!=="string")return failed();
    refresh();
    return {status:"success",reservationId:data,message:"Tu cupo de prueba está guardado en el partido. No se realizó ningún cobro."};
  }catch{return failed();}
}

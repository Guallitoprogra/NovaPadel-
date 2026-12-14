import "server-only";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import type { Court } from "@/lib/reservations";
import type { ClientBookingSlot, ClientOpenMatch, MyTestBooking } from "@/lib/client-bookings";

/** Call only after requireUser; all RPCs also verify a confirmed identity in PostgreSQL. */
export async function loadClientAgenda(date: string) {
  const supabase=await createServerSupabaseClient();
  if(!supabase) return null;
  try {
    const [courts,slots,mine]=await Promise.all([
      supabase.from("courts").select("id,name,sport,court_number,is_active").order("sport").order("court_number"),
      supabase.rpc("list_client_booking_slots",{p_date:date}),
      supabase.rpc("list_my_test_bookings"),
    ]);
    if(courts.error||slots.error||mine.error) return null;
    return {courts:courts.data as Court[],slots:slots.data as ClientBookingSlot[],mine:mine.data as MyTestBooking[]};
  }catch{return null;}
}
export async function loadOpenTestMatches() {
  const supabase=await createServerSupabaseClient();
  if(!supabase) return null;
  try {
    const [courts,matches]=await Promise.all([
      supabase.from("courts").select("id,name,sport,court_number,is_active").order("sport").order("court_number"),
      supabase.rpc("list_open_matches",{p_date:null}),
    ]);
    if(courts.error||matches.error) return null;
    return {courts:courts.data as Court[],matches:matches.data as ClientOpenMatch[]};
  }catch{return null;}
}

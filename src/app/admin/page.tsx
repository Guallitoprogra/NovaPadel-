import Link from "next/link";
import { requireAdmin } from "@/lib/auth";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getReservationDayBounds, safeReservationDate, type Court, type CourtReservation } from "@/lib/reservations";
import { AdminReservations } from "@/components/admin-reservations";
import { AdminAnalytics } from "@/components/admin-analytics";

export const metadata = { title: "Administración", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function AdminPage({searchParams}:{searchParams:Promise<{fecha?:string}>}) {
  await requireAdmin();
  const params=await searchParams;
  const date=safeReservationDate(params.fecha);
  const {start,end}=getReservationDayBounds(date);
  const supabase=await createServerSupabaseClient();
  let courts: Court[]=[];
  let reservations: CourtReservation[]=[];
  let unavailable=!supabase;
  if(supabase){
    try{
      const [catalog,agenda]=await Promise.all([
        supabase.from("courts").select("id,name,sport,court_number,is_active").order("sport").order("court_number"),
        supabase.from("reservations").select("id,court_id,customer_id,guest_name,guest_contact,starts_at,ends_at,status,created_by,created_at,cancelled_by,cancelled_at,cancellation_reason,booking_source,booking_mode,payment_status").gte("starts_at",start).lt("starts_at",end).order("starts_at"),
      ]);
      unavailable=!!catalog.error||!!agenda.error;
      if(!unavailable){courts=catalog.data as Court[];reservations=agenda.data as CourtReservation[];}
    }catch{unavailable=true;}
  }
  return <main id="contenido" className="page-shell"><div className="container">
    <div className="section-heading"><div><p className="eyebrow">PANEL PRIVADO</p><h1>Control Nova.</h1></div><Link className="button button-secondary" href="/mi-cuenta">Mi cuenta</Link></div>
    {unavailable?<section className="empty-state" role="alert"><h2>La agenda no está disponible.</h2><p>No pudimos cargar las canchas y sus reservas. Intenta de nuevo cuando la agenda esté habilitada.</p></section>:<><AdminAnalytics courts={courts} reservations={reservations} date={date}/><AdminReservations courts={courts} reservations={reservations} date={date}/></>}
    <p className="notice">Esta agenda comparte los horarios de reservas manuales y reservas de prueba de clientes. Los pagos de clientes son simulados: no se realizan cobros ni reembolsos.</p>
  </div></main>;
}

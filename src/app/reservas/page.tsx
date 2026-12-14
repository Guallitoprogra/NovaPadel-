import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ClientBookingFlow } from "@/components/client-booking-flow";
import { loadClientAgenda } from "@/lib/client-bookings-server";
import { clientBookingDate } from "@/lib/client-bookings";
import { reservationToday } from "@/lib/reservations";

export const metadata: Metadata={title:"Reservas",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function ReservationsPage({searchParams}:{searchParams:Promise<{modalidad?:string;fecha?:string}>}){
  const {modalidad,fecha}=await searchParams;
  const open=modalidad==="abierto";
  await requireUser(open?"/reservas?modalidad=abierto":"/reservas");
  const now=new Date();
  const date=clientBookingDate(fecha,now);
  const agenda=await loadClientAgenda(date);
  return <main id="contenido" className="page-shell"><div className="container"><nav className="member-nav" aria-label="Mi Nova"><Link href="/reservas" aria-current="page">Reservar</Link><Link href="/partidos">Partidos abiertos</Link><Link href="/mi-cuenta">Mi cuenta</Link></nav>{agenda?<ClientBookingFlow {...agenda} date={date} today={reservationToday(now)} nowMs={now.getTime()} initialMode={open?"open":"private"}/>:<section className="empty-state" role="alert"><h1>No pudimos cargar la agenda.</h1><p>Las reservas de prueba aún no están disponibles. Intenta de nuevo cuando se complete la configuración de la agenda.</p><Link className="button button-secondary" href="/reservas">Volver a consultar</Link></section>}</div></main>;
}

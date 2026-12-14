import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { BookingDemo } from "@/components/booking-demo";

export const metadata: Metadata={title:"Reservas",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function ReservationsPage({searchParams}:{searchParams:Promise<{modalidad?:string}>}){
  const {modalidad}=await searchParams;
  const open=modalidad==="abierto";
  await requireUser(open?"/reservas?modalidad=abierto":"/reservas");
  return <main id="contenido" className="page-shell"><div className="container"><nav className="member-nav" aria-label="Mi Nova"><Link href="/reservas" aria-current="page">Reservar</Link><Link href="/partidos">Partidos abiertos</Link><Link href="/mi-cuenta">Mi cuenta</Link></nav><BookingDemo initialMode={open?"open":"private"}/></div></main>;
}

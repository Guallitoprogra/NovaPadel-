import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { ClientOpenMatches } from "@/components/client-open-matches";
import { loadOpenTestMatches } from "@/lib/client-bookings-server";

export const metadata: Metadata={title:"Partidos abiertos",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function MatchesPage(){
  await requireUser("/partidos");
  const agenda=await loadOpenTestMatches();
  return <main id="contenido" className="page-shell"><div className="container"><nav className="member-nav" aria-label="Mi Nova"><Link href="/reservas">Reservar</Link><Link href="/partidos" aria-current="page">Partidos abiertos</Link><Link href="/mi-cuenta">Mi cuenta</Link></nav>{agenda?<ClientOpenMatches {...agenda} nowMs={Date.now()}/>:<section className="empty-state" role="alert"><h1>No pudimos cargar los partidos.</h1><p>Intenta de nuevo cuando se complete la configuración de la agenda.</p><Link className="button button-secondary" href="/partidos">Volver a consultar</Link></section>}</div></main>;
}

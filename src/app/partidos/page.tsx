import type { Metadata } from "next";
import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { OpenMatchesDemo } from "@/components/open-matches-demo";

export const metadata: Metadata={title:"Partidos abiertos",robots:{index:false,follow:false}};
export const dynamic="force-dynamic";

export default async function MatchesPage(){
  await requireUser("/partidos");
  return <main id="contenido" className="page-shell"><div className="container"><nav className="member-nav" aria-label="Mi Nova"><Link href="/reservas">Reservar</Link><Link href="/partidos" aria-current="page">Partidos abiertos</Link><Link href="/mi-cuenta">Mi cuenta</Link></nav><OpenMatchesDemo/></div></main>;
}

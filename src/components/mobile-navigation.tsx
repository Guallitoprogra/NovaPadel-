"use client";

import Link from "next/link";
import { Menu } from "lucide-react";
import { useRef } from "react";

export function MobileNavigation({links,signedIn}:{links:readonly (readonly [string,string])[];signedIn:boolean}){
  const ref=useRef<HTMLDetailsElement>(null);
  function close(){
    if(ref.current)ref.current.open=false;
  }
  return <details className="mobile-nav" ref={ref} onKeyDown={event=>{if(event.key==="Escape"){close();ref.current?.querySelector("summary")?.focus();}}}>
    <summary aria-label="Abrir menú"><Menu size={22} aria-hidden="true"/><span>Menú</span></summary>
    <nav aria-label="Navegación móvil" onClick={event=>{if((event.target as HTMLElement).closest("a")){close();ref.current?.querySelector("summary")?.focus({preventScroll:true});}}}>
      {links.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}
      {signedIn?<><Link href="/reservas">Reservar</Link><Link href="/partidos">Partidos abiertos</Link><Link href="/mi-cuenta">Mi cuenta</Link></>:<><Link href="/iniciar-sesion">Iniciar sesión</Link><Link href="/crear-cuenta">Crear cuenta</Link></>}
    </nav>
  </details>;
}

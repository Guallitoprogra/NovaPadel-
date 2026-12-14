import Image from "next/image";
import Link from "next/link";
import { getViewer } from "@/lib/auth";
import { MobileNavigation } from "./mobile-navigation";

const links = [
  ["El club", "/#el-club"],
  ["Instalaciones", "/#instalaciones"],
  ["Cómo reservar", "/#como-reservar"],
  ["Ubicación", "/#ubicacion"],
] as const;

export function Brand() {
  return <Link href="/" className="brand" aria-label="Nova Pádel, inicio">
    <Image src="/brand/nova-logo.png" width={70} height={54} alt="" priority />
    <span>NOVA <strong>PÁDEL</strong></span>
  </Link>;
}

export async function SiteHeader() {
  const viewer=await getViewer();
  return <header className="site-header">
    <div className="header-inner container">
      <Brand />
      <nav className="desktop-nav" aria-label="Navegación principal">
        {links.map(([label,href])=><Link key={href} href={href}>{label}</Link>)}
      </nav>
      <div className="header-actions"><Link className="header-login" href={viewer?"/mi-cuenta":"/iniciar-sesion"}>{viewer?"Mi cuenta":"Iniciar sesión"}</Link><Link className="button button-primary" href={viewer?"/reservas":"/crear-cuenta"}>{viewer?"Reservar":"Crear cuenta"}</Link></div>
      <MobileNavigation links={links} signedIn={!!viewer}/>
    </div>
  </header>;
}

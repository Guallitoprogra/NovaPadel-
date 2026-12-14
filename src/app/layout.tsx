import type { Metadata } from "next";
import "@fontsource-variable/manrope";
import "@fontsource-variable/sora";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";

export const metadata: Metadata = {
  title: {default:"Nova Pádel | El juego nos reúne",template:"%s | Nova Pádel"},
  description:"Pádel y pickleball en Quetzaltenango. Conoce Nova Pádel, descubre cómo reservar con tu cuenta y encuentra nuestras instalaciones en Waze.",
  applicationName:"Nova Pádel",
  openGraph:{title:"Nova Pádel | El juego nos reúne",description:"Tu lugar. Tu gente. Tu juego. Pádel y pickleball en Quetzaltenango.",locale:"es_GT",type:"website"},
  robots:{index:true,follow:true},
};

export default function RootLayout({children}:Readonly<{children:React.ReactNode}>) {
  return <html lang="es-GT"><body><a href="#contenido" className="skip-link">Ir al contenido</a><SiteHeader/>{children}<SiteFooter/></body></html>;
}

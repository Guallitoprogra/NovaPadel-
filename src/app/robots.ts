import type { MetadataRoute } from "next";
export default function robots():MetadataRoute.Robots{return{rules:{userAgent:"*",allow:"/",disallow:["/reservas","/partidos","/mi-cuenta","/admin","/auth/","/iniciar-sesion","/crear-cuenta","/recuperar-contrasena","/actualizar-contrasena"]}};}

"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { facilitySlides } from "@/lib/site";
import { CourtIllustration } from "./court-illustration";

export function FacilityCarousel() {
  const [index,setIndex]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [inView,setInView]=useState(false);
  const [interacting,setInteracting]=useState(false);
  const ref=useRef<HTMLDivElement>(null);
  useEffect(()=>{
    const media=window.matchMedia("(prefers-reduced-motion: reduce)");
    setPlaying(!media.matches);
    const onChange=()=>{if(media.matches)setPlaying(false);};
    media.addEventListener("change",onChange);
    const observer=new IntersectionObserver(([entry])=>setInView(entry.isIntersecting),{threshold:.25});
    if(ref.current)observer.observe(ref.current);
    return()=>{media.removeEventListener("change",onChange);observer.disconnect();};
  },[]);
  useEffect(()=>{
    if(!playing||!inView||interacting)return;
    const timer=window.setInterval(()=>{if(!document.hidden)setIndex(value=>(value+1)%facilitySlides.length);},6000);
    return()=>window.clearInterval(timer);
  },[playing,inView,interacting]);
  const slide=facilitySlides[index];
  return <div ref={ref} className="facility-layout" onMouseEnter={()=>setInteracting(true)} onMouseLeave={()=>setInteracting(false)} onFocusCapture={()=>setInteracting(true)} onBlurCapture={event=>{if(!event.currentTarget.contains(event.relatedTarget))setInteracting(false);}} aria-roledescription="carrusel" aria-label="Descubre Nova Pádel">
    <div className="facility-editorial"><span className="eyebrow">EL ESPACIO PARA TU JUEGO</span><h2>Tu lugar.<br/>Tu gente.<br/><em>Tu juego.</em></h2><p>La experiencia Nova empieza en la cancha y continúa con quienes la compartes.</p><div className="carousel-controls"><button type="button" onClick={()=>setIndex(value=>(value+facilitySlides.length-1)%facilitySlides.length)} aria-label="Anterior"><ChevronLeft size={20}/></button><button type="button" onClick={()=>setPlaying(value=>!value)} aria-label={playing?"Pausar carrusel":"Reproducir carrusel"}>{playing?<Pause size={17}/>:<Play size={17}/>}</button><button type="button" onClick={()=>setIndex(value=>(value+1)%facilitySlides.length)} aria-label="Siguiente"><ChevronRight size={20}/></button><span className="carousel-pagination">{String(index+1).padStart(2,"0")} / {String(facilitySlides.length).padStart(2,"0")}</span></div></div>
    <div className={`facility-slide facility-slide-${slide.variant}`}><div className="facility-media">{slide.image?<Image src={slide.image} alt={slide.alt} fill sizes="(max-width: 760px) 100vw, 65vw"/>:<CourtIllustration variant={slide.variant} label={slide.alt}/>}<span className="facility-reference">{slide.image?slide.category:"Vista conceptual"}</span></div><div className="facility-copy"><span className="eyebrow">{slide.category}</span><h3>{slide.title}</h3><p>{slide.description}</p></div></div>
  </div>;
}

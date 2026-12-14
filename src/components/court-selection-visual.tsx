"use client";

import { useEffect, useRef, useState } from "react";
import { CourtIllustration } from "./court-illustration";
import "./court-selection-visual.css";

export function CourtSelectionVisual({sport,court}:{sport:"padel"|"pickleball";court:1|2}) {
  const selection=`${sport}-${court}`;
  const previous=useRef(selection);
  const [sequence,setSequence]=useState(0);
  useEffect(()=>{
    if(previous.current!==selection){previous.current=selection;setSequence(value=>value+1);}
  },[selection]);
  const name=sport==="padel"?"Pádel":"Pickleball";
  return <figure className="court-selection-visual">
    <div className="court-selection-stage" key={`${selection}-${sequence}`} data-animate={sequence>0}>
      <CourtIllustration variant={sport} label={sport==="padel"?"Ilustración de pádel con superficie azul, red central y cerramiento de cristal y malla":"Ilustración de pickleball con zona de no volea junto a la red y pelota perforada"}/>
    </div>
    <figcaption><div aria-live="polite"><span className="eyebrow">TU CANCHA</span><strong>{name} {court}</strong></div><span>{sport==="padel"?"Cristal, malla y juego en equipo.":"Otro ritmo. Las mismas ganas de jugar."}<small>Ilustración de referencia</small></span></figcaption>
  </figure>;
}

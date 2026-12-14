"use client";

import { useState } from "react";
import { CourtSelectionVisual } from "./court-selection-visual";

/** Public illustration only: no availability, reservation or payment actions. */
export function SportSelectionExample(){
  const [sport,setSport]=useState<"padel"|"pickleball">("padel");
  return <div className="sport-selection-example">
    <div className="segmented" aria-label="Explora los deportes de Nova">
      <button type="button" aria-pressed={sport==="padel"} onClick={()=>setSport("padel")}>Pádel</button>
      <button type="button" aria-pressed={sport==="pickleball"} onClick={()=>setSport("pickleball")}>Pickleball</button>
    </div>
    <CourtSelectionVisual sport={sport} court={1}/>
    <p>Ejemplo visual. Para consultar horarios y reservar, inicia sesión.</p>
  </div>;
}

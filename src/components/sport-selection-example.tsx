"use client";

import { useState } from "react";
import { BookingCourtMap } from "./booking-court-map";
import { COURTS } from "@/lib/reservations";
import "./sport-selection-example.css";

/** Public illustration only: no availability, reservation or payment actions. */
export function SportSelectionExample(){
  const [sport,setSport]=useState<"padel"|"pickleball">("padel");
  const [courtNumber,setCourtNumber]=useState<1|2>(1);
  const courts=COURTS.filter(court=>court.sport===sport);
  const selected=courts.find(court=>court.court_number===courtNumber);
  return <div className="sport-selection-example">
    <div className="segmented" aria-label="Explora los deportes de Nova">
      <button type="button" aria-pressed={sport==="padel"} onClick={()=>setSport("padel")}>Pádel</button>
      <button type="button" aria-pressed={sport==="pickleball"} onClick={()=>setSport("pickleball")}>Pickleball</button>
    </div>
    <BookingCourtMap courts={courts} selectedCourtId={selected?.id??null} onSelect={id=>setCourtNumber(courts.find(court=>court.id===id)?.court_number??1)} preview/>
    <p>Ejemplo visual. Para consultar horarios y reservar, inicia sesión.</p>
  </div>;
}

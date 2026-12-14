"use client";

import { useId } from "react";
import type { Court } from "@/lib/reservations";
import "./booking-court-map.css";

export interface BookingCourtMapProps {
  courts: readonly Court[];
  selectedCourtId: string | null;
  onSelect: (id: string) => void;
  availability?: Readonly<Record<string, { label: string; available: boolean }>>;
  disabled?: boolean;
  preview?: boolean;
}

/** Original aerial drawings: the arrangement does not represent the club's floor plan. */
function CourtDrawing({ sport }: { sport: Court["sport"] }) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const isPadel = sport === "padel";
  return <svg className="booking-map-court-svg" viewBox="0 0 192 338" aria-hidden="true" focusable="false">
    <defs>
      <linearGradient id={`${id}-blue`} x1="0" y1="0" x2="1" y2="1"><stop stopColor="#1699dd"/><stop offset="1" stopColor="#0873bd"/></linearGradient>
      <pattern id={`${id}-mesh`} width="5" height="5" patternUnits="userSpaceOnUse"><path d="M5 0H0V5" fill="none" stroke="#87a4b0" strokeWidth=".7"/></pattern>
      <pattern id={`${id}-net`} width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="#142d3b" strokeWidth=".75"/></pattern>
    </defs>
    <rect x="9" y="8" width="178" height="322" rx="3" fill="#060f13" fillOpacity=".28"/>
    <rect x="4" y="4" width="184" height="328" rx="3" fill={isPadel ? "#263d48" : "#416d58"}/>
    {isPadel && <>
      <rect x="14" y="13" width="164" height="310" fill={`url(#${id}-mesh)`} stroke="#758e98" strokeWidth="1.5"/>
      <rect x="19" y="18" width="154" height="300" fill="#bdddea" fillOpacity=".16" stroke="#badbe4" strokeOpacity=".55"/>
    </>}
    <rect x="24" y="24" width="144" height="288" fill={`url(#${id}-blue)`}/>
    {!isPadel && <rect x="24" y="122" width="144" height="92" fill="#074d76"/>}
    <g fill="none" stroke="#edfaff" strokeWidth="1.9">
      <rect x="24" y="24" width="144" height="288"/>
      {isPadel ? <><path d="M24 67H168M24 269H168"/><path d="M96 67V269"/></> : <><path d="M24 122H168M24 214H168"/><path d="M96 24V122M96 214V312"/></>}
    </g>
    <rect x="22" y="165" width="148" height="7" fill={`url(#${id}-net)`}/>
    <path d="M22 165H170" stroke="#eff8fc" strokeWidth="2.3"/>
    <path d="M21 161V174M171 161V174" stroke="#182d37" strokeWidth="3"/>
    {isPadel && <g fill="none" stroke="#172c37" strokeWidth="2.5">
      <rect x="14" y="13" width="164" height="310"/>
      <path d="M55 13V23M96 13V23M137 13V23M55 313V323M96 313V323M137 313V323M14 75H23M14 137H23M14 199H23M14 261H23M169 75H178M169 137H178M169 199H178M169 261H178"/>
    </g>}
    {isPadel && <g stroke="#e0f5ff" strokeOpacity=".4" strokeWidth="2"><path d="M45 17H70M120 319H145M18 42V66M174 272V296"/></g>}
  </svg>;
}

export function BookingCourtMap({ courts, selectedCourtId, onSelect, availability, disabled = false, preview = false }: BookingCourtMapProps) {
  const id = useId();
  return <section className="booking-court-map" aria-labelledby={`${id}-title`} aria-describedby={`${id}-caption`}>
    <header className="booking-map-heading">
      <div><p className="eyebrow">ENCUENTRA TU LUGAR</p><h2 id={`${id}-title`}>Elige tu cancha.</h2></div>
      <span className="booking-map-count">{courts.length} canchas</span>
    </header>
    <p className="booking-map-instruction">{preview ? "Prueba la selección visual de cancha antes de crear tu cuenta." : "Selecciona una cancha para ver sus horarios y preparar tu partido."}</p>

    <ul className="booking-map-grid">
      {courts.map((court) => {
        const selected = selectedCourtId === court.id;
        const state = availability?.[court.id];
        const label = !court.is_active ? "Fuera de servicio" : state?.label || (preview ? "Ejemplo visual" : "Ver horarios");
        return <li key={court.id}>
          <button
            className="booking-map-court"
            type="button"
            aria-pressed={selected}
            aria-label={`${court.name}. ${label}${selected ? ". Seleccionada" : ""}`}
            disabled={disabled || !court.is_active}
            data-unavailable={court.is_active && state?.available === false}
            onClick={() => onSelect(court.id)}
          >
            <span className="booking-map-court-heading"><strong>{court.name}</strong><span className="booking-map-select-icon" aria-hidden="true">{selected ? <svg viewBox="0 0 20 20"><path d="m5 10 3.5 3.5L15 7"/></svg> : <svg viewBox="0 0 20 20"><path d="M5 10h10m-4-4 4 4-4 4"/></svg>}</span></span>
            <span className="booking-map-drawing"><CourtDrawing sport={court.sport}/><span className="booking-map-court-number" aria-hidden="true">0{court.court_number}</span></span>
            <span className="booking-map-court-footer"><span className="booking-map-status"><i aria-hidden="true"/>{label}</span><span className="booking-map-selected-label">{selected ? "Seleccionada" : "Seleccionar"}</span></span>
          </button>
        </li>;
      })}
    </ul>

    <p id={`${id}-caption`} className="booking-map-caption">Distribución ilustrativa de las canchas. {preview ? "Inicia sesión para consultar horarios y reservar." : "Los horarios corresponden a la fecha seleccionada."}</p>
  </section>;
}

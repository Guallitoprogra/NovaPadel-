"use client";

import { useId } from "react";
import "./court-illustration.css";

type Props = { variant?: "padel" | "pickleball" | "community"; label?: string };

/** Original vector artwork. Reference photographs are not facility photos. */
export function CourtIllustration({ variant = "padel", label }: Props) {
  const id = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const pickleball = variant === "pickleball";
  return <div className={`court-art court-model court-art-${variant}`} {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true as const })}>
    <svg className="court-model-svg" viewBox="0 0 900 620" aria-hidden="true" focusable="false">
      <defs>
        <pattern id={`${id}-mesh`} width="9" height="9" patternUnits="userSpaceOnUse"><path d="M9 0H0V9" fill="none" stroke="#263d49" strokeWidth="1" opacity=".65"/></pattern>
        <pattern id={`${id}-net`} width="6" height="6" patternUnits="userSpaceOnUse"><path d="M6 0H0V6" fill="none" stroke="#172c37" strokeWidth=".9"/></pattern>
      </defs>
      <path d="M270 183H630L805 570H95Z" fill="#071b24" opacity=".2"/>
      <path d="M275 177H625L780 550H120Z" fill={pickleball ? "#4f825f" : "#263d48"}/>
      {!pickleball && <g className="court-enclosure-rear">
        <path d="M285 170V34H615V170Z" fill="#cbeaf3" fillOpacity=".13" stroke="#91bac9" strokeWidth="2"/>
        <path d="M285 34H615V74H285Z" fill={`url(#${id}-mesh)`}/>
        {[285,367.5,450,532.5,615].map(x => <path key={x} d={`M${x} 34V170`} stroke="#243b48" strokeWidth="5"/>)}
        <path d="M285 74H615" stroke="#243b48" strokeWidth="4"/>
        <path d="M285 34L140 399V535L285 170ZM615 34L760 399V535L615 170Z" fill="#cbeaf3" fillOpacity=".1" stroke="#648494" strokeWidth="2"/>
        <path d="M285 34L140 399V443L285 78ZM615 34L760 399V443L615 78Z" fill={`url(#${id}-mesh)`}/>
      </g>}
      <path d="M285 170H615L760 535H140Z" fill="#087dca"/>
      {pickleball && <path d="M237 290H663L703 390H197Z" fill="#07547e"/>}
      <g fill="none" stroke="#eefbff" strokeWidth="3">
        <path d="M285 170H615L760 535H140Z"/>
        {pickleball ? <>
          <path d="M237 290H663M197 390H703"/>
          <path d="M450 170V290M450 390V535"/>
        </> : <>
          <path d="M263 225H637M168 465H732"/>
          <path d="M450 225V465"/>
        </>}
      </g>
      <g className="court-model-net">
        <path d="M211 315H689L693 343H207Z" fill={`url(#${id}-net)`}/>
        <path d="M211 315H689" stroke="#edf8fa" strokeWidth="4"/>
        <path d="M208 312V347M692 312V347" stroke="#162e3b" strokeWidth="6"/>
      </g>
      {!pickleball && <g className="court-enclosure-front">
        <path d="M140 443H760V535H140Z" fill="#d7f5ff" fillOpacity=".1"/>
        <path d="M140 399H760V443H140Z" fill={`url(#${id}-mesh)`} fillOpacity=".8"/>
        {[140,295,450,605,760].map(x => <path key={x} d={`M${x} 399V535`} stroke="#243b48" strokeWidth="5"/>)}
        <path d="M140 399H760M140 443H760M140 535H760" fill="none" stroke="#243b48" strokeWidth="4"/>
        {[.0,.25,.75,1].map(t => {
          const x=285-145*t,y=170+365*t;
          return <g key={t}><path d={`M${x} ${y-136}V${y}M${900-x} ${y-136}V${y}`} stroke="#243b48" strokeWidth="5"/></g>;
        })}
        <path d="M285 34L140 399M615 34L760 399M285 78L140 443M615 78L760 443" fill="none" stroke="#243b48" strokeWidth="4"/>
        <path d="M318 86L340 143M496 86L518 143M179 458L201 518M639 458L661 518" stroke="#e7faff" strokeWidth="5" opacity=".2"/>
      </g>}
      <g transform="translate(675 264)"><g className="court-model-ball">
        <ellipse cx="8" cy="32" rx="19" ry="7" fill="#07283c" opacity=".18"/>
        <circle r="23" fill="#f4d419"/>
        {pickleball ? <g fill="#8a981e"><ellipse cx="-10" cy="-5" rx="4" ry="5"/><ellipse cx="7" cy="-11" rx="4" ry="4"/><ellipse cx="9" cy="7" rx="5" ry="5"/><ellipse cx="-7" cy="12" rx="3.5" ry="4"/></g> : <path d="M-8-21C12-8 12 8-8 21M9-21C-11-7-11 7 9 21" fill="none" stroke="#fff7b7" strokeWidth="1.5"/>}
      </g></g>
    </svg>
  </div>;
}

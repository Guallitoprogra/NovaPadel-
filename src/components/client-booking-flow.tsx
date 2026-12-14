"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, ArrowRight, CalendarDays, Check, RefreshCw, X } from "lucide-react";
import { BookingCourtMap } from "./booking-court-map";
import { createClientTestReservationAction } from "@/app/reservas/actions";
import {
  addBookingDays, BOOKING_WINDOW_DAYS, bookingMoney, CLIENT_TEST_RATES, clientSlotStatus,
  INITIAL_BOOKING_ACTION, type ClientBookingMode, type ClientBookingSlot, type MyTestBooking,
} from "@/lib/client-bookings";
import { RESERVATION_HOURS, reservationDateLabel, reservationTime, reservationToday, type Court, type ReservationSport } from "@/lib/reservations";
import "./client-booking-flow.css";

interface Props {
  courts: Court[];
  slots: ClientBookingSlot[];
  mine: MyTestBooking[];
  date: string;
  today: string;
  nowMs: number;
  initialMode: ClientBookingMode;
}
const hourLabel=(hour:number)=>`${String(hour).padStart(2,"0")}:00`;

function BookingPanel({court,slots,date,nowMs,initialMode,onClose,onReview,onBusy,loading}:{court:Court;slots:ClientBookingSlot[];date:string;nowMs:number;initialMode:ClientBookingMode;onClose:()=>void;onReview:(review:boolean)=>void;onBusy:(busy:boolean)=>void;loading:boolean}) {
  const [hour,setHour]=useState<number|null>(null);
  const [mode,setMode]=useState(initialMode);
  const [review,setReview]=useState(false);
  const [requestId,setRequestId]=useState("");
  const [state,action,pending]=useActionState(createClientTestReservationAction,INITIAL_BOOKING_ACTION);
  const heading=useRef<HTMLHeadingElement>(null);
  useEffect(()=>{setRequestId(crypto.randomUUID());heading.current?.focus({preventScroll:true});},[]);
  useEffect(()=>{onBusy(pending);},[pending,onBusy]);
  const availability=hour===null?null:clientSlotStatus(court,slots,date,hour,nowMs);
  const total=CLIENT_TEST_RATES[court.sport],amount=mode==="open"?total/4:total;
  function revise(){setReview(false);onReview(false);heading.current?.focus({preventScroll:true});}
  function close(){if(!pending){onReview(false);onClose();}}
  return <section className="client-booking-panel" aria-labelledby="client-booking-panel-title" onKeyDown={event=>{if(event.key==="Escape")close();}}>
    <header className="client-panel-heading"><div><p className="eyebrow">TU PRÓXIMO PARTIDO</p><h2 id="client-booking-panel-title" ref={heading} tabIndex={-1}>{state.status==="success"?"Nos vemos en la cancha.":review?"Todo listo para jugar.":court.name}</h2></div><button className="client-panel-close" type="button" onClick={close} disabled={pending} aria-label="Cerrar selección de cancha"><X size={20}/></button></header>
    {state.status==="success" ? <div className="client-booking-success"><span className="client-booking-check" aria-hidden="true"><Check/></span><p role="status">{state.message}</p><p>{court.name} · {reservationDateLabel(date)} · {hour===null?"":hourLabel(hour)}</p><div className="button-row"><button className="button button-secondary" type="button" onClick={close}>Elegir otra cancha</button>{mode==="open"&&<Link className="button button-primary" href="/partidos">Ver mi partido</Link>}</div></div> : <form action={action}>
      <input type="hidden" name="court_id" value={court.id}/><input type="hidden" name="date" value={date}/><input type="hidden" name="hour" value={hour??""}/><input type="hidden" name="mode" value={mode}/><input type="hidden" name="request_id" value={requestId}/>
      <p className="client-panel-date"><CalendarDays size={17} aria-hidden="true"/>{reservationDateLabel(date)}</p>
      {!review ? <>
        <fieldset className="field" disabled={pending||loading}><legend>Elige tu horario</legend><p className="muted">60 minutos por reserva de prueba · Hora de Guatemala.</p><div className="client-time-grid">{RESERVATION_HOURS.map(option=>{
          const status=clientSlotStatus(court,slots,date,option,nowMs);
          return <button type="button" key={option} className="client-time-slot" disabled={!status.available} aria-pressed={hour===option&&status.available} aria-label={`${hourLabel(option)}. ${status.label}`} onClick={()=>{setHour(option);setRequestId(crypto.randomUUID());}}><strong>{hourLabel(option)}</strong><span>{status.label}</span></button>;
        })}</div><Link className="text-link" href="/partidos">¿Falta tu grupo? Encuentra un partido abierto</Link></fieldset>
        <fieldset className="field client-mode-field" disabled={pending||loading}><legend>¿Cómo quieres jugar?</legend><div className="client-mode-options">
          <button type="button" aria-pressed={mode==="private"} onClick={()=>{setMode("private");setRequestId(crypto.randomUUID());}}><strong>Cancha privada</strong><span>La cancha completa para tu grupo.</span></button>
          <button type="button" aria-pressed={mode==="open"} onClick={()=>{setMode("open");setRequestId(crypto.randomUUID());}}><strong>Partido abierto</strong><span>Publica el partido para reunir cuatro jugadores.</span></button>
        </div>{mode==="open"&&<p className="muted">Reservas un cupo. Tu acompañante se une con su cuenta y cada jugador cubre su parte.</p>}</fieldset>
        <div className="client-panel-total"><span>{mode==="open"?"Tu cupo de prueba":"Cancha completa de prueba"}</span><strong>{bookingMoney(amount)}</strong></div>
        <button className="button button-primary client-panel-next" type="button" disabled={loading||!availability?.available||!requestId} onClick={()=>{setReview(true);onReview(true);heading.current?.focus({preventScroll:true});}}>Revisar mi reserva<ArrowRight size={18} aria-hidden="true"/></button>
      </> : <>
        <dl className="client-review-list"><div><dt>Cancha</dt><dd>{court.name}</dd></div><div><dt>Horario</dt><dd>{hour===null?"":`${hourLabel(hour)} – ${hourLabel(hour+1)}`}</dd></div><div><dt>Modalidad</dt><dd>{mode==="open"?"Partido abierto · 4 jugadores":"Cancha privada"}</dd></div><div><dt>Cancha completa</dt><dd>{bookingMoney(total)}</dd></div>{mode==="open"&&<div><dt>Tu participación</dt><dd>1 de 4 cupos</dd></div>}<div className="client-review-amount"><dt>{mode==="open"?"Por tu cupo":"Total de referencia"}</dt><dd>{bookingMoney(amount)}</dd></div></dl>
        <p className="notice">Estás confirmando una reserva de prueba. Se guardará y ocupará el horario en la agenda de pruebas. El pago es simulado: no se te pedirá tarjeta ni se realizará un cobro.</p>
        <div className="client-review-actions"><button className="text-link" type="button" onClick={revise} disabled={pending||loading}><ArrowLeft size={16} aria-hidden="true"/>Editar selección</button><button className="button button-primary" type="submit" disabled={pending||loading||!requestId||!availability?.available}>{pending?"Guardando…":"Confirmar reserva de prueba"}</button></div>
        {!availability?.available&&<p className="notice" role="alert">Este horario ya no está disponible. Actualiza los horarios para elegir otro.</p>}
      </>}
      {state.status==="error"&&<p className="notice client-booking-error" role="alert">{state.message}</p>}
      <p className="client-test-note">Tarifas y duración de referencia. Los pagos siguen en prueba.</p>
    </form>}
  </section>;
}

export function ClientBookingFlow({courts,slots,mine,date,today,nowMs,initialMode}:Props) {
  const router=useRouter();
  const [transitioning,startTransition]=useTransition();
  const [sport,setSport]=useState<ReservationSport|"all">("all");
  const [selectedId,setSelectedId]=useState<string|null>(null);
  const [review,setReview]=useState(false);
  const [busy,setBusy]=useState(false);
  const [currentTime,setCurrentTime]=useState(nowMs);
  const panel=useRef<HTMLDivElement>(null);
  useEffect(()=>{const update=()=>setCurrentTime(Math.max(nowMs,Date.now()));update();const interval=window.setInterval(update,30_000);return()=>window.clearInterval(interval);},[nowMs]);
  const selected=courts.find(court=>court.id===selectedId&&court.is_active)??null;
  const visible=courts.filter(court=>sport==="all"||court.sport===sport);
  const dates=Array.from({length:7},(_,index)=>addBookingDays(today,index));
  const maxDate=addBookingDays(today,BOOKING_WINDOW_DAYS);
  const states=Object.fromEntries(courts.map(court=>{
    const count=RESERVATION_HOURS.filter(hour=>clientSlotStatus(court,slots,date,hour,currentTime).available).length;
    return [court.id,{available:count>0,label:!court.is_active?"Fuera de servicio":count>0?`${count} horarios disponibles`:"Sin horarios disponibles"}];
  }));
  function chooseDate(value:string){
    if(busy||transitioning||!/^\d{4}-\d{2}-\d{2}$/.test(value)||value<today||value>maxDate||value===date)return;
    setReview(false);
    startTransition(()=>router.replace(`/reservas?fecha=${value}${initialMode==="open"?"&modalidad=abierto":""}`,{scroll:false}));
  }
  function selectCourt(id:string){
    if(busy||transitioning)return;
    setSelectedId(id);setReview(false);
    requestAnimationFrame(()=>panel.current?.scrollIntoView({block:"nearest",behavior:window.matchMedia("(prefers-reduced-motion: reduce)").matches?"instant":"smooth"}));
  }
  return <section className="client-booking-flow" aria-labelledby="client-booking-title">
    <div className="section-heading"><div><p className="eyebrow">EL JUEGO EMPIEZA AQUÍ</p><h1 id="client-booking-title">Tu cancha. Tu próximo partido.</h1><p className="muted">Elige dónde jugar, encuentra tu horario y reúne a tu grupo.</p></div><span className="demo-badge">Reservas de prueba · Pago simulado</span></div>
    <ol className="client-booking-progress" aria-label="Pasos para reservar"><li aria-current={!selected?"step":undefined}><span>01</span>Elige tu cancha</li><li aria-current={selected&&!review?"step":undefined}><span>02</span>Encuentra tu horario</li><li aria-current={selected&&review?"step":undefined}><span>03</span>Revisa y confirma</li></ol>
    <div className="client-booking-toolbar"><label className="field">Fecha para jugar<input className="input" type="date" value={date} min={today} max={maxDate} onChange={event=>chooseDate(event.target.value)} disabled={transitioning||busy}/></label><fieldset className="field"><legend>Deporte</legend><div className="segmented">{(["all","padel","pickleball"] as const).map(option=><button type="button" key={option} aria-pressed={sport===option} disabled={transitioning||busy} onClick={()=>{setSport(option);setSelectedId(null);setReview(false);}}>{option==="all"?"Todos":option==="padel"?"Pádel":"Pickleball"}</button>)}</div></fieldset><button type="button" className="text-link" disabled={transitioning||busy} onClick={()=>startTransition(()=>router.refresh())}><RefreshCw size={16} aria-hidden="true"/>{transitioning?"Actualizando…":"Actualizar horarios"}</button></div>
    <div className="client-date-strip" aria-label="Fechas próximas">{dates.map(value=>{const day=new Date(`${value}T12:00:00Z`);return <button type="button" key={value} aria-pressed={date===value} disabled={transitioning||busy} onClick={()=>chooseDate(value)}><span>{value===today?"Hoy":new Intl.DateTimeFormat("es-GT",{weekday:"short",timeZone:"America/Guatemala"}).format(day)}</span><strong>{new Intl.DateTimeFormat("es-GT",{day:"2-digit",timeZone:"America/Guatemala"}).format(day)}</strong></button>;})}</div>
    <p className="client-agenda-label" aria-live="polite">{transitioning?"Consultando disponibilidad…":reservationDateLabel(date)} · Hora de Guatemala</p>
    <div className="client-booking-layout" data-selected={Boolean(selected)} aria-busy={transitioning}>
      <BookingCourtMap courts={visible} selectedCourtId={selected?.id??null} onSelect={selectCourt} availability={states} disabled={transitioning||busy}/>
      {selected&&<div ref={panel}><BookingPanel key={`${selected.id}-${date}`} court={selected} slots={slots} date={date} nowMs={currentTime} initialMode={initialMode} onClose={()=>setSelectedId(null)} onReview={setReview} onBusy={setBusy} loading={transitioning}/></div>}
    </div>
    <p className="client-test-note">La disponibilidad se consulta al cargar o actualizar. El horario se comprueba de nuevo al confirmar para evitar reservas duplicadas.</p>
    <section className="client-my-bookings" aria-labelledby="my-test-bookings-title"><div className="section-heading"><div><p className="eyebrow">MI NOVA</p><h2 id="my-test-bookings-title">Tus reservas de prueba.</h2></div><Link className="text-link" href="/partidos">Ver partidos abiertos<ArrowRight size={16} aria-hidden="true"/></Link></div>{mine.length===0?<p className="muted">Aquí aparecerán tus reservas y los partidos a los que te unas. Se conservarán al cerrar sesión.</p>:<ul>{mine.map(item=><li key={item.reservation_id} data-cancelled={item.status==="cancelled"}><div><strong>{courts.find(court=>court.id===item.court_id)?.name??"Cancha"}</strong><span>{reservationDateLabel(reservationToday(new Date(item.starts_at)))} · {reservationTime(item.starts_at)} – {reservationTime(item.ends_at)}</span></div><div><span>{item.status==="cancelled"?"Cancelada":item.booking_mode==="open"?"Partido abierto":"Cancha privada"}</span><strong>{bookingMoney(item.amount_cents)} · Pago simulado</strong>{item.booking_mode==="open"&&item.status==="confirmed"&&<Link href="/partidos" className="text-link">Ver cupos</Link>}</div></li>)}</ul>}</section>
    <p className="notice">Partidos abiertos: cada persona se une con su cuenta y cubre su cupo. El aviso al organizador una hora antes, si faltan jugadores, está pendiente de activación. Esta prueba no envía notificaciones ni cobra importes faltantes.</p>
  </section>;
}

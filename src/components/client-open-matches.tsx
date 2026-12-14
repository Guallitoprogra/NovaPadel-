"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState, useEffect, useState, useTransition } from "react";
import { joinOpenTestMatchAction } from "@/app/reservas/actions";
import { bookingMoney, INITIAL_BOOKING_ACTION, type ClientOpenMatch } from "@/lib/client-bookings";
import { reservationTime, type Court } from "@/lib/reservations";
import "./client-open-matches.css";

interface Props {
  courts: Court[];
  matches: ClientOpenMatch[];
  nowMs: number;
}

function matchDate(value: string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala", weekday: "long", day: "numeric", month: "long",
  }).format(new Date(value));
}

function OpenMatchCard({ match, court, nowMs }: { match: ClientOpenMatch; court?: Court; nowMs: number }) {
  const [state, action, pending] = useActionState(joinOpenTestMatchAction, INITIAL_BOOKING_ACTION);
  const [requestId, setRequestId] = useState("");
  useEffect(() => {
    if (typeof crypto.randomUUID === "function") setRequestId(crypto.randomUUID());
  }, []);

  const validPlayers = Number.isInteger(match.player_count) && match.player_count >= 1 && match.player_count <= 4;
  const players = validPlayers ? match.player_count : 0;
  const joined = match.joined || state.status === "success";
  const full = validPlayers && players === 4;
  const start = Date.parse(match.starts_at);
  const end = Date.parse(match.ends_at);
  const past = !Number.isFinite(start) || !Number.isFinite(end) || start <= nowMs || end <= start;
  const inactive = !court?.is_active;
  const validPrice = Number.isInteger(match.seat_cents) && match.seat_cents >= 0;
  const disabled = joined || full || inactive || past || !validPlayers || !validPrice || pending || !requestId;
  const label = pending ? "Guardando tu cupo…"
    : joined ? "Tu cupo está reservado"
      : inactive ? "Cancha fuera de servicio"
        : past ? "Horario no disponible"
          : full ? "Partido completo"
            : !validPlayers || !validPrice ? "Actualiza los partidos"
              : "Confirmar mi cupo de prueba";

  return <article className="client-match-card" aria-label={`Partido de ${court?.name ?? "cancha no disponible"}`}>
    <header className="client-match-heading"><p className="eyebrow">{joined ? "YA ESTÁS DENTRO" : full ? "GRUPO COMPLETO" : "PARTIDO ABIERTO"}</p><span className="client-match-sport">{court?.sport === "padel" ? "Pádel" : court?.sport === "pickleball" ? "Pickleball" : "Cancha"}</span></header>
    <h2>{court?.name ?? "Cancha no disponible"}</h2>
    <p className="client-match-date"><time dateTime={match.starts_at}>{matchDate(match.starts_at)}</time></p>
    <p className="client-match-time">{reservationTime(match.starts_at)} – {reservationTime(match.ends_at)}<span>Hora de Guatemala</span></p>

    <div className="client-match-players" role="img" aria-label={validPlayers ? `${players} de 4 jugadores; ${4 - players} cupos disponibles` : "Cupos pendientes de actualizar"}>
      {Array.from({ length: 4 }, (_, index) => <span key={index} data-filled={validPlayers && index < players} aria-hidden="true">{validPlayers && index < players ? <svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M6 19v-2a6 6 0 0 1 12 0v2"/></svg> : "+"}</span>)}
    </div>
    <p className="client-match-capacity">{validPlayers ? <><strong>{players} de 4 jugadores</strong><span>{full ? "Todos los cupos están reservados" : `${4 - players} ${4 - players === 1 ? "cupo disponible" : "cupos disponibles"}`}</span></> : "Actualiza la lista para consultar los cupos."}</p>
    {match.is_organizer && <p className="client-match-organizer">Organizas este partido.</p>}

    <div className="client-match-price"><span>Importe por jugador · prueba</span><strong>{validPrice ? bookingMoney(match.seat_cents) : "Por confirmar"}</strong></div>
    <form action={action} className="client-match-form" aria-busy={pending}>
      <input type="hidden" name="reservation_id" value={match.reservation_id}/>
      <input type="hidden" name="request_id" value={requestId}/>
      <button className="button button-primary" type="submit" disabled={disabled}>{label}</button>
    </form>
    <p className="client-match-payment-note">Se guarda tu participación en la agenda. No se realiza ningún cobro.</p>
    {state.status !== "idle" && state.message && <p className={`client-match-feedback client-match-feedback-${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>}
  </article>;
}

export function ClientOpenMatches({ courts, matches, nowMs }: Props) {
  const router = useRouter();
  const [refreshing, startRefresh] = useTransition();
  const [currentTime, setCurrentTime] = useState(nowMs);
  useEffect(() => {
    const update = () => setCurrentTime(Math.max(nowMs, Date.now()));
    update();
    const interval = window.setInterval(update, 30_000);
    return () => window.clearInterval(interval);
  }, [nowMs]);

  const futureMatches = matches.filter((match) => Number.isFinite(Date.parse(match.starts_at)) && Date.parse(match.starts_at) > currentTime).sort((first, second) => first.starts_at.localeCompare(second.starts_at));
  return <section className="client-open-matches" aria-labelledby="client-open-matches-title">
    <div className="section-heading client-matches-intro"><div><p className="eyebrow">LA COMUNIDAD JUEGA CONTIGO</p><h1 id="client-open-matches-title">Encuentra tu partido.</h1><p className="muted">Únete a un grupo o abre tu propia cancha para que otros clientes se sumen.</p></div></div>
    <div className="client-matches-toolbar"><Link className="button button-primary" href="/reservas?modalidad=abierto">Crear partido abierto</Link><button className="button button-secondary" type="button" disabled={refreshing} aria-busy={refreshing} onClick={() => startRefresh(() => router.refresh())}>{refreshing ? "Actualizando…" : "Actualizar partidos"}</button></div>
    <p className="client-matches-test-note"><span className="demo-badge">Pruebas · Sin cobros</span> Los cupos se guardan en la agenda compartida. Cada jugador confirma únicamente su participación y el importe de referencia de su cupo.</p>

    {futureMatches.length ? <div className="client-matches-grid">{futureMatches.map((match) => <OpenMatchCard key={match.reservation_id} match={match} court={courts.find((court) => court.id === match.court_id)} nowMs={currentTime}/>)}</div> : <div className="client-matches-empty"><span className="client-matches-empty-symbol" aria-hidden="true">+</span><h2>El próximo partido puede ser tuyo.</h2><p>No hay partidos abiertos futuros para mostrar. Elige cancha y horario para crear uno y permitir que otros clientes se unan.</p><Link className="text-link" href="/reservas?modalidad=abierto">Crear el primer partido</Link></div>}

    <aside className="client-matches-rules" aria-label="Reglas de los partidos abiertos de prueba"><h2>Tu grupo, a tu ritmo.</h2><p>Cada partido tiene cuatro cupos. Al abrirlo reservas el tuyo; tu acompañante debe entrar con su propia cuenta y confirmar el suyo.</p><p>El aviso al organizador una hora antes, cuando faltan jugadores, todavía no está habilitado. No se envían notificaciones ni se cobran importes faltantes automáticamente. Las reglas de cancelación y reembolso están pendientes de definir.</p></aside>
  </section>;
}

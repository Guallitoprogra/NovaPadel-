"use client";

import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import {
  DEMO_PLAYER_CAPACITY,
  DEMO_SPORTS,
  demoAmount,
  demoDateLabel,
  demoMoney,
  demoTimeLabel,
  getDemoSnapshot,
  getServerDemoSnapshot,
  simulateDemoJoin,
  subscribeToDemo,
  validateDemoSlot,
} from "@/lib/booking-demo";

export function OpenMatchesDemo() {
  const snapshot = useSyncExternalStore(subscribeToDemo, getDemoSnapshot, getServerDemoSnapshot);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

  function join(matchId: string) {
    const result = simulateDemoJoin(matchId);
    if (!result.ok) {
      setFeedback({ error: true, text: result.error });
      return;
    }
    setFeedback({
      error: false,
      text: `Simulación completada: tu cupo de ${demoMoney(result.value.amountCents)} está añadido al partido de ejemplo. No se realizó ningún cobro ni reserva real.`,
    });
  }

  return (
    <section className="booking-shell" aria-labelledby="matches-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">La comunidad juega contigo</p>
          <h1 id="matches-title">Encuentra tu partido.</h1>
          <p className="muted">Cada jugador paga su propio cupo.</p>
        </div>
        <Link className="button button-primary" href="/reservas?modalidad=abierto">Crear partido abierto</Link>
      </div>
      <p className="notice">
        <span className="demo-badge">Simulación · Sin cobro real</span>{" "}
        Estos partidos y sus participantes son ejemplos. No representan disponibilidad real del club.
        La demostración se guarda solo en memoria y se borra al recargar.
      </p>

      {feedback && <p className="notice" role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}

      <div className="match-grid">
        {snapshot.matches.map((match) => {
          const full = match.players >= DEMO_PLAYER_CAPACITY;
          const unavailable = validateDemoSlot(match);
          const disabled = full || match.joined || Boolean(unavailable);
          const buttonLabel = match.joined ? "Ya participas en la simulación" : full ? "Partido completo" : unavailable ? "Horario no disponible" : "Simular pago y unirme";
          return (
            <article className="match-card" key={match.id}>
              <p className="eyebrow">{full ? "Completo" : "Partido abierto · En formación"}</p>
              <h2>{DEMO_SPORTS[match.sport].label} {match.court}</h2>
              <p>{demoDateLabel(match.date)}</p>
              <p><strong>{demoTimeLabel(match.hour)} – {demoTimeLabel(match.hour + 1)}</strong></p>
              <div className="player-slots" aria-label={`${match.players} de ${DEMO_PLAYER_CAPACITY} jugadores de ejemplo`}>
                {Array.from({ length: DEMO_PLAYER_CAPACITY }, (_, index) => (
                  <span key={index} aria-hidden="true" data-filled={index < match.players}>
                    {index < match.players ? "✓" : "+"}
                  </span>
                ))}
              </div>
              <p>{match.players} de {DEMO_PLAYER_CAPACITY} jugadores · {Math.max(0, DEMO_PLAYER_CAPACITY - match.players)} cupos disponibles</p>
              <p><strong>{demoMoney(demoAmount(match.sport, "open"))}</strong> por tu cupo de ejemplo</p>
              <button className="button button-primary" type="button" disabled={disabled} onClick={() => join(match.id)}>
                {buttonLabel}
              </button>
              {match.organizer && <p className="muted">Organizas este partido en la simulación.</p>}
              {unavailable && <p className="muted">{unavailable}</p>}
            </article>
          );
        })}
      </div>

      <div className="notice">
        <p>
          Si faltan jugadores, la propuesta es avisar al organizador una hora antes para que decida
          si mantiene la reserva. Ningún importe faltante se cobrará automáticamente.
        </p>
        <p>Cancelaciones y reembolsos pendientes de definir. Esta simulación no envía notificaciones.</p>
      </div>
    </section>
  );
}

export default OpenMatchesDemo;

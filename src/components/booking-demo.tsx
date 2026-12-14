"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore, type FormEvent } from "react";
import { CourtSelectionVisual } from "./court-selection-visual";
import {
  addDemoDays,
  DEMO_HOURS,
  DEMO_SPORTS,
  demoAmount,
  demoAvailability,
  demoDateLabel,
  demoMoney,
  demoTimeLabel,
  getDemoSnapshot,
  getServerDemoSnapshot,
  simulateDemoReservation,
  subscribeToDemo,
  todayInGuatemala,
  type DemoBookingMode,
  type DemoCourt,
  type DemoSport,
} from "@/lib/booking-demo";

interface BookingDemoProps {
  initialMode?: DemoBookingMode;
}

export function BookingDemo({ initialMode = "private" }: BookingDemoProps) {
  const snapshot = useSyncExternalStore(subscribeToDemo, getDemoSnapshot, getServerDemoSnapshot);
  const [sport, setSport] = useState<DemoSport>("padel");
  const [court, setCourt] = useState<DemoCourt>(1);
  const [date, setDate] = useState("");
  const [minimumDate, setMinimumDate] = useState("");
  const [hour, setHour] = useState(18);
  const [mode, setMode] = useState<DemoBookingMode>(initialMode);
  const [feedback, setFeedback] = useState<{ error: boolean; text: string } | null>(null);

  useEffect(() => {
    const today = todayInGuatemala();
    setMinimumDate(today);
    setDate(addDemoDays(today, 1));
  }, []);

  const slot = { sport, court, date, hour };
  const availability = demoAvailability(snapshot, slot);
  const amount = demoAmount(sport, mode);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const result = simulateDemoReservation({ ...slot, mode });
    if (!result.ok) {
      setFeedback({ error: true, text: result.error });
      return;
    }
    setFeedback({
      error: false,
      text: mode === "open"
        ? `Simulación completada: pagaste ${demoMoney(result.value.amountCents)} por tu cupo y el partido aparece con 1 de 4 jugadores. Tu acompañante debe pagar su propio cupo. No hubo cobro ni reserva reales.`
        : `Simulación completada: reserva privada por ${demoMoney(result.value.amountCents)}. Ese horario queda ocupado solamente en esta demostración. No hubo cobro ni reserva reales.`,
    });
  }

  function clearFeedback() {
    setFeedback(null);
  }

  return (
    <section className="booking-shell" aria-labelledby="booking-title">
      <div className="section-heading">
        <div>
          <p className="eyebrow">Tu tiempo en la cancha</p>
          <h1 id="booking-title">Reserva tu próximo partido.</h1>
          <p className="muted">Elige tu horario y decide cómo quieres jugar.</p>
        </div>
        <span className="demo-badge">Simulación · Sin cobro real</span>
      </div>

      <p className="notice">
        La disponibilidad, las dos canchas por deporte y los partidos son ejemplos.
        Esta demostración no consulta el calendario del club ni bloquea instalaciones reales.
      </p>

      <form className="booking-grid" onSubmit={handleSubmit}>
        <div className="booking-controls">
          <div className="filter-row">
            <fieldset className="field">
              <legend>Deporte</legend>
              <div className="segmented">
                {(Object.keys(DEMO_SPORTS) as DemoSport[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    aria-pressed={sport === option}
                    onClick={() => { setSport(option); clearFeedback(); }}
                  >
                    {DEMO_SPORTS[option].label}
                  </button>
                ))}
              </div>
            </fieldset>
            <label className="field">
              Fecha de la reserva
              <input
                className="input"
                type="date"
                value={date}
                min={minimumDate || undefined}
                required
                onChange={(event) => { setDate(event.target.value); clearFeedback(); }}
              />
            </label>
          </div>

          <fieldset className="field">
            <legend>Cancha de ejemplo</legend>
            <div className="segmented">
              {([1, 2] as DemoCourt[]).map((option) => (
                <button
                  key={option}
                  type="button"
                  aria-pressed={court === option}
                  onClick={() => { setCourt(option); clearFeedback(); }}
                >
                  {DEMO_SPORTS[sport].label} {option}
                </button>
              ))}
            </div>
          </fieldset>

          <CourtSelectionVisual sport={sport} court={court} />

          <fieldset className="field">
            <legend>Horarios disponibles</legend>
            <p className="muted">Bloques de ejemplo de 60 minutos · Hora de Guatemala.</p>
            <div className="time-grid">
              {DEMO_HOURS.map((option) => {
                const status = demoAvailability(snapshot, { ...slot, hour: option });
                return (
                  <button
                    className="time-slot"
                    key={option}
                    type="button"
                    disabled={!status.available}
                    aria-pressed={hour === option && status.available}
                    aria-label={`${demoTimeLabel(option)}, ${status.label}`}
                    onClick={() => { setHour(option); clearFeedback(); }}
                  >
                    <strong>{demoTimeLabel(option)}</strong>
                    <span>{status.label}</span>
                  </button>
                );
              })}
            </div>
            <Link className="text-link" href="/partidos">Ver cupos de partidos abiertos</Link>
          </fieldset>

          <fieldset className="field">
            <legend>¿Cómo quieres jugar?</legend>
            <div className="booking-types">
              <button
                type="button"
                aria-pressed={mode === "private"}
                onClick={() => { setMode("private"); clearFeedback(); }}
              >
                <strong>Cancha privada</strong>
                <span>El organizador paga la cancha completa para su grupo.</span>
              </button>
              <button
                type="button"
                aria-pressed={mode === "open"}
                onClick={() => { setMode("open"); clearFeedback(); }}
              >
                <strong>Partido abierto</strong>
                <span>Cada jugador paga su cupo y otros clientes pueden unirse.</span>
              </button>
            </div>
            {mode === "open" && (
              <p className="muted">
                Ejemplo de dobles: 4 jugadores. Creas el partido con tu cupo;
                tu acompañante se une y paga el suyo por separado.
              </p>
            )}
          </fieldset>
        </div>

        <aside className="booking-summary" aria-label="Resumen de la simulación">
          <p className="eyebrow">Tu reserva de ejemplo</p>
          <h2>{DEMO_SPORTS[sport].label} {court}</h2>
          <p>{demoDateLabel(date)}</p>
          <p><strong>{demoTimeLabel(hour)} – {demoTimeLabel(hour + 1)}</strong></p>
          <p>{mode === "open" ? "Partido abierto · 4 cupos" : "Cancha privada"}</p>
          <dl>
            <div><dt>Cancha completa</dt><dd>{demoMoney(DEMO_SPORTS[sport].fullCourtCents)}</dd></div>
            {mode === "open" && (
              <div><dt>Por jugador</dt><dd>{demoMoney(demoAmount(sport, "open"))}</dd></div>
            )}
            <div><dt>Tu pago de ejemplo</dt><dd><strong>{demoMoney(amount)}</strong></dd></div>
          </dl>
          <p className="muted">Tarifas de referencia; duración y precios finales pendientes de confirmar.</p>
          <button className="button button-primary" type="submit" disabled={!availability.available}>
            Simular pago y confirmar
          </button>
          {!availability.available && date && <p className="muted">{availability.error}</p>}
          <p className="muted">Sin formulario de tarjeta, envío de dinero ni reserva reales.</p>
        </aside>
      </form>

      {feedback && <p className="notice" role={feedback.error ? "alert" : "status"}>{feedback.text}</p>}

      <div className="notice">
        <p>
          Partidos abiertos: la propuesta es avisar al organizador una hora antes si faltan
          jugadores para que decida si mantiene la reserva. No habrá cargos adicionales automáticos.
        </p>
        <p>La política de cancelación y reembolso está pendiente. Esta demostración no envía avisos.</p>
      </div>
      {snapshot.reservations.length > 0 && (
        <section aria-labelledby="demo-reservations-title">
          <h2 id="demo-reservations-title">Tus reservas en esta simulación</h2>
          <p className="muted">Se conservan solo en memoria y se borran al recargar la página.</p>
          <ul>
            {snapshot.reservations.map((reservation) => (
              <li key={reservation.id}>
                {DEMO_SPORTS[reservation.sport].label} {reservation.court} · {demoDateLabel(reservation.date)} · {demoTimeLabel(reservation.hour)} · {reservation.mode === "open" ? "Tu cupo" : "Cancha completa"} · {demoMoney(reservation.amountCents)} · Simulación
              </li>
            ))}
          </ul>
        </section>
      )}
    </section>
  );
}

export default BookingDemo;

"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { CalendarDays, Clock3, Plus, UserRound, X } from "lucide-react";
import {
  cancelAdminReservationAction,
  createAdminReservationAction,
} from "@/app/admin/actions";
import type { Court, CourtReservation, ReservationActionState } from "@/lib/reservations";
import "./admin-reservations.css";

type Props = {
  courts: Court[];
  reservations: CourtReservation[];
  date: string;
};

type StatusFilter = "confirmed" | "cancelled" | "all";

const initialActionState: ReservationActionState = { status: "idle", message: "" };
const hours = Array.from({ length: 13 }, (_, index) => index + 10);

function timeLabel(value: string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).format(new Date(value));
}

function dateLabel(value: string) {
  return new Intl.DateTimeFormat("es-GT", {
    timeZone: "America/Guatemala",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${value}T12:00:00-06:00`));
}

function ActionMessage({ state }: { state: ReservationActionState }) {
  if (state.status === "idle" || !state.message) return null;
  return <p className={`admin-action-message admin-action-message-${state.status}`} role={state.status === "error" ? "alert" : "status"}>{state.message}</p>;
}

export function AdminReservations({ courts, reservations, date }: Props) {
  const activeCourts = courts.filter((court) => court.is_active);
  const [courtFilter, setCourtFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("confirmed");
  const [selectedCourt, setSelectedCourt] = useState(activeCourts[0]?.id ?? "");
  const [reservationDate, setReservationDate] = useState(date);
  const [reservationHour, setReservationHour] = useState("18");
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [cancelling, setCancelling] = useState<CourtReservation | null>(null);
  const [createState, createAction, creating] = useActionState(createAdminReservationAction, initialActionState);
  const [cancelState, cancelAction, cancellingPending] = useActionState(cancelAdminReservationAction, initialActionState);
  const createFormRef = useRef<HTMLFormElement>(null);
  const guestInputRef = useRef<HTMLInputElement>(null);
  const cancellationRef = useRef<HTMLElement>(null);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => setReservationDate(date), [date]);
  useEffect(() => {
    if (createState.status === "success") {
      setGuestName("");
      setGuestContact("");
    }
  }, [createState]);
  useEffect(() => {
    if (cancelState.status === "success") setCancelling(null);
  }, [cancelState]);
  useEffect(() => {
    if (!cancelling) return;
    cancellationRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "center" });
    reasonRef.current?.focus({ preventScroll: true });
  }, [cancelling]);

  const displayedCourts = courts.filter((court) => courtFilter === "all" || court.id === courtFilter);
  const confirmedCount = reservations.filter((item) => item.status === "confirmed").length;
  const cancelledCount = reservations.filter((item) => item.status === "cancelled").length;
  const cancellingCourt = courts.find((court) => court.id === cancelling?.court_id);

  function prepareReservation(courtId: string) {
    setSelectedCourt(courtId);
    setReservationDate(date);
    createFormRef.current?.scrollIntoView({ behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth", block: "start" });
    guestInputRef.current?.focus({ preventScroll: true });
  }

  return <section className="admin-reservations" aria-labelledby="admin-agenda-title">
    <div className="admin-agenda-intro">
      <div><p className="eyebrow">LAS CUATRO CANCHAS, EN UN LUGAR</p><h2 id="admin-agenda-title">Agenda de Nova.</h2><p className="muted">Crea reservas manuales, consulta la agenda y gestiona las cancelaciones.</p></div>
      <div className="admin-day-summary" aria-label="Resumen de la fecha seleccionada"><span><strong>{confirmedCount}</strong> activas</span><span><strong>{cancelledCount}</strong> canceladas</span></div>
    </div>

    <div className="admin-agenda-toolbar">
      <form method="get" action="/admin" className="admin-date-filter"><label className="field"><span><CalendarDays size={17} aria-hidden="true"/>Fecha de la agenda</span><input className="input" type="date" name="fecha" defaultValue={date} required key={date}/></label><button className="button button-dark" type="submit">Ver agenda</button></form>
      <div className="admin-local-filters"><label className="field">Cancha<select className="input" value={courtFilter} onChange={(event) => setCourtFilter(event.target.value)}><option value="all">Las cuatro canchas</option>{courts.map((court) => <option key={court.id} value={court.id}>{court.name}</option>)}</select></label><label className="field">Reservas<select className="input" value={statusFilter} onChange={(event) => setStatusFilter(event.target.value as StatusFilter)}><option value="confirmed">Activas</option><option value="all">Activas y canceladas</option><option value="cancelled">Canceladas</option></select></label></div>
    </div>

    <ActionMessage state={cancelState}/>
    {cancelling && <section className="admin-cancel-panel" ref={cancellationRef} aria-labelledby="admin-cancel-title">
      <div><p className="eyebrow">CANCELAR RESERVA</p><h3 id="admin-cancel-title">{cancellingCourt?.name} · {timeLabel(cancelling.starts_at)} – {timeLabel(cancelling.ends_at)}</h3><p>{cancelling.guest_name}</p><p className="muted">El horario se liberará y la reserva permanecerá en el historial. Esta acción no procesa cobros ni reembolsos.</p></div>
      <form action={cancelAction} key={cancelling.id} className="admin-cancel-form"><input type="hidden" name="reservation_id" value={cancelling.id}/><label className="field">Motivo de la cancelación<textarea className="input" name="cancellation_reason" minLength={3} maxLength={240} rows={3} required ref={reasonRef} disabled={cancellingPending} placeholder="Indica por qué se cancela esta reserva"/></label><div className="admin-form-actions"><button className="button admin-button-cancel" type="submit" disabled={cancellingPending}>{cancellingPending ? "Cancelando…" : "Confirmar cancelación"}</button><button className="button button-secondary" type="button" onClick={() => setCancelling(null)} disabled={cancellingPending}>Volver</button></div></form>
    </section>}

    <div className="admin-agenda-date"><h3>{dateLabel(date)}</h3><span>Hora de Guatemala · Bloques de 60 minutos</span></div>
    <div className="admin-courts-grid" data-single={displayedCourts.length === 1}>
      {displayedCourts.map((court) => {
        const courtReservations = reservations.filter((item) => item.court_id === court.id && (statusFilter === "all" || item.status === statusFilter)).sort((first, second) => first.starts_at.localeCompare(second.starts_at));
        return <section className="admin-court-column" key={court.id} aria-labelledby={`admin-court-${court.id}`}>
          <header className="admin-court-heading"><span className="admin-sport-label">{court.sport === "padel" ? "PÁDEL" : "PICKLEBALL"}</span><h3 id={`admin-court-${court.id}`}>{court.name}</h3><span>{court.is_active ? `${courtReservations.length} ${courtReservations.length === 1 ? "reserva" : "reservas"}` : "Fuera de servicio"}</span></header>
          <div className="admin-court-bookings">{courtReservations.length === 0 ? <p className="admin-no-reservations">{statusFilter === "cancelled" ? "No hay reservas canceladas para esta fecha." : "No hay reservas para esta fecha."}</p> : courtReservations.map((reservation) => <article className="admin-reservation" data-status={reservation.status} key={reservation.id}>
            <div className="admin-reservation-time"><Clock3 size={15} aria-hidden="true"/><strong>{timeLabel(reservation.starts_at)} – {timeLabel(reservation.ends_at)}</strong></div><span className="admin-reservation-status">{reservation.status === "confirmed" ? "Confirmada" : "Cancelada"}</span><h4>{reservation.guest_name}</h4><p className="muted">{reservation.booking_source === "client_test" ? `Cliente · ${reservation.booking_mode === "open" ? "Partido abierto" : "Cancha privada"} · Pago simulado` : "Reserva manual · Sin cobro"}</p>{reservation.guest_contact && <p className="admin-guest-contact">{reservation.guest_contact}</p>}
            {reservation.status === "cancelled" ? <div className="admin-cancellation-detail"><span>Motivo</span><p>{reservation.cancellation_reason ?? "Sin motivo registrado."}</p>{reservation.cancelled_at && <time dateTime={reservation.cancelled_at}>Cancelada el {new Intl.DateTimeFormat("es-GT", { dateStyle: "short", timeZone: "America/Guatemala" }).format(new Date(reservation.cancelled_at))}</time>}</div> : <button type="button" className="admin-reservation-cancel" onClick={() => setCancelling(reservation)} disabled={cancellingPending}><X size={14} aria-hidden="true"/>Cancelar reserva</button>}
          </article>)}</div>
          {court.is_active && <button className="admin-add-to-court" type="button" onClick={() => prepareReservation(court.id)}><Plus size={16} aria-hidden="true"/>Añadir reserva</button>}
        </section>;
      })}
    </div>

    <section className="admin-create-section" aria-labelledby="admin-create-title">
      <div className="admin-create-intro"><p className="eyebrow">GESTIÓN MANUAL</p><h2 id="admin-create-title">Un nuevo encuentro.</h2><p className="muted">Añade una reserva recibida por teléfono o en las instalaciones. Se guardará en la agenda y ocupará la cancha seleccionada.</p><div className="admin-manual-note"><UserRound size={20} aria-hidden="true"/><p>Crear una reserva manual no crea una cuenta de cliente ni realiza un cobro.</p></div></div>
      <form action={createAction} className="admin-create-form" ref={createFormRef}>
        <fieldset disabled={creating || activeCourts.length === 0}>
          <div className="admin-form-row"><label className="field">Cancha<select className="input" name="court_id" value={selectedCourt} onChange={(event) => setSelectedCourt(event.target.value)} required>{activeCourts.length === 0 && <option value="">No hay canchas disponibles</option>}{activeCourts.map((court) => <option key={court.id} value={court.id}>{court.name}</option>)}</select></label><label className="field">Fecha<input className="input" type="date" name="date" value={reservationDate} onChange={(event) => setReservationDate(event.target.value)} required/></label></div>
          <div className="admin-form-row"><label className="field">Hora de inicio<select className="input" name="hour" value={reservationHour} onChange={(event) => setReservationHour(event.target.value)} required>{hours.map((hour) => <option key={hour} value={hour}>{String(hour).padStart(2, "0")}:00</option>)}</select></label><div className="admin-duration"><span>Duración</span><strong>60 minutos</strong></div></div>
          <label className="field">Nombre de la persona<input className="input" name="guest_name" type="text" value={guestName} onChange={(event) => setGuestName(event.target.value)} minLength={2} maxLength={80} autoComplete="off" required ref={guestInputRef} placeholder="Nombre de quien reserva"/></label>
          <label className="field">Contacto <span className="admin-optional">(opcional)</span><input className="input" name="guest_contact" type="text" value={guestContact} onChange={(event) => setGuestContact(event.target.value)} maxLength={120} autoComplete="off" placeholder="Teléfono o correo"/></label>
          <button className="button button-primary" type="submit" disabled={creating || activeCourts.length === 0}>{creating ? "Guardando reserva…" : "Guardar reserva"}</button>
        </fieldset>
        <ActionMessage state={createState}/>
      </form>
    </section>
  </section>;
}

export default AdminReservations;

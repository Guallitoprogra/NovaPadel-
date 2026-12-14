import { buildAdminAnalytics, formatAdminHours } from "@/lib/admin-analytics";
import { reservationDateLabel, type Court, type CourtReservation } from "@/lib/reservations";
import "./admin-analytics.css";

interface Props {
  courts: Court[];
  reservations: CourtReservation[];
  date: string;
}

export function AdminAnalytics({ courts, reservations, date }: Props) {
  const analytics = buildAdminAnalytics(courts, reservations, date);
  const hasReservations = analytics.confirmedCount + analytics.cancelledCount > 0;
  return <section className="admin-analytics" aria-labelledby="admin-analytics-title">
    <header className="admin-analytics-heading">
      <div><p className="eyebrow">EL PULSO DE NOVA</p><h2 id="admin-analytics-title">La jornada, de un vistazo.</h2></div>
      <p>{reservationDateLabel(date)}</p>
    </header>

    <dl className="admin-analytics-metrics">
      <div><dt>Reservas activas</dt><dd>{analytics.confirmedCount}</dd></div>
      <div><dt>Horas reservadas</dt><dd>{formatAdminHours(analytics.occupiedMinutes)}</dd></div>
      <div><dt>Reservas canceladas</dt><dd>{analytics.cancelledCount}</dd></div>
    </dl>

    <figure className="admin-occupancy-chart" aria-labelledby="admin-occupancy-title">
      <figcaption><h3 id="admin-occupancy-title">Ocupación por cancha</h3><div className="admin-occupancy-legend"><span><i className="admin-occupancy-reserved" aria-hidden="true"/>Reservada</span><span><i className="admin-occupancy-available" aria-hidden="true"/>Disponible</span></div></figcaption>
      <ul className="admin-occupancy-rows">
        {analytics.courts.map((court) => {
          const percentage = court.occupancyPercent;
          const percentLabel = percentage === null ? null : `${new Intl.NumberFormat("es-GT", { maximumFractionDigits: 1 }).format(percentage)} %`;
          const description = percentage === null
            ? `${court.name}: fuera de servicio actualmente; ${formatAdminHours(court.occupiedMinutes)} registradas, sin porcentaje de ocupación.`
            : `${court.name}: ${formatAdminHours(court.occupiedMinutes)} reservadas de ${formatAdminHours(court.capacityMinutes)} disponibles en la jornada; ${percentLabel} de ocupación.`;
          return <li key={court.courtId} className="admin-occupancy-row" data-inactive={!court.isActive}>
            <div className="admin-occupancy-row-heading"><strong>{court.name}</strong><span>{formatAdminHours(court.occupiedMinutes)}{percentage === null ? " · Fuera de servicio" : ` de ${formatAdminHours(court.capacityMinutes)} · ${percentLabel}`}</span></div>
            <div className="admin-occupancy-track" role="img" aria-label={description}>
              <span className="admin-occupancy-fill" style={{ width: `${percentage ?? 0}%` }} aria-hidden="true"/>
            </div>
          </li>;
        })}
      </ul>
      {!hasReservations && <p className="admin-analytics-empty">No hay reservas guardadas para esta fecha. Los indicadores se actualizarán cuando se registre una reserva en la agenda.</p>}
      <p className="admin-analytics-scope">Capacidad de referencia: 10:00–23:00, 13 horas por cancha activa. Las cancelaciones no ocupan horario. Se usa el estado actual de las canchas; una cancha fuera de servicio no tiene porcentaje de ocupación.</p>
    </figure>
    <p className="admin-analytics-source">Se calcula con las reservas guardadas por clientes y administración en la agenda compartida. Las horas corresponden a reservas confirmadas.</p>
  </section>;
}

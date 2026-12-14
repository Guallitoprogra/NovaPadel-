-- Persistent customer reservations in the shared agenda. Amounts are test
-- references only: no card, charge, gateway or real payment is represented.
alter table public.reservations
  add column booking_mode text not null default 'private'
    check (booking_mode in ('private', 'open')),
  add column booking_source text not null default 'admin'
    check (booking_source in ('admin', 'client_test')),
  add column payment_status text not null default 'not_processed'
    check (payment_status in ('not_processed', 'simulated')),
  add column test_total_cents integer,
  add column test_seat_cents integer,
  add constraint reservations_test_payment_reference check (
    (booking_source = 'admin' and booking_mode = 'private'
      and payment_status = 'not_processed'
      and test_total_cents is null and test_seat_cents is null)
    or (booking_source = 'client_test' and payment_status = 'simulated'
      and customer_id is not null
      and test_total_cents is not null and test_seat_cents is not null
      and test_total_cents > 0 and test_seat_cents > 0
      and test_seat_cents * 4 = test_total_cents)
  );

create table public.reservation_participants (
  reservation_id uuid not null references public.reservations(id),
  user_id uuid not null references auth.users(id),
  seat_number smallint not null check (seat_number between 1 and 4),
  amount_cents integer not null check (amount_cents > 0),
  payment_status text not null default 'simulated' check (payment_status = 'simulated'),
  created_at timestamptz not null default now(),
  primary key (reservation_id, user_id),
  unique (reservation_id, seat_number)
);

-- The placeholder result is filled in the same transaction as the mutation.
-- A unique request row and FOR UPDATE serialize retries without another charge
-- simulation or seat. Failed mutations roll the entire request row back.
create table public.client_booking_requests (
  user_id uuid not null references auth.users(id),
  request_id uuid not null,
  operation text not null check (operation in ('create', 'join')),
  payload jsonb not null,
  reservation_id uuid references public.reservations(id),
  created_at timestamptz not null default now(),
  primary key (user_id, request_id)
);

alter table public.reservation_participants enable row level security;
alter table public.client_booking_requests enable row level security;
revoke all on public.reservation_participants from public, anon, authenticated;
revoke all on public.client_booking_requests from public, anon, authenticated;
-- No direct table policies or grants. Safe projections and writes use RPCs.

create function public.is_verified_booking_user()
returns boolean
language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from auth.users u
    where u.id = (select auth.uid()) and u.email_confirmed_at is not null
  );
$$;
revoke all on function public.is_verified_booking_user() from public, anon, authenticated;
grant execute on function public.is_verified_booking_user() to authenticated;

create function public.list_client_booking_slots(p_date date)
returns table (
  court_id uuid, starts_at timestamptz, ends_at timestamptz,
  booking_mode text, reservation_id uuid, player_count integer
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  today date := (now() at time zone 'America/Guatemala')::date;
  day_start timestamptz;
begin
  if not public.is_verified_booking_user() then
    raise exception 'Verified account required' using errcode = '42501';
  end if;
  if p_date is null or not isfinite(p_date) or p_date < today or p_date > today + 60 then
    raise exception 'Invalid booking date' using errcode = '22023';
  end if;
  day_start := p_date::timestamp at time zone 'America/Guatemala';
  return query
    select r.court_id, r.starts_at, r.ends_at, r.booking_mode,
      case when r.booking_mode = 'open' then r.id else null::uuid end,
      case when r.booking_mode = 'open' then
        (select count(*)::integer from public.reservation_participants p where p.reservation_id = r.id)
        else 0 end
    from public.reservations r
    where r.status = 'confirmed' and r.starts_at >= day_start
      and r.starts_at < day_start + interval '1 day'
    order by r.starts_at, r.court_id;
end;
$$;

create function public.list_open_matches(p_date date default null)
returns table (
  reservation_id uuid, court_id uuid, starts_at timestamptz, ends_at timestamptz,
  player_count integer, joined boolean, is_organizer boolean,
  total_cents integer, seat_cents integer
)
language plpgsql stable security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  today date := (now() at time zone 'America/Guatemala')::date;
begin
  if not public.is_verified_booking_user() then
    raise exception 'Verified account required' using errcode = '42501';
  end if;
  if p_date is not null and (not isfinite(p_date) or p_date < today or p_date > today + 60) then
    raise exception 'Invalid match date' using errcode = '22023';
  end if;
  return query
    select r.id, r.court_id, r.starts_at, r.ends_at,
      (select count(*)::integer from public.reservation_participants p where p.reservation_id = r.id),
      exists (select 1 from public.reservation_participants p where p.reservation_id = r.id and p.user_id = actor),
      r.customer_id = actor, r.test_total_cents, r.test_seat_cents
    from public.reservations r
    where r.status = 'confirmed' and r.booking_source = 'client_test'
      and r.booking_mode = 'open' and r.starts_at > now()
      and exists (select 1 from public.courts c where c.id = r.court_id and c.is_active)
      and (r.starts_at at time zone 'America/Guatemala')::date <= today + 60
      and (p_date is null or (r.starts_at at time zone 'America/Guatemala')::date = p_date)
    order by r.starts_at, r.court_id;
end;
$$;

create function public.list_my_test_bookings()
returns table (
  reservation_id uuid, court_id uuid, starts_at timestamptz, ends_at timestamptz,
  status text, booking_mode text, amount_cents integer, organizer boolean
)
language plpgsql stable security definer set search_path = ''
as $$
declare actor uuid := auth.uid();
begin
  if not public.is_verified_booking_user() then
    raise exception 'Verified account required' using errcode = '42501';
  end if;
  return query
    select r.id, r.court_id, r.starts_at, r.ends_at, r.status,
      r.booking_mode, p.amount_cents, r.customer_id = actor
    from public.reservations r
    join public.reservation_participants p on p.reservation_id = r.id
    where p.user_id = actor and r.booking_source = 'client_test'
    order by r.starts_at desc, r.id;
end;
$$;

create function public.create_client_test_reservation(
  p_court_id uuid, p_date date, p_start_hour integer, p_mode text, p_request_id uuid
)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  today date := (now() at time zone 'America/Guatemala')::date;
  request_payload jsonb;
  previous_request public.client_booking_requests%rowtype;
  selected_court public.courts%rowtype;
  result_id uuid;
  start_time timestamptz;
  display_name text;
  total integer;
begin
  if not public.is_verified_booking_user() then
    raise exception 'Verified account required' using errcode = '42501';
  end if;
  if p_request_id is null or p_court_id is null or p_date is null or not isfinite(p_date)
      or p_start_hour is null or p_start_hour < 10 or p_start_hour > 22
      or p_mode is null or p_mode not in ('private', 'open') then
    raise exception 'Invalid reservation fields' using errcode = '22023';
  end if;
  request_payload := jsonb_build_object('court_id', p_court_id, 'date', p_date,
    'hour', p_start_hour, 'mode', p_mode);
  insert into public.client_booking_requests (user_id, request_id, operation, payload)
    values (actor, p_request_id, 'create', request_payload) on conflict do nothing;
  select q.* into previous_request from public.client_booking_requests q
    where q.user_id = actor and q.request_id = p_request_id for update;
  if previous_request.operation <> 'create' or previous_request.payload <> request_payload then
    raise exception 'Request ID already used with different fields' using errcode = '22023';
  end if;
  if previous_request.reservation_id is not null then
    -- A retry preserves its original identity, but must not report a cancelled
    -- reservation as confirmed. The row lock serializes this check with admin
    -- cancellation for the rest of this transaction.
    perform 1 from public.reservations r
      where r.id = previous_request.reservation_id and r.status = 'confirmed' for share;
    if not found then raise exception 'Reservation unavailable' using errcode = 'P0002'; end if;
    return previous_request.reservation_id;
  end if;
  if p_date < today or p_date > today + 60 then
    raise exception 'Booking date outside allowed window' using errcode = '22023';
  end if;
  select c.* into selected_court from public.courts c where c.id = p_court_id and c.is_active;
  if not found then raise exception 'Court unavailable' using errcode = '22023'; end if;
  start_time := (p_date + make_interval(hours => p_start_hour)) at time zone 'America/Guatemala';
  if start_time <= now() then
    raise exception 'Reservation start must be in the future' using errcode = '22023';
  end if;
  select case when char_length(btrim(p.full_name)) >= 2 then btrim(p.full_name)
    else 'Cliente Nova' end into display_name
    from public.profiles p where p.id = actor;
  display_name := coalesce(display_name, 'Cliente Nova');
  total := case when selected_court.sport = 'padel' then 30000 else 12500 end;
  insert into public.reservations (
    court_id, customer_id, guest_name, starts_at, ends_at, created_by,
    booking_mode, booking_source, payment_status, test_total_cents, test_seat_cents
  ) values (
    p_court_id, actor, display_name, start_time, start_time + interval '1 hour', actor,
    p_mode, 'client_test', 'simulated', total, total / 4
  ) returning id into result_id;
  insert into public.reservation_participants (reservation_id, user_id, seat_number, amount_cents)
    values (result_id, actor, 1, case when p_mode = 'private' then total else total / 4 end);
  update public.client_booking_requests q set reservation_id = result_id
    where q.user_id = actor and q.request_id = p_request_id;
  return result_id;
end;
$$;

create function public.join_open_test_match(p_reservation_id uuid, p_request_id uuid)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  actor uuid := auth.uid();
  request_payload jsonb;
  previous_request public.client_booking_requests%rowtype;
  selected_match public.reservations%rowtype;
  next_seat integer;
begin
  if not public.is_verified_booking_user() then
    raise exception 'Verified account required' using errcode = '42501';
  end if;
  if p_reservation_id is null or p_request_id is null then
    raise exception 'Invalid match fields' using errcode = '22023';
  end if;
  request_payload := jsonb_build_object('reservation_id', p_reservation_id);
  insert into public.client_booking_requests (user_id, request_id, operation, payload)
    values (actor, p_request_id, 'join', request_payload) on conflict do nothing;
  select q.* into previous_request from public.client_booking_requests q
    where q.user_id = actor and q.request_id = p_request_id for update;
  if previous_request.operation <> 'join' or previous_request.payload <> request_payload then
    raise exception 'Request ID already used with different fields' using errcode = '22023';
  end if;
  if previous_request.reservation_id is not null then
    perform 1 from public.reservations r
      where r.id = previous_request.reservation_id and r.status = 'confirmed' for share;
    if not found then raise exception 'Open match unavailable' using errcode = 'P0002'; end if;
    return previous_request.reservation_id;
  end if;

  -- Creation already occupies the court. Locking this shared reservation row
  -- serializes competing joiners and cancellation before examining free seats.
  select r.* into selected_match from public.reservations r
    where r.id = p_reservation_id and r.booking_source = 'client_test'
      and r.booking_mode = 'open' and r.status = 'confirmed' and r.starts_at > now()
    for update;
  if not found then raise exception 'Open match unavailable' using errcode = 'P0002'; end if;
  if not exists (select 1 from public.courts c where c.id = selected_match.court_id and c.is_active) then
    raise exception 'Court unavailable' using errcode = '22023';
  end if;
  if not exists (select 1 from public.reservation_participants p
      where p.reservation_id = p_reservation_id and p.user_id = actor) then
    select min(s.seat)::integer into next_seat from generate_series(1, 4) as s(seat)
      where not exists (select 1 from public.reservation_participants p
        where p.reservation_id = p_reservation_id and p.seat_number = s.seat);
    if next_seat is null then raise exception 'Open match full' using errcode = '22023'; end if;
    insert into public.reservation_participants (reservation_id, user_id, seat_number, amount_cents)
      values (p_reservation_id, actor, next_seat, selected_match.test_seat_cents);
  end if;
  update public.client_booking_requests q set reservation_id = p_reservation_id
    where q.user_id = actor and q.request_id = p_request_id;
  return p_reservation_id;
end;
$$;

revoke all on function public.list_client_booking_slots(date) from public, anon, authenticated;
revoke all on function public.list_open_matches(date) from public, anon, authenticated;
revoke all on function public.list_my_test_bookings() from public, anon, authenticated;
revoke all on function public.create_client_test_reservation(uuid, date, integer, text, uuid) from public, anon, authenticated;
revoke all on function public.join_open_test_match(uuid, uuid) from public, anon, authenticated;
grant execute on function public.list_client_booking_slots(date) to authenticated;
grant execute on function public.list_open_matches(date) to authenticated;
grant execute on function public.list_my_test_bookings() to authenticated;
grant execute on function public.create_client_test_reservation(uuid, date, integer, text, uuid) to authenticated;
grant execute on function public.join_open_test_match(uuid, uuid) to authenticated;

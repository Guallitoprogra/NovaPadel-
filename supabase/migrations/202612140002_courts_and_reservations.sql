-- One shared court agenda. These rows are operational reservations, not the
-- in-memory examples used by the customer/payment prototype.
create schema if not exists extensions;
create extension if not exists btree_gist with schema extensions;
set search_path = public, extensions;

create table public.courts (
  id uuid primary key,
  name text not null unique,
  sport text not null check (sport in ('padel', 'pickleball')),
  court_number smallint not null check (court_number in (1, 2)),
  is_active boolean not null default true,
  unique (sport, court_number)
);

insert into public.courts (id, name, sport, court_number) values
  ('00000000-0000-4000-8000-000000000001', 'Pádel 1', 'padel', 1),
  ('00000000-0000-4000-8000-000000000002', 'Pádel 2', 'padel', 2),
  ('00000000-0000-4000-8000-000000000003', 'Pickleball 1', 'pickleball', 1),
  ('00000000-0000-4000-8000-000000000004', 'Pickleball 2', 'pickleball', 2);

create table public.reservations (
  id uuid primary key default gen_random_uuid(),
  court_id uuid not null references public.courts(id),
  customer_id uuid references auth.users(id) on delete set null,
  guest_name text not null check (char_length(btrim(guest_name)) between 2 and 80),
  guest_contact text check (guest_contact is null or char_length(guest_contact) <= 120),
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed' check (status in ('confirmed', 'cancelled')),
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  cancelled_by uuid references auth.users(id),
  cancelled_at timestamptz,
  cancellation_reason text,
  constraint reservations_one_hour check (ends_at = starts_at + interval '1 hour'),
  constraint reservations_opening_hours check (
    starts_at at time zone 'America/Guatemala' = date_trunc('hour', starts_at at time zone 'America/Guatemala')
    and extract(hour from starts_at at time zone 'America/Guatemala') between 10 and 22
  ),
  constraint reservations_cancel_audit check (
    (status = 'confirmed' and cancelled_by is null and cancelled_at is null and cancellation_reason is null)
    or (status = 'cancelled' and cancelled_by is not null and cancelled_at is not null
        and cancellation_reason is not null and char_length(btrim(cancellation_reason)) between 3 and 240)
  ),
  constraint reservations_no_overlap exclude using gist (
    court_id with =,
    tstzrange(starts_at, ends_at, '[)') with &&
  ) where (status = 'confirmed')
);

create index reservations_day on public.reservations (starts_at, court_id);
create index reservations_customer on public.reservations (customer_id) where customer_id is not null;

create function public.is_reservation_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.user_roles r
    join auth.users u on u.id = r.user_id
    where r.user_id = (select auth.uid())
      and r.role = 'administrador'
      and u.email_confirmed_at is not null
  );
$$;

revoke all on function public.is_reservation_admin() from public, anon, authenticated;
grant execute on function public.is_reservation_admin() to authenticated;

alter table public.courts enable row level security;
alter table public.reservations enable row level security;
revoke all on public.courts from public, anon, authenticated;
revoke all on public.reservations from public, anon, authenticated;
grant select on public.courts to authenticated;
grant select on public.reservations to authenticated;

create policy "Signed in users read the court catalog"
  on public.courts for select to authenticated using (true);

create policy "Administrators read the full agenda, clients only their own"
  on public.reservations for select to authenticated
  using ((select public.is_reservation_admin()) or customer_id = (select auth.uid()));

-- No direct INSERT/UPDATE/DELETE grants or policies. The trusted routines below
-- derive the actor from the verified request and expose only the allowed edits.
create function public.create_admin_reservation(
  p_court_id uuid,
  p_date date,
  p_start_hour integer,
  p_guest_name text,
  p_guest_contact text default null
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reservation_id uuid;
  start_time timestamptz;
  clean_name text := regexp_replace(btrim(p_guest_name), '[[:space:]]+', ' ', 'g');
  clean_contact text := nullif(regexp_replace(btrim(p_guest_contact), '[[:space:]]+', ' ', 'g'), '');
begin
  if not public.is_reservation_admin() then
    raise exception 'Administrative access required' using errcode = '42501';
  end if;
  if p_date is null or not isfinite(p_date) or p_start_hour is null or p_start_hour < 10 or p_start_hour > 22
      or clean_name is null or char_length(clean_name) not between 2 and 80
      or char_length(clean_contact) > 120 then
    raise exception 'Invalid reservation fields' using errcode = '22023';
  end if;
  if not exists (select 1 from public.courts where id = p_court_id and is_active) then
    raise exception 'Court unavailable' using errcode = '22023';
  end if;
  start_time := (p_date + make_interval(hours => p_start_hour)) at time zone 'America/Guatemala';
  if start_time <= now() then
    raise exception 'Reservation start must be in the future' using errcode = '22023';
  end if;
  insert into public.reservations (court_id, guest_name, guest_contact, starts_at, ends_at, created_by)
  values (p_court_id, clean_name, clean_contact, start_time, start_time + interval '1 hour', auth.uid())
  returning id into reservation_id;
  return reservation_id;
end;
$$;

create function public.cancel_admin_reservation(p_reservation_id uuid, p_reason text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  reservation_id uuid;
  clean_reason text := regexp_replace(btrim(p_reason), '[[:space:]]+', ' ', 'g');
begin
  if not public.is_reservation_admin() then
    raise exception 'Administrative access required' using errcode = '42501';
  end if;
  if clean_reason is null or char_length(clean_reason) not between 3 and 240 then
    raise exception 'Cancellation reason required' using errcode = '22023';
  end if;
  update public.reservations
  set status = 'cancelled', cancelled_by = auth.uid(), cancelled_at = now(), cancellation_reason = clean_reason
  where id = p_reservation_id and status = 'confirmed'
  returning id into reservation_id;
  if reservation_id is null then
    raise exception 'Active reservation not found' using errcode = 'P0002';
  end if;
  return reservation_id;
end;
$$;

revoke all on function public.create_admin_reservation(uuid, date, integer, text, text) from public, anon, authenticated;
revoke all on function public.cancel_admin_reservation(uuid, text) from public, anon, authenticated;
grant execute on function public.create_admin_reservation(uuid, date, integer, text, text) to authenticated;
grant execute on function public.cancel_admin_reservation(uuid, text) to authenticated;

reset search_path;

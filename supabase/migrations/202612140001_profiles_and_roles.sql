-- Public registration always creates a customer. Administrative privileges
-- can only be assigned through a trusted private database operation.
create type public.app_role as enum ('cliente', 'administrador');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '' check (char_length(full_name) <= 80),
  created_at timestamptz not null default now()
);

create table public.user_roles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role public.app_role not null default 'cliente',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.user_roles enable row level security;

revoke all on public.profiles from public, anon, authenticated;
revoke all on public.user_roles from public, anon, authenticated;
grant select on public.profiles to authenticated;
grant update (full_name) on public.profiles to authenticated;
grant select on public.user_roles to authenticated;

create policy "Clients read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);

create policy "Clients edit their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Users read their own assigned role"
  on public.user_roles for select to authenticated
  using ((select auth.uid()) = user_id);

-- No INSERT/UPDATE/DELETE policy or grant is supplied for user_roles.
-- A client cannot elevate itself even by calling the Supabase API directly.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (new.id, left(trim(coalesce(new.raw_user_meta_data ->> 'full_name', '')), 80));
  insert into public.user_roles (user_id, role)
  values (new.id, 'cliente');
  return new;
end;
$$;

revoke all on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- Safely backfill accounts created before the initial migration. Metadata
-- such as role, is_admin or app_role is intentionally ignored.
insert into public.profiles (id, full_name)
select id, left(trim(coalesce(raw_user_meta_data ->> 'full_name', '')), 80)
from auth.users
on conflict (id) do nothing;

insert into public.user_roles (user_id, role)
select id, 'cliente'::public.app_role
from auth.users
on conflict (user_id) do nothing;

create table public.settings (
  id int primary key default 1 check (id = 1),
  shop_name text not null default 'Barbería',
  open_days int[] not null default '{2,3,4,5,6}',   -- 0=domingo
  start_min int not null default 600,               -- 10:00
  end_min int not null default 1200,                -- 20:00
  step_min int not null default 30,
  days_ahead int not null default 14,
  timezone text not null default 'America/Argentina/Buenos_Aires'
);

create table public.barbers (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  whatsapp text not null,        -- solo dígitos con código de país, ej 5493465123456
  active boolean not null default true,
  sort int not null default 0
);

create table public.services (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  price int not null,
  active boolean not null default true,
  sort int not null default 0
);

create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  barber_id uuid not null references public.barbers(id),
  service_id uuid not null references public.services(id),
  date date not null,
  time time not null,
  customer_name text not null check (char_length(customer_name) between 2 and 60),
  customer_phone text not null check (char_length(customer_phone) between 6 and 30),
  status text not null default 'pendiente' check (status in ('pendiente','confirmado','cancelado')),
  created_at timestamptz not null default now()
);
create unique index bookings_slot_unique on public.bookings (barber_id, date, time) where status <> 'cancelado';
create index bookings_date_idx on public.bookings (date);
create index bookings_service_idx on public.bookings (service_id);

alter table public.settings enable row level security;
alter table public.barbers enable row level security;
alter table public.services enable row level security;
alter table public.bookings enable row level security;

create policy "settings lectura publica" on public.settings for select to anon, authenticated using (true);
create policy "barberos activos lectura publica" on public.barbers for select to anon, authenticated using (active);
create policy "servicios activos lectura publica" on public.services for select to anon, authenticated using (active);
-- bookings: sin políticas para anon; se accede solo por las funciones de abajo.

create or replace function public.taken_slots(p_from date)
returns table (barber_id uuid, date date, "time" time)
language sql stable security definer set search_path = ''
as $$
  select b.barber_id, b.date, b.time from public.bookings b
  where b.date >= p_from and b.status <> 'cancelado';
$$;

create or replace function public.book_slot(
  p_barber uuid, p_service uuid, p_date date, p_time time, p_name text, p_phone text)
returns uuid
language plpgsql security definer set search_path = ''
as $$
declare
  s public.settings;
  local_now timestamp;
  m int;
  new_id uuid;
begin
  select * into s from public.settings where id = 1;
  local_now := now() at time zone s.timezone;
  m := extract(hour from p_time)::int * 60 + extract(minute from p_time)::int;

  if not exists (select 1 from public.barbers where id = p_barber and active) then
    raise exception 'barbero_invalido'; end if;
  if not exists (select 1 from public.services where id = p_service and active) then
    raise exception 'servicio_invalido'; end if;
  if not (extract(dow from p_date)::int = any (s.open_days)) then
    raise exception 'dia_cerrado'; end if;
  if m < s.start_min or m >= s.end_min or (m - s.start_min) % s.step_min <> 0 then
    raise exception 'horario_invalido'; end if;
  if (p_date + p_time) <= local_now or p_date > local_now::date + s.days_ahead then
    raise exception 'fecha_invalida'; end if;

  begin
    insert into public.bookings (barber_id, service_id, date, time, customer_name, customer_phone)
    values (p_barber, p_service, p_date, p_time, trim(p_name), trim(p_phone))
    returning id into new_id;
  exception when unique_violation then
    raise exception 'ocupado';
  end;
  return new_id;
end;
$$;

revoke all on function public.taken_slots(date) from public;
revoke all on function public.book_slot(uuid, uuid, date, time, text, text) from public;
grant execute on function public.taken_slots(date) to anon, authenticated;
grant execute on function public.book_slot(uuid, uuid, date, time, text, text) to anon, authenticated;

insert into public.settings (id) values (1);
insert into public.barbers (name, whatsapp, sort) values
  ('Nico', '5490000000001', 1),
  ('Tomás', '5490000000002', 2);
insert into public.services (name, price, sort) values
  ('Corte', 8000, 1),
  ('Corte + barba', 11000, 2),
  ('Barba', 5000, 3),
  ('Corte niño', 6500, 4);

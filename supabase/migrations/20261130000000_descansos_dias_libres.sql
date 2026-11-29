-- Descanso diario (ej. almuerzo) y días libres / vacaciones / feriados.
-- PENDIENTE: no aplicada todavía en producción.

-- 1) Descanso diario de la barbería (minutos desde las 00:00; null = sin descanso)
alter table public.shops
  add column if not exists break_start_min int,
  add column if not exists break_end_min int;
alter table public.shops drop constraint if exists shops_break_ok;
alter table public.shops add constraint shops_break_ok check (
  (break_start_min is null and break_end_min is null)
  or (break_start_min >= 0 and break_end_min <= 1440 and break_start_min < break_end_min)
);

-- 2) Días libres: de toda la barbería (barber_id null) o de un barbero
create table if not exists public.time_off (
  id uuid primary key default gen_random_uuid(),
  shop_id uuid not null references public.shops(id) on delete cascade,
  barber_id uuid references public.barbers(id) on delete cascade,
  date_from date not null,
  date_to date not null,
  note text,
  created_at timestamptz not null default now(),
  constraint time_off_range check (date_to >= date_from and date_to - date_from <= 366),
  constraint time_off_note_len check (note is null or char_length(note) <= 60)
);
create index if not exists time_off_shop_idx on public.time_off (shop_id, date_to);

-- El barbero tiene que ser de la misma barbería
create or replace function public.time_off_check_barber() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.barber_id is not null and not exists (
    select 1 from public.barbers b where b.id = new.barber_id and b.shop_id = new.shop_id
  ) then raise exception 'barbero_invalido'; end if;
  return new;
end $$;
drop trigger if exists time_off_check_barber on public.time_off;
create trigger time_off_check_barber before insert or update on public.time_off
  for each row execute function public.time_off_check_barber();

alter table public.time_off enable row level security;
revoke all on public.time_off from anon;
grant select, insert, update, delete on public.time_off to authenticated;
drop policy if exists "admin lee dias libres" on public.time_off;
drop policy if exists "admin crea dias libres" on public.time_off;
drop policy if exists "admin edita dias libres" on public.time_off;
drop policy if exists "admin borra dias libres" on public.time_off;
create policy "admin lee dias libres" on public.time_off for select to authenticated using ((select public.can_manage(shop_id)));
create policy "admin crea dias libres" on public.time_off for insert to authenticated with check ((select public.can_manage(shop_id)));
create policy "admin edita dias libres" on public.time_off for update to authenticated using ((select public.can_manage(shop_id))) with check ((select public.can_manage(shop_id)));
create policy "admin borra dias libres" on public.time_off for delete to authenticated using ((select public.can_manage(shop_id)));

-- La app pública solo ve fechas y barbero (no la nota)
create or replace function public.shop_time_off(p_shop uuid, p_from date)
returns table (barber_id uuid, date_from date, date_to date)
language sql stable security definer set search_path = '' as $$
  select t.barber_id, t.date_from, t.date_to from public.time_off t
  join public.shops s on s.id = t.shop_id and s.active
  where t.shop_id = p_shop and t.date_to >= p_from;
$$;
grant execute on function public.shop_time_off(uuid, date) to anon, authenticated;

-- 3) La reserva respeta descanso y días libres
create or replace function public.book_slot(p_barber uuid, p_service uuid, p_date date, p_time time without time zone, p_name text, p_phone text)
returns uuid language plpgsql security definer set search_path = '' as $function$
declare
  s public.shops;
  v_shop uuid;
  local_now timestamp;
  m int;
  new_id uuid;
begin
  select shop_id into v_shop from public.barbers where id = p_barber and active;
  if v_shop is null then raise exception 'barbero_invalido'; end if;
  select * into s from public.shops where id = v_shop and active;
  if s.id is null then raise exception 'barbero_invalido'; end if;
  if not exists (select 1 from public.services where id = p_service and active and shop_id = v_shop) then
    raise exception 'servicio_invalido'; end if;
  local_now := now() at time zone s.timezone;
  m := extract(hour from p_time)::int * 60 + extract(minute from p_time)::int;
  if not (extract(dow from p_date)::int = any (s.open_days)) then raise exception 'dia_cerrado'; end if;
  if m < s.start_min or m >= s.end_min or (m - s.start_min) % s.step_min <> 0 then raise exception 'horario_invalido'; end if;
  if s.break_start_min is not null and m < s.break_end_min and m + s.step_min > s.break_start_min then
    raise exception 'horario_descanso'; end if;
  if exists (select 1 from public.time_off t where t.shop_id = v_shop
             and (t.barber_id is null or t.barber_id = p_barber)
             and p_date between t.date_from and t.date_to) then
    raise exception 'dia_libre'; end if;
  if (p_date + p_time) <= local_now or p_date > local_now::date + s.days_ahead then raise exception 'fecha_invalida'; end if;
  begin
    insert into public.bookings (shop_id, barber_id, service_id, date, time, customer_name, customer_phone)
    values (v_shop, p_barber, p_service, p_date, p_time, trim(p_name), trim(p_phone))
    returning id into new_id;
  exception when unique_violation then
    raise exception 'ocupado';
  end;
  return new_id;
end;
$function$;

-- 4) Links reservados (los usa la propia página: inicio, panel, cartel QR, etc.)
alter table public.shops drop constraint if exists shops_slug_reserved;
alter table public.shops add constraint shops_slug_reserved
  check (slug not in ('admin','app','qr','api','img','media','vendor','index','demo','precios','ayuda'));

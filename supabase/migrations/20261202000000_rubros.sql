-- Rubro del local: cambia el vocabulario de la página de turnos (barbero, estilista, manicurista, masajista…).
-- PENDIENTE: no aplicada todavía en producción.
alter table public.shops add column if not exists kind text not null default 'barberia';
alter table public.shops drop constraint if exists shops_kind_check;
alter table public.shops add constraint shops_kind_check
  check (kind in ('barberia','peluqueria','unas','estetica','masajes','otro'));

-- Color de la página de cada local
alter table public.shops add column if not exists theme text not null default 'azul';
alter table public.shops drop constraint if exists shops_theme_check;
alter table public.shops add constraint shops_theme_check
  check (theme in ('azul','negro','bordo','rosa','lila','verde','turquesa','coral'));

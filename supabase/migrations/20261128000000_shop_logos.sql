-- Logo por barbería: columna logo_url + bucket público "logos" (carpeta = id de la barbería)
alter table public.shops add column if not exists logo_url text
  check (logo_url is null or logo_url like 'https://fqxsiazauipnyjojflfs.supabase.co/storage/v1/object/public/logos/%');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('logos', 'logos', true, 1048576, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

create or replace function public.logo_folder_ok(p_name text) returns boolean
language plpgsql stable security definer set search_path = public as $$
declare v uuid;
begin
  begin v := (storage.foldername(p_name))[1]::uuid; exception when others then return false; end;
  return public.can_manage(v);
end $$;

drop policy if exists "logos_owner_select" on storage.objects;
drop policy if exists "logos_owner_insert" on storage.objects;
drop policy if exists "logos_owner_update" on storage.objects;
drop policy if exists "logos_owner_delete" on storage.objects;
create policy "logos_owner_select" on storage.objects for select to authenticated using (bucket_id = 'logos' and public.logo_folder_ok(name));
create policy "logos_owner_insert" on storage.objects for insert to authenticated with check (bucket_id = 'logos' and public.logo_folder_ok(name));
create policy "logos_owner_update" on storage.objects for update to authenticated using (bucket_id = 'logos' and public.logo_folder_ok(name));
create policy "logos_owner_delete" on storage.objects for delete to authenticated using (bucket_id = 'logos' and public.logo_folder_ok(name));

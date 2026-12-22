-- CMS strony Eryk Ploplis: jeden dokument JSON (szkic) → wersje (publikacja) → build strony.
-- Goście strony nie czytają bazy; robi to tylko build (published_site) i panel.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  login text not null unique check (login ~ '^[a-z0-9._-]{3,40}$'),
  name text not null default '',
  role text not null default 'editor' check (role in ('admin', 'editor')),
  created_at timestamptz not null default now()
);

create table public.draft (
  id int primary key default 1 check (id = 1),
  data jsonb not null,
  rev int not null default 1,
  updated_at timestamptz not null default now(),
  updated_by text not null default ''
);

create table public.versions (
  id int generated always as identity primary key,
  data jsonb not null,
  note text not null default '',
  created_at timestamptz not null default now(),
  created_by text not null default ''
);

create table public.media (
  id uuid primary key,
  kind text not null check (kind in ('image', 'video', 'audio')),
  name text not null,
  path text not null,
  thumb text,
  w int, h int,
  duration real,
  size bigint not null default 0,
  created_at timestamptz not null default now(),
  created_by text not null default ''
);
create index on public.media (created_at desc);

create function public.my_role() returns text language sql stable security definer set search_path = '' as
$$ select role from public.profiles where id = (select auth.uid()) $$;
create function public.my_name() returns text language sql stable security definer set search_path = '' as
$$ select coalesce(nullif(name, ''), login) from public.profiles where id = (select auth.uid()) $$;

alter table public.profiles enable row level security;
alter table public.draft enable row level security;
alter table public.versions enable row level security;
alter table public.media enable row level security;

create policy "staff read" on public.profiles for select to authenticated using ((select public.my_role()) is not null);
create policy "staff read" on public.draft for select to authenticated using ((select public.my_role()) is not null);
create policy "staff read" on public.versions for select to authenticated using ((select public.my_role()) is not null);
create policy "staff all" on public.media for all to authenticated
  using ((select public.my_role()) is not null) with check ((select public.my_role()) is not null);

revoke all on public.profiles, public.draft, public.versions, public.media from anon, authenticated;
grant select on public.profiles, public.draft, public.versions to authenticated;
grant select, insert, update, delete on public.media to authenticated;

-- zapis szkicu; p_rev chroni przed nadpisaniem zmian z innego okna
-- (własny SQLSTATE: PostgREST powtarza w pętli 40001)
create function public.save_draft(p_data jsonb, p_rev int) returns int
language plpgsql security definer set search_path = '' as $$
declare r int;
begin
  if public.my_role() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  if jsonb_typeof(p_data -> 'sections') is distinct from 'array' or pg_column_size(p_data) > 2000000 then
    raise exception 'bad data' using errcode = '22023'; end if;
  update public.draft set data = p_data, rev = rev + 1, updated_at = now(), updated_by = public.my_name()
    where id = 1 and rev = p_rev returning rev into r;
  if r is null then raise exception 'conflict' using errcode = 'CF409'; end if;
  return r;
end $$;

create function public.publish_site(p_rev int, p_note text default '') returns int
language plpgsql security definer set search_path = '' as $$
declare v int;
begin
  if public.my_role() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  insert into public.versions (data, note, created_by)
    select data, left(coalesce(p_note, ''), 200), public.my_name() from public.draft where id = 1 and rev = p_rev
    returning id into v;
  if v is null then raise exception 'conflict' using errcode = 'CF409'; end if;
  -- trzymamy 60 ostatnich wersji
  delete from public.versions where id <= v - 60;
  return v;
end $$;

-- przywrócenie starszej wersji do szkicu (na stronę trafia dopiero po publikacji)
create function public.restore_version(p_id int) returns int
language plpgsql security definer set search_path = '' as $$
declare r int;
begin
  if public.my_role() is null then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.draft d set data = v.data, rev = d.rev + 1, updated_at = now(), updated_by = public.my_name()
    from public.versions v where v.id = p_id and d.id = 1 returning d.rev into r;
  if r is null then raise exception 'not found' using errcode = 'P0002'; end if;
  return r;
end $$;

-- jedyne, co widać publicznie: ostatnia opublikowana wersja + pliki, których używa
create function public.published_site() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', v.id, 'at', v.created_at, 'data', v.data, 'media', coalesce((
    select jsonb_agg(jsonb_build_object('id', m.id, 'kind', m.kind, 'path', m.path, 'thumb', m.thumb, 'w', m.w, 'h', m.h, 'duration', m.duration))
    from public.media m where position(m.id::text in v.data::text) > 0), '[]'::jsonb))
  from public.versions v order by v.id desc limit 1
$$;
create function public.published_id() returns int language sql stable security definer set search_path = '' as
$$ select max(id) from public.versions $$;

-- których plików nie wolno usunąć: użyte w szkicu albo w opublikowanej wersji
create function public.media_in_use() returns setof uuid language sql stable security definer set search_path = '' as $$
  select m.id from public.media m where public.my_role() is not null and (
    exists (select 1 from public.draft d where position(m.id::text in d.data::text) > 0)
    or exists (select 1 from public.versions v where v.id = (select max(id) from public.versions) and position(m.id::text in v.data::text) > 0))
$$;

create function public.storage_used() returns bigint language sql stable security definer set search_path = '' as $$
  select case when public.my_role() is null then null else
    (select coalesce(sum((metadata ->> 'size')::bigint), 0)::bigint from storage.objects where bucket_id = 'media') end
$$;

revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on function public.my_role(), public.my_name(), public.save_draft(jsonb, int), public.publish_site(int, text),
  public.restore_version(int), public.media_in_use(), public.storage_used() to authenticated;
grant execute on function public.published_site(), public.published_id() to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 52428800, array['image/webp', 'image/jpeg', 'image/png', 'video/mp4', 'audio/mp4']);
create policy "staff read media" on storage.objects for select to authenticated using (bucket_id = 'media' and (select public.my_role()) is not null);
create policy "staff add media" on storage.objects for insert to authenticated with check (bucket_id = 'media' and (select public.my_role()) is not null);
create policy "staff delete media" on storage.objects for delete to authenticated using (bucket_id = 'media' and (select public.my_role()) is not null);

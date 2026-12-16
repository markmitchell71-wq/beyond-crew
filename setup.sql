-- Run once in an empty Supabase project.
create table public.crew (
 id uuid primary key references auth.users(id) on delete cascade,
 name text unique not null check(length(name) between 1 and 40),
 active boolean not null default true,
 admin boolean not null default false,
 cabin text check (cabin is null or length(cabin) between 1 and 12)
);
alter table public.crew enable row level security;
create function public.on_trip(is_admin boolean default false) returns boolean
 language sql stable security definer set search_path='' as $$
 select exists(select from public.crew where id=auth.uid() and active and (not is_admin or admin))
$$;
revoke all on function public.on_trip(boolean) from public,anon;
grant execute on function public.on_trip(boolean) to authenticated;
revoke all on public.crew from anon, authenticated;
grant select on public.crew to authenticated;
create policy members on public.crew for select to authenticated using(public.on_trip());
create table public.trip (
 id text primary key check(length(id) between 1 and 160),
 owner uuid not null default auth.uid() references public.crew(id),
 kind text not null check(kind in ('day','event','reply','post','task','mine','cost','photo','notice','cover','cabin','feedback','profile','status','poll','vote','outfit','upvote')),
 data jsonb not null check(jsonb_typeof(data)='object' and octet_length(data::text)<16384),
 changed timestamptz not null default now(),
 check(case when kind in ('reply','mine') then starts_with(id,kind||':'||owner::text||':') else starts_with(id,kind||':') end)
);
create function public.stamp_trip() returns trigger language plpgsql set search_path='' as $$
begin
 if tg_op='UPDATE' and (old.id,old.kind,old.owner) is distinct from (new.id,new.kind,new.owner) then raise exception 'Immutable author or key'; end if;
 new.changed=clock_timestamp(); return new;
end $$;
create trigger stamp before insert or update on public.trip for each row execute function public.stamp_trip();
alter table public.trip enable row level security;
revoke all on public.trip from anon, authenticated;
grant select,insert,update,delete on public.trip to authenticated;
create policy read_trip on public.trip for select to authenticated using(public.on_trip() and case when kind='mine' then owner=auth.uid() when kind='cabin' then public.on_trip(true) else true end);
create policy create_trip on public.trip for insert to authenticated with check(public.on_trip() and owner=auth.uid() and (kind not in ('day','notice','cover','cabin') or public.on_trip(true)));
create policy edit_trip on public.trip for update to authenticated using(public.on_trip() and (kind='task' or owner=auth.uid() or (public.on_trip(true) and kind not in ('mine','reply')))) with check(public.on_trip() and (kind not in ('day','notice','cover','cabin') or public.on_trip(true)));
create policy remove_trip on public.trip for delete to authenticated using(public.on_trip() and (owner=auth.uid() or (public.on_trip(true) and kind not in ('mine','reply'))));
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values ('crew','crew',false,8388608,array['image/jpeg','image/png','image/webp']);
create policy see_photos on storage.objects for select to authenticated using(bucket_id='crew' and public.on_trip());
create policy upload_photos on storage.objects for insert to authenticated with check(bucket_id='crew' and public.on_trip() and split_part(name,'/',1)=auth.uid()::text);
create policy remove_photos on storage.objects for delete to authenticated using(bucket_id='crew' and public.on_trip() and (public.on_trip(true) or split_part(name,'/',1)=auth.uid()::text));
alter publication supabase_realtime add table public.trip,public.crew;
create table public.notify_log (
 id bigint generated always as identity primary key,
 sender uuid not null references public.crew(id) on delete cascade,
 plan text, mode text, count int not null default 0,
 sent_at timestamptz not null default now()
);
alter table public.notify_log enable row level security;
revoke all on public.notify_log from anon, authenticated;

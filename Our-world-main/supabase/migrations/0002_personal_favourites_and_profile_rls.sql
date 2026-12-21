-- Phase 1 hardening: keep profile writes scoped to the authenticated owner
-- and store memory favourites per account rather than in shared record JSON.

drop policy if exists "members manage profiles" on public.profiles;

create policy "members read own profile"
on public.profiles for select to authenticated
using (user_id = auth.uid() and public.is_space_member(space_id));

create policy "users create own profile"
on public.profiles for insert to authenticated
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "users update own profile"
on public.profiles for update to authenticated
using (user_id = auth.uid() and public.is_space_member(space_id))
with check (user_id = auth.uid() and public.is_space_member(space_id));

create policy "users delete own profile"
on public.profiles for delete to authenticated
using (user_id = auth.uid() and public.is_space_member(space_id));

create table if not exists public.record_favorites (
  record_id uuid not null references public.records(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (record_id, user_id)
);

create index if not exists record_favorites_user
on public.record_favorites(user_id, created_at desc);

-- Preserve any legacy shared favourite by assigning it to the memory's author.
insert into public.record_favorites (record_id, user_id)
select id, created_by
from public.records
where data @> '{"favorite": true}'::jsonb
on conflict (record_id, user_id) do nothing;

alter table public.record_favorites enable row level security;

create policy "users read own record favourites"
on public.record_favorites for select to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.records r
    where r.id = record_id and public.is_space_member(r.space_id)
  )
);

create policy "users create own record favourites"
on public.record_favorites for insert to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.records r
    where r.id = record_id and public.is_space_member(r.space_id)
  )
);

create policy "users update own record favourites"
on public.record_favorites for update to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.records r
    where r.id = record_id and public.is_space_member(r.space_id)
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.records r
    where r.id = record_id and public.is_space_member(r.space_id)
  )
);

create policy "users delete own record favourites"
on public.record_favorites for delete to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.records r
    where r.id = record_id and public.is_space_member(r.space_id)
  )
);

revoke all on public.record_favorites from anon;
grant select, insert, update, delete on public.record_favorites to authenticated;

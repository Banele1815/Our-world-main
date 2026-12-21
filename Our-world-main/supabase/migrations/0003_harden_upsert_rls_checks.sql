-- Phase 1 hardening: ensure upserts cannot move a user's row into another
-- relationship space or attach it to content outside their own space.

drop policy if exists "users update their own receipts" on public.message_receipts;
create policy "users update their own receipts"
on public.message_receipts for update to authenticated
using (
  user_id = auth.uid()
  and exists (
    select 1 from public.messages m
    where m.id = message_id and public.is_space_member(m.space_id)
  )
)
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.messages m
    where m.id = message_id and public.is_space_member(m.space_id)
  )
);

drop policy if exists "edit own daily answer" on public.daily_answers;
create policy "edit own daily answer"
on public.daily_answers for update to authenticated
using (
  user_id = auth.uid()
  and public.is_space_member(space_id)
)
with check (
  user_id = auth.uid()
  and public.is_space_member(space_id)
);

-- The reveal helper is callable by authenticated users, so enforce membership
-- inside the function too rather than relying only on its calling RLS policy.
create or replace function public.can_reveal_daily_answers(target uuid, target_date date)
returns boolean
language sql
stable
security definer
set search_path = public, pg_temp
as $$
  select public.is_space_member(target)
    and (
      select count(*) >= 2
      from public.daily_answers
      where space_id = target and question_date = target_date
    );
$$;

revoke all on function public.can_reveal_daily_answers(uuid,date) from public;
grant execute on function public.can_reveal_daily_answers(uuid,date) to authenticated;

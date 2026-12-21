-- Require current space membership even when a user is reading their own
-- still-private daily answer. This also protects against stale memberships
-- after administrative removal from a relationship space.

drop policy if exists "answer privately until both answer" on public.daily_answers;

create policy "members read daily answers when permitted"
on public.daily_answers for select to authenticated
using (
  public.is_space_member(space_id)
  and (
    user_id = auth.uid()
    or public.can_reveal_daily_answers(space_id, question_date)
  )
);

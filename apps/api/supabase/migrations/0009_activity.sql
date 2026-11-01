-- Migration 0009: learner activity record (who did what, when, on which device) and flagged answers.
-- Safe to run twice. Run in the Supabase dashboard: SQL Editor > New query > paste > Run.

-- 1. The learner's email, kept on the profile so the admin pages can show who is who.
alter table public.profiles add column if not exists email text;

-- 2. Which device and browser an event came from (no IP address is stored).
alter table public.events add column if not exists device  text;
alter table public.events add column if not exists browser text;

-- 3. Answers the safety check flagged as abusive or as an attempt to change the AI's instructions.
--    The text is kept so you can see exactly what was sent. Distress messages are NEVER stored here.
create table if not exists public.flagged_answers (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references auth.users(id) on delete cascade,
  interview_id uuid,
  idx          int,
  kind         text not null default 'answer',   -- answer | followup
  reason       text not null,
  answer_text  text not null,
  created_at   timestamptz not null default now()
);
create index if not exists flagged_answers_created_idx on public.flagged_answers (created_at desc);

-- 4. Totals kept after the detailed rows are removed (one row per learner, day and event).
create table if not exists public.activity_rollup (
  day     date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  name    text not null,
  n       int  not null default 0,
  primary key (day, user_id, name)
);

alter table public.flagged_answers enable row level security;
alter table public.activity_rollup enable row level security;
revoke all on public.flagged_answers, public.activity_rollup from anon, authenticated;
grant select, insert, update, delete on public.flagged_answers, public.activity_rollup to service_role;

-- 5. Daily clean-up: detailed events and flagged answers are kept 90 days; older events are first
--    added up into activity_rollup, so only totals remain.
create or replace function public.run_retention() returns jsonb
language plpgsql
as $$
declare
  n_expired int;
  n_extra   int;
  n_usage   int;
  n_calls   int;
  n_events  int;
  n_flagged int;
begin
  delete from public.interviews where expires_at < now();
  get diagnostics n_expired = row_count;

  delete from public.interviews where id in (
    select id from (
      select id,
             row_number() over (partition by user_id, topic_id order by created_at desc) as rn
      from public.interviews
      where status = 'completed'
    ) t
    where t.rn > 3
  );
  get diagnostics n_extra = row_count;

  delete from public.usage_daily where day < current_date - 30;
  get diagnostics n_usage = row_count;

  delete from public.ai_calls where created_at < now() - interval '180 days';
  get diagnostics n_calls = row_count;

  insert into public.activity_rollup (day, user_id, name, n)
  select (created_at at time zone 'Asia/Kolkata')::date, user_id, name, count(*)
  from public.events
  where created_at < now() - interval '90 days'
  group by 1, 2, 3
  on conflict (day, user_id, name) do update set n = public.activity_rollup.n + excluded.n;

  delete from public.events where created_at < now() - interval '90 days';
  get diagnostics n_events = row_count;

  delete from public.flagged_answers where created_at < now() - interval '90 days';
  get diagnostics n_flagged = row_count;

  return jsonb_build_object('expired', n_expired, 'beyond_last_three', n_extra, 'old_usage', n_usage,
                            'old_ai_calls', n_calls, 'old_events', n_events, 'old_flagged', n_flagged);
end;
$$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant  execute on function public.run_retention() to service_role;

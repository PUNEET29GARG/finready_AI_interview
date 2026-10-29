-- Migration 0006: AI call log (usage and tokens) and product events (funnel).
-- Safe to run twice. Run in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- Neither table stores what a learner wrote: only who, what kind of action, when, and counts.

create table if not exists public.ai_calls (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  interview_id  uuid,
  purpose       text not null default 'answer',     -- answer | followup
  model         text not null default '',           -- which model replied
  ok            boolean not null,
  ms            int,                                 -- how long the AI took
  input_tokens  int not null default 0,
  output_tokens int not null default 0,
  tries         int not null default 1,              -- AI tries for this one answer (1 or 2)
  error         text,
  created_at    timestamptz not null default now()
);
create index if not exists ai_calls_created_idx on public.ai_calls (created_at desc);

create table if not exists public.events (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references auth.users(id) on delete cascade,
  name       text not null,
  props      jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists events_name_created_idx on public.events (name, created_at desc);
create index if not exists events_user_created_idx on public.events (user_id, created_at desc);

-- Same privacy lock as the other tables.
alter table public.ai_calls enable row level security;
alter table public.events   enable row level security;
revoke all on public.ai_calls, public.events from anon, authenticated;
grant select, insert, update, delete on public.ai_calls, public.events to service_role;

-- Daily clean-up now also drops log rows older than 180 days.
create or replace function public.run_retention() returns jsonb
language plpgsql
as $$
declare
  n_expired int;
  n_extra   int;
  n_usage   int;
  n_calls   int;
  n_events  int;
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
    where t.rn > 2
  );
  get diagnostics n_extra = row_count;

  delete from public.usage_daily where day < current_date - 30;
  get diagnostics n_usage = row_count;

  delete from public.ai_calls where created_at < now() - interval '180 days';
  get diagnostics n_calls = row_count;

  delete from public.events where created_at < now() - interval '180 days';
  get diagnostics n_events = row_count;

  return jsonb_build_object('expired', n_expired, 'beyond_last_two', n_extra, 'old_usage', n_usage,
                            'old_ai_calls', n_calls, 'old_events', n_events);
end;
$$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant  execute on function public.run_retention() to service_role;

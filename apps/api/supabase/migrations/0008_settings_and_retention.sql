-- Migration 0008: admin settings (score display, follow-ups on/off) and keep the last 3 completed tries per topic.
-- Safe to run twice. Run in the Supabase dashboard: SQL Editor > New query > paste > Run.

create table if not exists public.app_settings (
  key        text primary key,
  value      jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);
alter table public.app_settings enable row level security;
revoke all on public.app_settings from anon, authenticated;
grant select, insert, update, delete on public.app_settings to service_role;

-- Default settings: scores shown on the performance page, follow-up questions on.
insert into public.app_settings (key, value) values ('app', '{"showScores": true, "followUps": true}'::jsonb)
on conflict (key) do nothing;

-- Daily clean-up: keep the last THREE completed interviews per learner and topic (it was two),
-- so the performance page can compare the last three tries.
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
    where t.rn > 3
  );
  get diagnostics n_extra = row_count;

  delete from public.usage_daily where day < current_date - 30;
  get diagnostics n_usage = row_count;

  delete from public.ai_calls where created_at < now() - interval '180 days';
  get diagnostics n_calls = row_count;

  delete from public.events where created_at < now() - interval '180 days';
  get diagnostics n_events = row_count;

  return jsonb_build_object('expired', n_expired, 'beyond_last_three', n_extra, 'old_usage', n_usage,
                            'old_ai_calls', n_calls, 'old_events', n_events);
end;
$$;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant  execute on function public.run_retention() to service_role;

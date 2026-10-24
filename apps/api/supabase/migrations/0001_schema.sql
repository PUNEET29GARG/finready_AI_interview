-- FinReady back end, migration 0001: tables, privacy lock, helper functions.
-- Run this once in the Supabase dashboard: SQL Editor > New query > paste > Run.
-- It is safe to run twice (everything uses "if not exists" / "or replace").

-- 1. Tables ---------------------------------------------------------------

create table if not exists public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  name        text not null default '',
  answer_mode text not null default 'speak' check (answer_mode in ('speak', 'type')),
  weekly_goal int  not null default 5 check (weekly_goal between 1 and 14),
  read_aloud  boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.topics (
  id          text primary key,
  name        text not null,
  initials    text not null,
  description text not null,
  bg          text not null,
  fg          text not null,
  sort_order  int  not null default 0,
  active      boolean not null default true
);

create table if not exists public.questions (
  id            uuid primary key default gen_random_uuid(),
  topic_id      text not null references public.topics(id),
  text          text not null,
  key_points    jsonb not null default '[]'::jsonb,
  review_status text not null default 'needs_review'
                check (review_status in ('needs_review', 'approved', 'retired')),
  created_at    timestamptz not null default now(),
  unique (topic_id, text)
);

create table if not exists public.interviews (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid not null references auth.users(id) on delete cascade,
  topic_id      text not null references public.topics(id),
  status        text not null default 'in_progress' check (status in ('in_progress', 'completed')),
  total         int  not null,
  current_index int  not null default 0,
  questions     jsonb not null,           -- snapshot: [{id, text, key_points}]
  created_at    timestamptz not null default now(),
  completed_at  timestamptz,
  expires_at    timestamptz not null default (now() + interval '90 days')
);
create index if not exists interviews_user_idx on public.interviews (user_id, created_at desc);

create table if not exists public.question_attempts (
  id              uuid primary key default gen_random_uuid(),
  interview_id    uuid not null references public.interviews(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  idx             int  not null,
  question_text   text not null,
  answer_text     text not null,
  feedback        jsonb not null,          -- full structured feedback, reopenable
  idempotency_key text not null,
  created_at      timestamptz not null default now(),
  unique (interview_id, idx),
  unique (user_id, idempotency_key)
);

create table if not exists public.usage_daily (
  user_id            uuid not null references auth.users(id) on delete cascade,
  day                date not null,
  interviews_started int  not null default 0,
  ai_calls           int  not null default 0,
  strikes            int  not null default 0,
  primary key (user_id, day)
);

-- 2. Privacy lock ---------------------------------------------------------
-- Row Level Security ON and NO policies = the public/browser keys can read
-- nothing. Only our Worker (using the secret key) can touch these tables.

alter table public.profiles          enable row level security;
alter table public.topics            enable row level security;
alter table public.questions         enable row level security;
alter table public.interviews        enable row level security;
alter table public.question_attempts enable row level security;
alter table public.usage_daily       enable row level security;

revoke all on public.profiles, public.topics, public.questions, public.interviews,
              public.question_attempts, public.usage_daily from anon, authenticated;

-- 3. Helper functions -----------------------------------------------------

-- Adds to today's usage counters in one safe step.
create or replace function public.bump_usage(
  p_user uuid, p_day date, p_interviews int, p_ai int, p_strikes int
) returns public.usage_daily
language sql
as $$
  insert into public.usage_daily as u (user_id, day, interviews_started, ai_calls, strikes)
  values (p_user, p_day, p_interviews, p_ai, p_strikes)
  on conflict (user_id, day) do update set
    interviews_started = u.interviews_started + excluded.interviews_started,
    ai_calls           = u.ai_calls + excluded.ai_calls,
    strikes            = u.strikes + excluded.strikes
  returning *;
$$;

-- Daily clean-up: 90-day expiry, keep last 2 completed tries per topic,
-- drop old usage rows. Called by the Worker's scheduled job.
create or replace function public.run_retention() returns jsonb
language plpgsql
as $$
declare
  n_expired int;
  n_extra   int;
  n_usage   int;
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

  return jsonb_build_object('expired', n_expired, 'beyond_last_two', n_extra, 'old_usage', n_usage);
end;
$$;

revoke execute on function public.bump_usage(uuid, date, int, int, int) from public, anon, authenticated;
revoke execute on function public.run_retention() from public, anon, authenticated;
grant  execute on function public.bump_usage(uuid, date, int, int, int) to service_role;
grant  execute on function public.run_retention() to service_role;

-- 4. Topics (the same seven as the demo screens) --------------------------

insert into public.topics (id, name, initials, description, bg, fg, sort_order) values
  ('fs',  'Financial statements',         'FS', 'P&L, balance sheet, cash flow and how they connect.', '#FFF1E6', '#8A3600', 1),
  ('eq',  'Equities and capital markets', 'EQ', 'Stocks, IPOs, indices and how markets work.',        '#EAF0FF', '#2440A8', 2),
  ('mf',  'Mutual funds',                 'MF', 'Fund types, NAV, expense ratio, SIPs.',              '#FFF1E6', '#8A3600', 3),
  ('aif', 'AIF and PMS',                  'AP', 'Alternative investment funds and portfolio management services.', '#FDECEC', '#A61B1B', 4),
  ('val', 'Company valuation',            'CV', 'DCF, multiples and what drives value.',              '#EAF0FF', '#2440A8', 5),
  ('tax', 'Taxation',                     'TX', 'Direct and indirect tax basics for finance roles.',  '#F0EDE8', '#3A3733', 6),
  ('mix', 'Mixed topics',                 'MX', 'A bit of everything, like a real interview.',        '#141414', '#FF6A00', 7)
on conflict (id) do nothing;

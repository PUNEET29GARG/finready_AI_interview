-- Migration 0005: the learner's answer to the follow-up question, and Riya's feedback on it.
-- Safe to run twice. Run in the Supabase dashboard: SQL Editor > New query > paste > Run.

create table if not exists public.followup_attempts (
  id              uuid primary key default gen_random_uuid(),
  interview_id    uuid not null references public.interviews(id) on delete cascade,
  user_id         uuid not null references auth.users(id) on delete cascade,
  idx             int  not null,            -- which main question this follows up
  question_text   text not null,            -- the follow-up question as it was asked
  answer_text     text not null,
  feedback        jsonb not null,
  idempotency_key text not null,
  created_at      timestamptz not null default now(),
  unique (interview_id, idx),
  unique (user_id, idempotency_key)
);

-- Same privacy lock as the other tables: only our Worker (secret key) can use it.
alter table public.followup_attempts enable row level security;
revoke all on public.followup_attempts from anon, authenticated;
grant select, insert, update, delete on public.followup_attempts to service_role;

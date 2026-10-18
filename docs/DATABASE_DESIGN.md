# Database Design — Draft
## AI Banking & Finance Interview Practice Platform

**Status:** Provisional design — not an approved final schema  
**Version:** 0.5  
**Last updated:** 2026-10-17  
**Candidate database:** PostgreSQL (Supabase proposed, DEC-009 — free tier to verify in D15)

## 1. Purpose
Capture the data model for the confirmed requirements: content management (topics, parts, questions, imports), resumable interviews (including cross-device), interview history with the retention split, admin-controlled settings with an audit trail, retention cleanup, AI usage and guardrail counts, and the later-release tables (Clear My Doubt, Study Notes, answer cache and RAG, My Prep Book, motivation). Names, types, indexes, policies and migrations stay provisional until the Technical Architecture and final stack are approved.

Plain-English note: a table is like a spreadsheet tab; a row is one record; a primary key (PK) is the unique ID of a row; a foreign key (FK) is a column that points at a row in another table (every answer points at the interview it belongs to). A schema is the full list of tables, columns and rules. A migration is a numbered SQL file that changes the schema; the owner writes and runs each migration himself (DEC-058).

## 2. Requirements supported
- Content store with topics, parts, questions, import preview and audit (FR-180–197, FR-232–234).
- Grounded feedback inputs: expert answer, key points, follow-up hints (FR-200–202).
- Save and resume interviews on any signed-in device (FR-096, FR-097, FR-107); stale-write protection (FR-108, FR-109).
- Interview history: 90-day full detail, last 2 attempts per topic, 1-year performance records (FR-120, FR-129).
- Admin settings with bounds and an append-only audit log (FR-071–078); per-interview settings snapshot (FR-023).
- AI usage metadata with prompt version and answer source (FR-086, FR-203, FR-238); guardrail events, with flagged text kept only briefly (FR-209, FR-227, FR-230).
- Retention cleanup (FR-120–126). No raw audio (DEC-018).
- Later: Clear My Doubt history, Study Notes, answer cache and RAG, My Prep Book, motivation.

## 3. Entity-relationship diagram (R1 tables)

```mermaid
erDiagram
    profiles ||--o{ interview_sessions : "starts"
    profiles ||--o{ performance_records : "has"
    profiles ||--o{ guardrail_events : "may have"
    topics ||--o{ topic_parts : "split into"
    topics ||--o{ questions : "contains"
    topic_parts ||--o{ questions : "groups"
    topics ||--o{ interview_sessions : "practised in"
    interview_sessions ||--o{ question_attempts : "contains"
    questions ||--o{ question_attempts : "asked as"
    question_attempts ||--o{ question_attempts : "follow-up of"
    interview_sessions |o--o| performance_records : "summarised by"
    profiles ||--o{ admin_audit_log : "admin writes"
    profiles ||--o{ import_batches : "admin runs"
    import_batches ||--o{ questions : "last touched"
    profiles ||--o{ ai_usage_events : "generates"
```

Later-release tables (conversations, messages, study notes, cache, knowledge chunks, book, daily activity) are in sections 4.15–4.19.

## 4. Candidate tables

### 4.1 `profiles` (R1)
One row per authenticated user.
- `id` (uuid, PK) — same as the auth provider's user ID.
- `role` (text) — `learner` (default) or `admin`. Never changed by the user; only a controlled process changes it (FR-007).
- `display_name` (text, nullable).
- `default_answer_mode` (text, `speak` or `type`, default `speak`), `read_aloud` (boolean, default true) — Account preferences.
- `weekly_goal` (smallint, 1–14, default 5) — used when motivation features ship (FR-162).
- `blocked_until` (timestamptz, nullable) — temporary misuse block (FR-209).
- `created_at`, `updated_at` (timestamptz).

Sign-in identities (Email OTP, Google) are held by the auth provider. Whether both methods with the same email map to one auth user must be verified (FR-006, OD-13).

### 4.2 `topics` (R1, replaces the single topic text column)
- `id` (uuid, PK)
- `slug` (text, unique) — stable key used by the import sheet, e.g. `mutual-funds-basics`.
- `name` (text) — e.g. "Mutual funds".
- `description` (text) — one line shown on the topic card.
- `split_into_parts` (boolean, default false) — when true, learners pick a part (4.2a) instead of the topic itself (DEC-063, DEC-076).
- `tile_initials` (text, 2 characters) — e.g. "MF"; `tile_colour` (text) — one of `orange`, `blue`, `red`, `neutral`, `dark` (mockup tints).
- `status` (text) — `draft` or `live`.
- `display_order` (integer, nullable) — optional admin pin (DEC-062); new topics get the next number automatically.
- `created_at`, `updated_at`, `updated_by` (uuid, FK → profiles).

### 4.2a `topic_parts` (R1)
- `id` (uuid, PK), `topic_id` (uuid, FK → topics), `part_label` (text) — free text such as "1.1"; `part_title` (text, nullable) — free text, no fixed wording; `status` (`draft`, `live`); `display_order` (integer, nullable); `created_at`, `updated_at`, `updated_by`.
- Unique (`topic_id`, `part_label`).
- Parts are created by the admin or automatically by import (FR-233): a new question with a blank part goes to the last part until it holds the preferred part size (setting, default 5), then a new part is created with the next label. Existing questions are never moved automatically; question IDs never change.


"Mixed topics" is not a row; it is a practice option on the session (4.5).

### 4.3 `questions` (R1, replaces `question_bank`)
- `id` (uuid, PK)
- `external_id` (text, unique) — question ID from the sheet, e.g. `MF-001`; used to match re-imports (FR-187).
- `topic_id` (uuid, FK → topics)
- `part_id` (uuid, nullable, FK → topic_parts) — set when the topic is split into parts.
- `question_text` (text, ≤ 500 characters)
- `expert_answer` (text) — required before status `approved` (FR-182).
- `key_points` (jsonb, nullable) — array of short strings.
- `key_points_source` (text, nullable) — `sheet`, `ai_drafted`, `admin` (DEC-061).
- `difficulty` (text) — `basic`, `intermediate`, `advanced`.
- `followup_hints` (text, nullable) — what a good follow-up could probe.
- `status` (text) — `draft`, `in_review`, `approved`, `retired` (FR-183).
- `include_in_pdf` (boolean, default false).
- `display_order` (integer, nullable).
- `source_reference` (text, nullable) — where the content came from (deck and slide), for reviewers; never shown to learners.
- `review_by` (date, nullable) — for time-sensitive content such as tax rules; the admin list flags questions past this date (proposed).
- `last_import_batch_id` (uuid, nullable, FK → import_batches).
- `created_at`, `updated_at`, `updated_by` (uuid, FK → profiles).

Edits overwrite the row (DEC-059); the old and new values go to `admin_audit_log`. Rows are never deleted by the application (retire instead).

### 4.4 `import_batches` (R1)
One row per confirmed or cancelled import. The preview itself is computed in memory and not stored.
- `id` (uuid, PK), `admin_id` (uuid, FK → profiles)
- `file_name` (text)
- `rows_new`, `rows_changed`, `rows_unchanged`, `rows_error`, `rows_approved`, `rows_to_review` (integer)
- `status` (text) — `confirmed`, `cancelled`, `failed`
- `created_at`, `confirmed_at` (timestamptz)

### 4.5 `interview_sessions` (R1)
- `id` (uuid, PK)
- `user_id` (uuid, FK → profiles, not null)
- `topic_id` (uuid, FK → topics, nullable) — null when `practice_option` = `mixed`.
- `practice_option` (text) — `topic` or `mixed`.
- `status` (text) — `in_progress`, `completed`.
- `version` (integer, not null, default 1) — increases on every accepted change (FR-108).
- `settings_snapshot` (jsonb) — question count, follow-ups on/off, follow-ups per question, AI response cap, scoring on/off at start (FR-023).
- `question_plan` (jsonb) — ordered list of question IDs chosen at start, so resume on another device asks the same questions.
- `current_position` (integer)
- `ai_responses_used`, `followups_used` (integer, ≥ 0)
- `attempt_number` (integer) — per learner and topic (FR-026).
- `question_source` (text) — `bank` in R1; reserved `ai_custom` (DEC-054).
- `started_at`, `updated_at`, `completed_at`, `expires_at` (timestamptz) — `expires_at` = end of full-detail retention (default 90 days).

### 4.6 `question_attempts` (R1)
Each main question or follow-up with the answer and feedback. Append-only once answered (FR-109).
- `id` (uuid, PK)
- `session_id` (uuid, FK → interview_sessions, on delete cascade)
- `user_id` (uuid, FK → profiles) — copied from the session to simplify access policies.
- `sequence_number` (integer) — unique per session.
- `kind` (text) — `main` or `follow_up`.
- `parent_attempt_id` (uuid, nullable, FK → question_attempts)
- `question_id` (uuid, nullable, FK → questions) — set for main questions. The text is read from `questions` so edits show everywhere (DEC-059).
- `followup_text` (text, nullable) — AI-written follow-up question (follow-ups have no bank row).
- `answer_text` (text, nullable, ≤ max answer length), `answer_mode` (text, `text` or `voice`).
- `feedback` (jsonb, nullable) — the validated structured feedback (went well, to improve, explanation, follow-up flag).
- `topic_tag` (text, nullable) — from the fixed list (FR-131).
- `score` (numeric, nullable), `rubric_scores` (jsonb, nullable) — written only when the session snapshot has scoring on.
- `prompt_version` (text, nullable) — which prompt produced the feedback (FR-203).
- `status` (text) — `asked`, `answered`, `feedback_ready`, `failed`.
- `idempotency_key` (text, unique) — prevents duplicates on retry (FR-021).
- `created_at`, `answered_at`, `feedback_at` (timestamptz)

### 4.7 `performance_records` (R1)
Compact summary of every attempt; survives after full detail expires.
- `id` (uuid, PK), `user_id` (uuid, FK → profiles)
- `session_id` (uuid, nullable, FK → interview_sessions, on delete set null)
- `topic_id` (uuid, nullable, FK → topics), `practice_option` (text)
- `attempt_number` (integer), `completed_at` (timestamptz)
- `questions_answered`, `followups_answered` (integer)
- `overall_score` (numeric, nullable), `rubric_scores` (jsonb, nullable), `rubric_version` (integer, nullable) — only when scoring was ON (FR-143).
- `expires_at` (timestamptz) — completed_at + 365 days.
About 0.5 KB per row. Also used for the personalised topic order (4.13).

### 4.8 `app_settings` (R1)
- `key` (text, PK), `value` (jsonb), `value_type` (text), `min_value`, `max_value` (numeric, nullable), `updated_by`, `updated_at`.

Proposed initial values (`questions_per_interview` is used for Mixed interviews; topics and parts ask all approved questions up to `max_questions_per_interview`, DEC-076):

| Key | Default | Bounds (proposed, OD-08) |
|---|---|---|
| `questions_per_interview` | 5 | 1–20 |
| `followups_enabled` | true | — |
| `max_followups_per_question` | 1 | 0–3 |
| `max_ai_responses_per_interview` | 12 | 2–40 |
| `scoring_enabled` | false | — |
| `interviews_per_learner_per_day` | 3 | 1–20 |
| `interview_detail_retention_days` | 90 | 30–365 |
| `performance_retention_days` | 365 | 90–730 |
| `doubt_retention_days` | 30 | 7–365 |
| `max_questions_per_interview` | 10 | 3–20 |
| `preferred_part_size` | 5 | 3–10 |
| `flagged_message_retention_days` | 30 | 7–90 |
| `min_answer_chars` | 10 | 1–50 |
| `offtopic_pause_after` | 3 | 2–10 |
| `prompt_examples_max` (later) | 3 | 0–5 |
| `topics_see_all_threshold` | 9 | 4–30 |
| `key_points_ai_drafting` | true | — |
| `max_answer_chars` | 3000 | 500–6000 |
| `misuse_strikes_before_block` | 3 | 1–10 |
| `misuse_block_hours` | 24 | 1–168 |
| `ai_kill_switch` | false | — |
| `feature_doubt`, `feature_study_notes`, `feature_question_bank_page`, `feature_performance`, `feature_prep_book`, `feature_motivation` | false in R1 | — |

The "2 of 3 interviews left today" text on the start page comes from `interviews_per_learner_per_day`.

### 4.9 `admin_audit_log` (R1)
Append-only (FR-074, FR-196).
- `id`, `admin_id`, `action` (e.g. `setting_changed`, `topic_created`, `question_edited`, `question_status_changed`, `import_confirmed`, `role_changed`), `target`, `old_value`, `new_value` (jsonb), `created_at`.
No updates or deletes through the application.

### 4.10 `ai_usage_events` (R1)
- `id`, `user_id`, `feature` (`interview_feedback`, `key_points_draft`, `doubt`, `study_notes`, `stt`, `tts`), `provider`, `model`, `prompt_version`, `outcome` (`success`, `error`, `invalid_format`, `quota`, `blocked_by_limit`, `kill_switch`, `refused_scope`), `answer_source` (`ai`, `canned`, `cache_exact`, `cache_semantic`, `library`; R1 uses `ai` and `canned`, DEC-077), `input_tokens`, `output_tokens` (integer, nullable), `latency_ms`, `created_at`.
Never stores prompts, answers, audio or secrets. Retention proposed 90 days (OD-09).

### 4.11 `guardrail_events` (R1, replaces `guardrail_strikes`)
- `id`, `user_id`, `category` (`off_topic`, `abuse`, `injection`, `advice_request`), `counts_as_strike` (boolean — true only for `abuse` and `injection`, DEC-073), `message_text` (text, nullable — stored only for `abuse` and `injection`, DEC-072), `created_at`, `text_expires_at`.
- Strikes are counted from rows where `counts_as_strike` is true within the configured window. When `text_expires_at` passes, the daily cleanup sets `message_text` to null; category, time and strike flag stay for counts. Only admins can read rows with text, and every admin view is written to `admin_audit_log` (FR-230). Deleting an account removes the learner's rows. Retention and disclosure: OD-25.

### 4.12 `retention_runs` (R1)
One row per cleanup run: `id`, `ran_at`, `interviews_deleted`, `performance_records_deleted`, `conversations_deleted`, `flagged_texts_cleared`, `status`. No content.

### 4.13 Personalised topic order (no extra table)
Computed on each request (DEC-062): left-join live topics with the learner's latest `performance_records.completed_at` per topic; sort by "never attempted first", then oldest last-practised first, then `display_order`, then name. Cost: one indexed query.

### 4.14 Question selection (no extra table)
At interview start the backend loads the approved questions of the chosen topic or part (for Mixed, across live topics, at most 2 per topic) and builds `question_plan`: all of them up to `max_questions_per_interview` (default 10), preferring questions the learner has not seen when there are more; Mixed uses `questions_per_interview` (default 5) (FR-232, FR-195).

### 4.15 Clear My Doubt (later release)
- `conversations`: `id`, `user_id`, `title`, `last_sequence`, `created_at`, `last_message_at`, `expires_at`.
- `conversation_messages`: `id`, `conversation_id` (cascade), `user_id`, `sequence_number` (unique per conversation), `role` (`learner`, `assistant`), `content`, `input_mode`, `status`, `from_cache` (boolean), `source_ids` (jsonb, nullable), `idempotency_key` (unique), `created_at`.

### 4.16 `study_notes` (later release)
- `id`, `conversation_id` (cascade), `user_id`, `covers_up_to_sequence`, `content` (jsonb: title, list of {question, answer, key_points, example}), `format_version`, `created_at`. PDF built in the browser (candidate, DEC-036).

### 4.17 Answer cache and RAG (later release, DEC-065; needs OD-22, OD-23)
- `answer_cache`: `id`, `question_normalised` (text, personal details removed), `question_hash` (text, unique — exact match), `embedding` (vector, nullable — same-meaning match), `answer` (jsonb), `source_ids` (jsonb), `content_version` (text — version of the source content the answer was built from; the entry is discarded when it changes, DEC-080), `distinct_askers` (integer), `hit_count` (integer), `last_used_at`, `status` (`auto`, `verified`, `expired`), `verified_by` (uuid, nullable), `created_at`, `expires_at`. No learner ID stored. An admin-set maximum number of entries applies; the least recently used entry is removed first.
- `knowledge_sources`: `id`, `kind` (`question`, `deck`, `ready_answer`), `ref_id` (uuid or text), `title`, `status` (`draft`, `approved`, `retired`), `updated_at`. Approved `ready_answer` entries are served without an AI call (DEC-079).
- `knowledge_chunks`: `id`, `source_id` (cascade), `chunk_index`, `content` (text), `embedding` (vector), `created_at`.
- Vector columns need the `pgvector` extension and a vector index; availability on the free plan is verified in D15.

### 4.18 My Prep Book (later release)
- `books` (`id`, `user_id`, `title`, timestamps), `book_chapters` (`id`, `book_id`, `position`, `title`), `book_items` (`id`, `chapter_id`, `user_id`, `position`, `content` jsonb snapshot, `personal_note`, `source_note_id` nullable set null, `created_at`). No expiry (DEC-051).

### 4.19 Motivation and insights (later release)
- `daily_activity` (`user_id`, `activity_date`, PK on both).
- `shared_items` (`id`, `user_id`, `target_type`, `target_id`, `shared_at`, `withdrawn_at`) and `shared_item_reads` (`id`, `shared_item_id`, `admin_id`, `read_at`).
- `deleted_account_summaries` (`id`, `deleted_on`, `signup_month`, `interviews_count`, `chats_count`) — no link to the person (DEC-034).

### 4.19a AI quality workspace (later release, DEC-071)
- `prompt_versions`: `id`, `prompt_name`, `version_number`, `body` (text), `change_note`, `status` (`draft`, `in_review`, `approved`, `active`, `archived`), `created_by`, `approved_by` (nullable), `created_at`, `activated_at` (nullable). Rows are immutable once saved; a change is a new version. Unique (`prompt_name`, `version_number`).
- `prompt_examples`: `id`, `prompt_name`, `learner_answer`, `ideal_feedback` (jsonb), `source_result_id` (nullable), `approved_by`, `created_at`. Bounded per prompt by `prompt_examples_max`.
- `eval_cases`: `id`, `question_id` (FK → questions), `learner_answer`, `category`, `expected`, `must_include` (jsonb), `must_not_include` (jsonb), `created_by`, `created_at`.
- `eval_runs`: `id`, `prompt_version_id`, `provider`, `model`, `settings` (jsonb), `started_at`, `finished_at`, `thresholds_met` (boolean, nullable), `summary` (jsonb).
- `eval_results`: `id`, `run_id`, `case_id`, `output` (jsonb), `auto_checks` (jsonb), `grade` (`correct`, `partly_correct`, `incorrect`, null), `graded_by`, `graded_at`, `note`.
- The application never writes to Git. A prompt version can be exported (file or sheet) and committed by hand if a Git copy is wanted. Only admins can read or write these tables; activation requires approval and `thresholds_met` (FR-242).


### 4.20 Tables by release
- R1: profiles, topics, topic_parts, questions, import_batches, interview_sessions, question_attempts, performance_records, app_settings, admin_audit_log, ai_usage_events, guardrail_events, retention_runs, deleted_account_summaries.
- Later: conversations, conversation_messages, study_notes, answer_cache, knowledge_sources, knowledge_chunks, prompt_versions, prompt_examples, eval_cases, eval_runs, eval_results, books, book_chapters, book_items, daily_activity, shared_items, shared_item_reads.

## 5. Relationships
- One topic → many questions; one topic → many interview sessions.
- One profile → many interview sessions → many ordered question attempts; a follow-up attempt points to its main attempt; a main attempt points to its question.
- One session → zero or one performance record (the record outlives the session).
- Deleting a session deletes its attempts (cascade) and sets the performance record's `session_id` to null.
- Questions are never deleted, so attempts never lose their question.

## 6. Access control (row-level security)
Row-level security (RLS) is a rule inside the database that decides which rows each signed-in user may see or change, so even a buggy or tampered request cannot read someone else's data.
- Learners read their own `interview_sessions`, `question_attempts`, `performance_records` (and later conversations, messages, notes, book) where `user_id` = signed-in user and `expires_at` is in the future.
- Learners read `topics` with status `live` and `questions` with status `approved` — but only the fields needed for asking: `question_text`, never `expert_answer`, `key_points` or `followup_hints` (those are sent to the AI by the backend only). Use a view or backend endpoint for this.
- All writes go through backend endpoints that validate input, apply settings and limits, and check versions.
- Admins (checked on the backend and in policies) manage topics, parts, questions, imports and settings. Admins cannot read private learner content (DEC-035), except `guardrail_events` rows flagged as abuse or injection while their text is retained (DEC-072); each such view is logged in `admin_audit_log`.
- `admin_audit_log`: insert by backend only; read by admins; no update or delete.
- `profiles.role`: never writable by the learner.
- Policies are tested directly with test users as well as through the API.

## 7. Persistence, resume and conflict handling
1. Server-confirmed data is the source of truth; browser storage only buffers unsent work.
2. Each interview write includes the `version` the client last saw: `UPDATE interview_sessions SET ..., version = version + 1 WHERE id = $1 AND version = $2`. Zero rows updated means a conflict: return HTTP 409 Conflict; the client reloads the latest state.
3. Answer submission uses an `idempotency_key`; a repeat returns the original result instead of a second answer or AI call.
4. Answered attempts are never updated (append-only).
5. Messages (later) are appended with the next `sequence_number` inside a transaction.
6. The UI distinguishes saving, saved and save failed.

## 8. Retention
- Interview full detail: `expires_at` = `completed_at` + `interview_detail_retention_days` (default 90); unfinished: `updated_at` + period, recomputed on activity.
- Performance record: `completed_at` + 365 days.
- Last-2-attempts rule (FR-129): when an attempt completes and the learner has more than 2 full-detail interviews for that topic, the oldest one's full detail is deleted in the same transaction; its performance record stays with `session_id` null.
- Conversations (later): `last_message_at` + 30 days; notes follow their conversation; book items never expire.
- Queries ignore expired rows immediately (FR-123); a daily cleanup deletes them and logs counts in `retention_runs`.
- Deleted data may remain in provider backups until they expire; verify and disclose (OD-04).

```mermaid
flowchart TD
    A[Daily cleanup job starts] --> B[Delete interview sessions past expires_at<br/>attempts cascade]
    B --> C[Set session_id null on their performance records]
    C --> D[Delete performance records past expires_at]
    D --> D2[Clear flagged message text past expiry<br/>keep category and time]
    D2 --> E[Later: delete expired conversations<br/>messages and notes cascade]
    E --> F[Write counts to retention_runs<br/>no content]
    F --> G{Any step failed?}
    G -- yes --> H[Mark run failed, alert admin,<br/>retry next day]
    G -- no --> I[Mark run ok]
```

## 9. Candidate indexes and integrity checks
- `topics(status, display_order)`; `questions(topic_id, status)`; unique `questions(external_id)`; unique `topics(slug)`.
- `interview_sessions(user_id, updated_at desc)`; `interview_sessions(expires_at)`; `interview_sessions(user_id, topic_id, completed_at)`.
- `question_attempts(session_id, sequence_number)` unique.
- `performance_records(user_id, topic_id, completed_at desc)`; `performance_records(expires_at)`.
- `guardrail_events(user_id, created_at)`; `guardrail_events(text_expires_at)`; unique `topic_parts(topic_id, part_label)`; `questions(topic_id, part_id, status)`.
- Later: `conversations(user_id, last_message_at desc)`, `conversation_messages(conversation_id, sequence_number)` unique, vector indexes on `embedding`.
- Check constraints: valid status values, non-negative counters, `version >= 1`, `weekly_goal` 1–14, approved questions must have a non-empty `expert_answer`.

## 10. Security and testing
- Cross-user ID substitution on every read and write endpoint.
- Learner cannot read `expert_answer`, `key_points` or `followup_hints` through any endpoint.
- Resume after refresh, browser close, sign-out/sign-in and on a second device; stale write returns 409 with no data change.
- Duplicate submit with the same idempotency key.
- Import: invalid rows, re-import updates by ID, missing rows untouched, failure mid-save rolls back.
- Edit-replace shows new text in past interviews; audit row written.
- Settings: out-of-range rejected; learner cannot write; audit row per change.
- Retention: seed rows with past dates, run cleanup, verify deletions and counts; expired rows hidden before cleanup; last-2 rule; flagged message text cleared after `text_expires_at` while the strike count stays.
- Flagged messages: only admins can read them; learner cannot; each admin view writes an audit row. Part assignment: blank-part import fills the last part to the preferred size, then starts a new part.

## 11. Open decisions
1. Bounds for each setting (OD-08) — table 4.8 is a proposal.
2. Retention for `ai_usage_events` (OD-09).
3. Identity linking for Email OTP + Google (OD-13).
4. Scheduling mechanism for cleanup in the chosen stack.
5. (Resolved, DEC-076) Question selection and parts. Open: management or legal check of retaining flagged messages (OD-25).
6. pgvector and embeddings on the free plan (OD-23); cache privacy (OD-22).
7. PDF rendering of notes in browser or backend (OD-07).

---
**Important:** This design does not mean any database has been created or configured.

**Change note (v0.5, 2026-10-17):** Added `topic_parts` and `questions.part_id`; removed question-mode columns (DEC-076); `guardrail_strikes` replaced by `guardrail_events` with short-lived flagged text (DEC-072, DEC-073); `answer_source` on usage events (DEC-077); cache content version and eviction (DEC-080); AI quality workspace tables (DEC-071); `answer_ratings` removed (DEC-070); settings added; retention flowchart updated.

**Change note (v0.4, 2026-10-16):** Replaced `question_bank` with `topics` (groups, parts, tile initials and colour, question mode) and `questions` (external ID, expert answer, key points with source, follow-up hints, four statuses); added `import_batches`, `guardrail_strikes`, `question_plan`, prompt version and token counts, Account preferences on profiles, settings table with proposed bounds, personalised topic order and question selection queries, later-release cache and RAG tables, ratings, shared items, deleted-account summaries; added ER and cleanup diagrams; fixed retention setting names to the DEC-053 split.

**Change note (v0.3, 2026-10-16):** Performance records, book, daily activity, tables by release, retention split.

**Change note (v0.2, 2026-10-15):** Added question bank, conversations, messages, study notes, audit log, retention runs; version and settings snapshot on sessions; conflict handling, idempotency, retention fields, access-policy outline.

# Scope, Assumptions & Traceability Register (D07)
## AI Banking & Finance Interview Practice Platform

**Status:** Draft — pending owner review  
**Version:** 0.4  
**Last updated:** 2026-10-17  
**Source:** FRD v0.7, PRD v0.7, DECISIONS_LOG (to DEC-084)

## 1. Purpose
Plain English: this register answers, for every requirement, when it ships, which decision it came from, and how we will prove it works. Linking requirements to tests is called *traceability*.

## 2. Scope summary

### 2.1 R1 — AI Interview (first release for testing)
- Sign-in with Email OTP and Google; learner role by default; controlled first admin.
- Lean Home (continue / start interview, recent interviews).
- Interview practice start page: topics incl. Mixed, voice check, unfinished banner, interviews left today.
- Interview session: Riya avatar, reviewed-bank questions, typed and voice answers (separate STT/TTS with recovery), feedback after each answer, contextual follow-ups, settings snapshot.
- Auto-save, resume, cross-device resume, version-check conflict policy, duplicate protection.
- Interview History: last 2 full attempts per topic, 90-day full detail, 1-year performance records, delete.
- Basic Account: profile, sign-in methods, preferences, data summary, delete account.
- Minimal Admin: settings with bounds, feature switches, scoring switch (OFF), retention settings, providers and kill switch, audit log.
- Admin content management: topics and parts (automatic part assignment on import), questions with expert answers, spreadsheet import with preview and approval, content export, retire and restore, personalised topic order.
- AI quality and safety: grounded feedback, "how you answered" note, structured output, guardrails, strikes for abuse and injection only, flagged-message review, Hinglish accepted, evaluation set before any prompt or model change (run by hand with a script and a spreadsheet).
- Privacy and cost safeguards throughout.

### 2.2 Later releases (order chosen from R1 testing)
- Clear My Doubt and Study Notes, with answer cache and RAG over our own content.
- Question bank page (50-question PDF, study notes list).
- Performance page (when scoring is turned on).
- Home motivation: progress strip, weekly goal, streak, badges.
- My Prep Book.
- Opt-in sharing and admin insights (learner ratings removed, DEC-070).
- AI quality workspace (prompt versions, sheet import and export, grading, compare, approval) and knowledge library screen.

### 2.3 Out of scope
- Course delivery, attendance, jobs, placement.
- Animated or live avatar; guaranteed offline voice.
- Paid fallback; arbitrary admin-entered providers or keys.
- Raw audio storage; automatic merge of two-device edits.
- Admin reading private learner content (except opt-in shared items, later, and messages flagged as abuse or injection, DEC-072).
- Learner thumbs up/down ratings (removed, DEC-070).
- "Your own topic" interviews (deferred, DEC-054).
- Any guarantee that AI content is always correct.

## 3. Assumptions (to validate)
| ID | Assumption | How we validate | When |
|---|---|---|---|
| A-01 | Learners use a modern browser with internet | Browser matrix testing | Phase 8 |
| A-02 | A free-tier AI provider is enough for R1 testing volumes | Free-vs-Paid verification (D15) + usage estimate | Before backend build |
| A-03 | Free auth tier supports Email OTP + Google with workable email limits | Official docs (OD-12, OD-13) | Before backend build |
| A-04 | Free database fits 90-day interview detail + 1-year performance records | Size estimate (about 1 MB per very active learner) | Phase 3 |
| A-05 | Browser speech works on main desktop browsers; an approved alternative exists | Hands-on tests (OD-14) | Phase 3–6 |
| A-06 | A reviewed question bank exists for R1 topics | Owner supplies or approves questions (OD-15) | Before R1 testing |
| A-07 | A free daily scheduled job exists in the chosen stack | Free-vs-Paid verification | Phase 3 |
| A-08 | Free projects that pause after inactivity are acceptable for testing | Verify pause rules; keep-alive plan | Phase 3 |
| A-09 | The chosen free AI tier handles about 85 evaluation cases plus testing within its daily limits | D15 + token logging | Before AI integration |
| A-10 | A free option exists for embeddings and vector search | D15 (OD-23) | Before the Clear My Doubt release |

## 4. Coverage summary
- Functional requirements tracked: 202
- By release: R1: 138 (includes FR-194, superseded; FR-238 counted in R1), Later (after R1 testing): 59, Process: 4, Removed: 1
- Requirements without a numbered acceptance criterion yet: 50. They get test cases in the Test Plan (D18).

Test type key: U = unit, I = integration/API, E2E = end-to-end in the browser, S = security/access, M = manual browser/device, AI = AI quality evaluation, R = review/checklist.

## 5. Traceability matrix

### 2.1 Authentication and access

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-001 | Sign in with Email OTP and Google | R1 | DEC-024 | 24 | E2E, M |
| FR-002 | New accounts are learners | R1 | DEC-007 | 21 | I, S |
| FR-003 | Admin operations authorised on backend/DB | R1 | DEC-007 | 21 | S |
| FR-004 | Learner cannot change role or read others' records | R1 | DEC-007 | 14, 21 | S |
| FR-005 | Session expiry explained; local work kept | R1 | — | 17 | E2E |
| FR-006 | Same email via OTP and Google → one account | R1 | DEC-024, OD-13 | 24 | I, M |
| FR-007 | First admin via controlled process | R1 | DEC-007 | 21 | R, S |

### 2.2 AI Interview Practice

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-010 | Start an interview | R1 | DEC-001 | 1 | E2E |
| FR-011 | Main questions only from approved content; AI writes feedback and follow-ups | R1 | DEC-057 | 48 | I |
| FR-012 | Typed answer | R1 | DEC-004 | 1 | E2E |
| FR-013 | Voice answer when STT available | R1 | DEC-004 | 2 | M |
| FR-014 | Review/edit transcript before submit | R1 | DEC-014 | 2 | M |
| FR-015 | Feedback and explanation after each answer | R1 | — | 1 | I, AI |
| FR-016 | Scoring off by default; no hidden score | R1 | DEC-005 | 23 | I, S |
| FR-017 | Contextual follow-up within limits | R1 | DEC-011 | — | I, AI |
| FR-018 | Admin limits applied | R1 | DEC-011 | 18 | I |
| FR-019 | Limit reached explained, next step offered | R1 | DEC-011 | — | E2E |
| FR-020 | AI failure keeps question and answer; retry | R1 | DEC-006 | 5 | I |
| FR-021 | Duplicate submission prevented | R1 | — | 10 | I |
| FR-022 | Follow-ups on by default | R1 | DEC-027 | 20 | I |
| FR-023 | Settings snapshot per interview | R1 | DEC-028 | 18 | I |
| FR-024 | Choose live topic or part, or Mixed | R1 | DEC-057, 062 | 35, 52 | E2E |
| FR-025 | Start page: format, mic/speaker test, resume, daily left | R1 | DEC-046 | 35 | E2E, M |
| FR-026 | Re-attempts stored as numbered attempts | R1 | DEC-053 | 36 | I |
| FR-027 | Static avatar; no score on interview screen | R1 | DEC-045, 052 | 44 | E2E |

### 2.3 Clear My Doubt

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-030 | Ask an open-ended finance question | Later (after R1 testing) | DEC-002 | 16 | E2E |
| FR-031 | Follow-ups, examples, simpler explanations | Later (after R1 testing) | DEC-002 | — | I, AI |
| FR-032 | AI reviews a learner's answer | Later (after R1 testing) | DEC-002 | — | I, AI |
| FR-033 | Responses shown as text | Later (after R1 testing) | DEC-004 | 6 | E2E |
| FR-034 | Spoken playback when TTS available | Later (after R1 testing) | DEC-014 | 6 | M |
| FR-035 | AI off/quota → clear message, no paid call | Later (after R1 testing) | DEC-006 | 8, 9 | I |
| FR-036 | Chats saved on server | Later (after R1 testing) | DEC-021 | 16 | I |
| FR-037 | List, open, continue own chats | Later (after R1 testing) | DEC-021 | 16 | E2E |
| FR-038 | Message order preserved | Later (after R1 testing) | DEC-021 | 16 | I |
| FR-039 | Chat ownership enforced | Later (after R1 testing) | DEC-021 | 14 | S |

### 2.4 Voice interaction

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-040 | Voice input shown when STT available | R1 | DEC-004 | 3 | M |
| FR-041 | Playback shown when TTS available | R1 | DEC-004 | 6 | M |
| FR-042 | Capability and permission check | R1 | DEC-014 | 3, 4 | M |
| FR-043 | Clear voice states | R1 | DEC-014 | 2 | M |
| FR-044 | Stop, review, edit transcript | R1 | DEC-014 | 2 | M |
| FR-045 | STT and TTS fail independently | R1 | DEC-014 | 5, 6 | M |
| FR-046 | Approved STT alternative only | R1 | DEC-015 | 3 | I, M |
| FR-047 | Permission denied guidance | R1 | DEC-014 | 4 | M |
| FR-048 | No microphone guidance | R1 | DEC-014 | — | M |
| FR-049 | Bounded voice retry | R1 | DEC-015 | 9 | I, M |
| FR-050 | No silent paid speech provider | R1 | DEC-006 | 8 | I, S |
| FR-051 | Network loss preserves work | R1 | DEC-016 | 7 | E2E, M |
| FR-052 | Transcript kept if AI fails | R1 | DEC-014 | 5 | I |
| FR-053 | Text kept if TTS fails | R1 | DEC-014 | 6 | M |
| FR-054 | All voice fails → text continues | R1 | DEC-004 | 3 | M |
| FR-055 | Retry voice later | R1 | DEC-004 | — | M |
| FR-056 | Speech adapter | R1 | DEC-015 | — | R, U |
| FR-057 | Credentials server-side only | R1 | DEC-007 | 27 | S |
| FR-058 | Minimal voice diagnostics | R1 | DEC-018 | 27 | R, S |

### 2.5 Question-bank PDF

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-060 | 50-question PDF offered | Later (after R1 testing) | DEC-013 | — | E2E |
| FR-061 | PDF from approved questions marked for PDF | Later (after R1 testing) | DEC-013 | — | R |
| FR-062 | No extra OTP for PDF | Later (after R1 testing) | — | — | E2E |
| FR-063 | PDF rate-limited | Later (after R1 testing) | — | — | I |
| FR-064 | PDF unavailable → error + retry | Later (after R1 testing) | — | — | I |

### 2.6 Admin settings

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-070 | Admin views/changes settings | R1 | DEC-011 | 18 | E2E |
| FR-071 | Supported settings list | R1 | DEC-011, 029 | 18, 20 | I |
| FR-072 | Backend enforces settings | R1 | DEC-007 | 21 | I, S |
| FR-073 | Learner cannot read/change admin settings | R1 | DEC-007 | 21 | S |
| FR-074 | Audit log of setting changes | R1 | DEC-007 | 22 | I |
| FR-075 | Settings don't override quotas/security | R1 | DEC-006 | — | R |
| FR-076 | New features need code + tests + deploy | Process | — | — | R |
| FR-077 | No unlimited bypass of safeguards | R1 | DEC-006 | — | R, I |
| FR-078 | Setting bounds enforced | R1 | DEC-011, OD-08 | 19 | I |

### 2.7 Provider routing and cost

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-080 | AI/speech via adapter | R1 | DEC-009 | — | R, U |
| FR-081 | Only approved providers routed | R1 | DEC-015 | 8 | I |
| FR-082 | Free-tier verified and recorded | Process | DEC-003 | — | R |
| FR-083 | No automatic paid fallback | R1 | DEC-006 | 8 | I, S |
| FR-084 | No provider → fail safely | R1 | DEC-006 | 8 | I |
| FR-085 | Kill switch | R1 | DEC-006 | — | I |
| FR-086 | Usage/error metadata recorded | R1 | — | — | I |
| FR-087 | No secrets/minimal PII in logs | R1 | DEC-018 | 27 | S |
| FR-088 | Unverified provider stays disabled | Process | DEC-003 | — | R |
| FR-089 | Alternatives only if approved + within limits | R1 | DEC-015 | 8 | I |

### 2.8 Data, saved progress, cross-device

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-090 | Own records only | R1 | DEC-007 | 14 | S |
| FR-091 | Collect only needed data | R1 | DEC-018 | — | R |
| FR-092 | Retention/deletion defined before release | R1 | DEC-022, 023 | 28 | R |
| FR-093 | Unsent work preserved | R1 | DEC-016 | 7 | E2E |
| FR-094 | No re-recording after AI failure | R1 | DEC-014 | 5 | I |
| FR-095 | AI vs speech failures distinguished | R1 | DEC-014 | — | M |
| FR-096 | Auto-save at checkpoints | R1 | DEC-016 | 11 | I |
| FR-097 | Resume own unfinished interview | R1 | DEC-016 | 11 | E2E |
| FR-098 | Answer + feedback saved before 'complete' | R1 | DEC-016 | 17 | I |
| FR-099 | Interview ownership enforced | R1 | DEC-017 | 14 | S |
| FR-100 | Interview history list and detail | R1 | DEC-017 | 15 | E2E |
| FR-101 | History metadata incl. available-until | R1 | DEC-030 | — | E2E |
| FR-102 | No duplicates on resume/retry | R1 | — | 10 | I |
| FR-103 | Interview status states | R1 | DEC-016 | — | U |
| FR-104 | Retention/deletion defined (now FR-120–128) | R1 | DEC-033, 034 | 28 | R |
| FR-105 | Privacy notice covers saved data | R1 | DEC-018 | — | R |
| FR-106 | Honest save/sync status | R1 | DEC-016 | 17 | E2E |
| FR-107 | Cross-device resume | R1 | DEC-025 | 12 | E2E, M |
| FR-108 | Version check rejects stale writes | R1 | DEC-026 | 13 | I |
| FR-109 | Answers append-only; first accepted wins | R1 | DEC-026 | 13 | I |

### 2.9 Study Notes

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-110 | Create study notes from a chat | Later (after R1 testing) | DEC-031 | 25 | E2E |
| FR-111 | Structured notes format | Later (after R1 testing) | DEC-031 | 25 | AI |
| FR-112 | "AI-generated" label | Later (after R1 testing) | DEC-031 | 25 | E2E |
| FR-113 | Preview and PDF download | Later (after R1 testing) | DEC-031, OD-07 | 25 | E2E, M |
| FR-114 | Notes saved; re-download no AI call | Later (after R1 testing) | DEC-031, 036 | 25 | I |
| FR-115 | Out-of-date notes flagged | Later (after R1 testing) | DEC-031 | — | I |
| FR-116 | Notes count toward limits; admin toggle | Later (after R1 testing) | DEC-031 | — | I |
| FR-117 | Notes failure handled | Later (after R1 testing) | DEC-031 | — | I |
| FR-118 | Notes owner-only; deleted with chat | Later (after R1 testing) | DEC-031 | 25 | S |
| FR-119 | Notes separate from curated PDF | Later (after R1 testing) | DEC-013 | — | R |

### 2.10 Retention and deletion

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-120 | Performance record 1 yr; full detail 90 days | R1 | DEC-053 | 26, 37 | I |
| FR-121 | Chat retention 30 days | Later (after R1 testing) | DEC-023 | 26 | I |
| FR-122 | Daily cleanup job | R1 | DEC-030 | 26 | I |
| FR-123 | Expired items hidden immediately | R1 | DEC-030 | 26 | I, S |
| FR-124 | Retention as guarded admin setting | R1 | DEC-029 | 19, 22 | I |
| FR-125 | Privacy notice states retention | R1 | DEC-029 | — | R |
| FR-126 | Learner deletes own items | R1 | DEC-033 | 29 | E2E, S |
| FR-127 | Account deletion + anonymous record | R1 | DEC-034 | 30 | I, S |
| FR-128 | Backup disclosure | R1 | OD-04 | — | R |
| FR-129 | Keep last 2 full attempts per topic | R1 | DEC-053 | 36 | I |

### 2.11 Content access and insights

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-130 | No admin reading of private content | R1 | DEC-035, DEC-072 | 31 | S |
| FR-131 | Topic tag without learner text | R1 | DEC-035 | 33 | I, AI |
| FR-132 | Aggregate insights incl. answer-source counts | Later (after R1 testing) | DEC-035, DEC-077 | 33 | E2E |
| FR-133 | Learner ratings — REMOVED | Removed | DEC-070 | — | — |
| FR-134 | Opt-in sharing, logged admin reads | Later (after R1 testing) | DEC-035 | 32 | S |
| FR-135 | Storage decided in design | Process | DEC-036, DEC-070 | — | R |

### 2.12 Performance page

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-140 | Performance page contents | Later (after R1 testing) | DEC-052 | 38 | E2E |
| FR-141 | Scores only on Performance page | R1 | DEC-052 | 38, 44 | E2E |
| FR-142 | Scoring switch admin-only | R1 | DEC-052 | 38 | S |
| FR-143 | No scores computed or stored when OFF | R1 | DEC-005, 052 | 23, 38 | I, S |
| FR-144 | Compare last 2 tries side by side | Later (after R1 testing) | DEC-053 | 39 | E2E, S |
| FR-145 | Fixed rubric; consistency tested | Later (after R1 testing) | DEC-052 | — | AI |

### 2.13 My Prep Book

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-150 | Book title; chapters create/rename/reorder | Later (after R1 testing) | DEC-050 | 40 | E2E |
| FR-151 | Add, reorder, move, remove notes | Later (after R1 testing) | DEC-050 | 40 | E2E |
| FR-152 | Book copy survives chat expiry | Later (after R1 testing) | DEC-051 | 40 | I |
| FR-153 | Personal note per item | Later (after R1 testing) | DEC-050 | — | E2E |
| FR-154 | Not-in-book tray | Later (after R1 testing) | DEC-050 | — | E2E |
| FR-155 | Whole-book PDF, no AI | Later (after R1 testing) | DEC-050 | 40 | E2E, M |
| FR-156 | Book owner-only | Later (after R1 testing) | DEC-050 | — | S |

### 2.14 Home and motivation

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-160 | Home leads with interview actions | R1 | DEC-044 | — | E2E |
| FR-161 | Progress strip, no scores | Later (after R1 testing) | DEC-044 | — | E2E |
| FR-162 | Weekly goal 1–14 | Later (after R1 testing) | DEC-044 | 41 | E2E, I |
| FR-163 | Streak counter | Later (after R1 testing) | DEC-044 | 42 | I |
| FR-164 | Two badges | Later (after R1 testing) | DEC-044 | 42 | I |
| FR-165 | Motivation computed without AI | Later (after R1 testing) | DEC-044 | — | R |

### 2.15 Release gating

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-170 | Feature switches per learner feature | R1 | DEC-055 | 43 | I, S |
| FR-171 | Hide disabled features in UI and API | R1 | DEC-055 | 43 | S |

### 2.16 Content management

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-180 | Admin manages topics; learners see live topics with approved questions | R1 | DEC-057 | 45 | E2E, S |
| FR-181 | Parts shown as cards under the topic; free-text labels | R1 | DEC-063, DEC-076 | 45 | E2E |
| FR-182 | Question fields incl. expert answer and hints | R1 | DEC-057, 060 | 46 | I |
| FR-183 | Status draft/in review/approved/retired; never hard-deleted | R1 | DEC-057 | 48 | I, S |
| FR-184 | Spreadsheet import with per-row validation | R1 | DEC-060 | 46 | I |
| FR-185 | Import preview; atomic save after confirm | R1 | DEC-060 | 46 | I, E2E |
| FR-186 | Approve or send to review in preview | R1 | DEC-060 | 46, 48 | E2E |
| FR-187 | Match by question ID; missing rows untouched | R1 | DEC-060 | 47 | I |
| FR-188 | Edits replace text everywhere; audited | R1 | DEC-059 | 49 | I |
| FR-189 | Blank key points drafted once by AI | R1 | DEC-061 | 51 | I, AI |
| FR-190 | Retired visibility and restore | R1 | DEC-059 | 50 | I, E2E |
| FR-191 | Admin previews as learner | R1 | DEC-057 | — | E2E |
| FR-192 | Topic lists adapt to any count; See all and search | R1 | DEC-057 | 52 | E2E, M |
| FR-193 | Personalised topic order | R1 | DEC-062 | 53 | I |
| FR-194 | Superseded by FR-232 | R1 | DEC-076 | 60 | I |
| FR-195 | Mixed picks across topics, max 2 per topic | R1 | DEC-055 | — | I |
| FR-196 | Content changes audited | R1 | DEC-057 | 49 | I |
| FR-197 | Published PDF version from flagged questions | Later (after R1 testing) | DEC-013 | — | E2E |
| FR-232 | Ask all approved questions of a topic or part, up to the maximum | R1 | DEC-076 | 60 | I |
| FR-233 | Preferred part size; automatic part assignment on import | R1 | DEC-076 | 67 | I, E2E |
| FR-234 | Import preview notes for short and oversized parts | R1 | DEC-076 | 68 | E2E |
| FR-236 | Export content to the sheet format (proposed) | R1 | DEC-084 | — | I |

### 2.17 AI behaviour, grounding, guardrails

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-200 | Grounded feedback request | R1 | DEC-064, 066 | 54 | I, AI |
| FR-201 | Structured JSON output validated; one retry | R1 | DEC-066 | 55 | I |
| FR-202 | Follow-up from answer and hints within limits | R1 | DEC-027 | — | AI |
| FR-203 | Prompts versioned (Git in R1; database later) | R1 | DEC-066, DEC-071 | 58 | R, I |
| FR-204 | Low randomness, capped output | R1 | DEC-066 | — | R |
| FR-205 | Input length and rate limits | R1 | DEC-064 | 56 | I |
| FR-206 | Finance-only scope; redirect for off-topic, never a strike | R1 | DEC-064, DEC-073 | 56 | AI |
| FR-207 | Prompt-injection resistance | R1 | DEC-064 | 56 | AI, S |
| FR-208 | No personal investment advice; AI label | R1 | DEC-064 | 57 | AI |
| FR-209 | Abuse/injection strikes, temporary block, admin review of flags | R1 | DEC-064, DEC-072, DEC-073 | 59 | I, S |
| FR-210 | Evaluation set gates prompt/model changes | R1 | DEC-066 | 58 | AI, R |
| FR-211 | Expert grading and admin cases feed eval cases | Later (after R1 testing) | DEC-066, DEC-070, DEC-071 | — | R |
| FR-212 | Model switch only after evals pass | R1 | DEC-066 | 58 | R |
| FR-227 | Only abuse and injection are strikes | R1 | DEC-073 | 63 | I, AI |
| FR-228 | Drift handling; "Please answer the question asked" only when nothing relevant | R1 | DEC-073 | 64 | AI |
| FR-229 | "How you answered" note, no score | R1 | DEC-073 | 65 | AI, E2E |
| FR-230 | Flagged-message review by admin, short retention, logged views | R1 | DEC-072 | 66 | I, S |
| FR-231 | Hindi and Hinglish accepted; simple English reply | R1 | DEC-075 | 70 | AI |
| FR-235 | Fixed reply for blank, "I don't know" and very short answers, no AI call (proposed) | R1 | DEC-083 | 69 | I |
| FR-237 | Pause after consecutive off-topic messages (proposed) | R1 | DEC-074 | 74 | I, AI |

### 2.18 Clear My Doubt answer consistency

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-220 | Answer cache: exact then same-meaning | Later (after R1 testing) | DEC-065 | 61 | I |
| FR-221 | Cache hit makes no AI call | Later (after R1 testing) | DEC-065 | 61 | I |
| FR-222 | No caching of follow-ups or personal questions | Later (after R1 testing) | DEC-065, OD-22 | 61 | I, S |
| FR-223 | RAG over own content with sources | Later (after R1 testing) | DEC-065 | 62 | AI |
| FR-224 | Admin verifies frequent cached answers | Later (after R1 testing) | OD-22 | — | S |
| FR-225 | Cache expiry and refresh | Later (after R1 testing) | DEC-065 | — | I |
| FR-226 | Embeddings only if free verified | Later (after R1 testing) | OD-23 | 62 | R |
| FR-238 | Answer source recorded per usage event | R1 (ai, canned); later (cache, library) | DEC-077 | 71 | I |
| FR-245 | Cache entries tied to content version; maximum entries, least recently used removed (proposed) | Later (after R1 testing) | DEC-080 | — | I |

### 2.19 AI quality workspace and knowledge library

| FR | Requirement (short) | Release | Decision | Acceptance criterion | Test type |
|---|---|---|---|---|---|
| FR-239 | Immutable prompt versions in the database | Later (after R1 testing) | DEC-071 | 72 | I |
| FR-240 | Import and export of prompts, examples, cases and grades by sheet | Later (after R1 testing) | DEC-071 | 72 | I |
| FR-241 | Run, grade, compare versions; add graded outputs to the test set | Later (after R1 testing) | DEC-071 | 72 | E2E |
| FR-242 | Activation only after approval and passing thresholds; restore previous | Later (after R1 testing) | DEC-071 | 72 | I, S |
| FR-243 | Approved reference examples inside the prompt (bounded) | Later (after R1 testing) | DEC-071 | 72 | AI |
| FR-244 | Knowledge library admin screen; ready answers served without AI | Later (after R1 testing) | DEC-079 | 73 | E2E |

## 6. Maintenance rules
- Every new FR gets a row here in the same update.
- When a decision or release plan changes, update the Decision and Release columns.
- The Test Plan (D18) adds test case IDs per row.
- A row is done only when its tests pass.

---
**Change note (v0.4, 2026-10-17):** Added FR-227–245 (new section 2.19), acceptance criteria up to 74; FR-133 removed; FR-194 superseded; decisions DEC-070–084 linked; scope text updated.

**Change note (v0.3, 2026-10-16):** Added sections 2.16–2.18 (FR-180–197, FR-200–212, FR-220–226), revised FR-011, FR-024, FR-061; acceptance criteria up to 62; scope and assumptions A-09, A-10.

**Change note (v0.2, 2026-10-16):** Added Release column (R1 / Later / Process) per DEC-055; new FRs 025–027, 129, 140–145, 150–156, 160–165, 170–171; revised FR-120; acceptance criteria up to 44; updated scope and assumptions.

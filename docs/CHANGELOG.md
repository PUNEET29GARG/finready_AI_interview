# Changelog
## AI Banking & Finance Interview Practice Platform

Newest entries first. Record documentation and code changes. Do not claim implementation or testing that has not happened.

## 2026-10-17 — v0.7 update 2 (cross-question round)
- DECISIONS_LOG: DEC-070–084 added (ratings removed; AI quality workspace; flagged-message review; strike and drift rules; staying on finance; Hinglish; question selection and parts; answer-source tracking; V1 demo approach; knowledge library; cache details; delivery cadence; stakeholder document; canned replies; export). DEC-035, 061, 063, 064, 065, 066 amended. OD-21 closed; OD-25–27 added.
- FRD v0.7: FR-227–245 added (202 IDs), FR-133 removed, FR-194 superseded, nine requirements revised; acceptance criteria 63–74 added.
- SCOPE_TRACEABILITY v0.4; PRD v0.7; PROJECT_MASTER v0.7.
- DATABASE_DESIGN v0.5: `topic_parts`, `part_id`, `guardrail_events`, `answer_source`, cache content version, AI quality tables, settings; `answer_ratings` removed.
- AI_BEHAVIOUR_EVALUATION v0.2; QUESTION_BANK_GOVERNANCE v0.2; FRONTEND_SPEC v0.4; TECHNICAL_ARCHITECTURE v0.2.
- New: AI_RESPONSES_EXPLAINED.md (D33, stakeholder document). Import template rebuilt (Topics, Parts, Questions tabs).
- DOUBTS_AND_ANSWERS Q-20261017-01 and -02; LEARNING_LOG entry; status, register, handover updated. LLM_HANDOVER_PROMPT.md not updated (owner request) — it still says DEC-001 to DEC-069 and FR-001 to FR-226.
- No application code, accounts, provider setup, tests or deployment.


## 2026-10-16 — v0.6 package (content management, AI quality, diagrams, LLM handover)
- PRD, FRD, BRD → v0.6: admin content management in R1 (topics and parts, questions with expert answers, import with preview and approval, edit-replace, retire and restore, personalised topic order); grounded feedback, structured output, guardrails and evaluation set; Clear My Doubt answer cache and RAG for the later release. FRD: FR-180–197, FR-200–212, FR-220–226, acceptance criteria 45–62.
- SCOPE_TRACEABILITY v0.3 regenerated (183 requirements: R1 126, later 53, process 4).
- DATABASE_DESIGN v0.4: topics, questions, import_batches, guardrail_strikes, question plan, prompt version and tokens, settings with proposed bounds, cache and RAG tables, ER and cleanup diagrams.
- FRONTEND_SPEC v0.3: build-ready R1 screen detail from the mockup sources, copy corrections, routes, data layer, feature flags, visual QA.
- New drafts: TECHNICAL_ARCHITECTURE v0.1 (D08), AI_BEHAVIOUR_EVALUATION v0.1 (D14), QUESTION_BANK_GOVERNANCE v0.1 (D27) with a draft import template.
- New: LLM_HANDOVER_PROMPT.md, MASTER_PROMPT.md (owner's original, unchanged), design/mockups sources, logo variants.
- Decisions: DEC-057 note (versioning superseded by DEC-059), DEC-067–069 added; OD-18–21 moved into the open register; OD-21 updated; OD-22–24 added.
- Doubts log: full answer recorded as Q-20261016-03a–j; Q-20261016-04 added; stale statuses fixed. Learning log: AI concepts and content-management entries.
- Checks: 20 Mermaid diagrams render; consistency scan passed.
- No application code, accounts, provider setup, tests or deployment.

## 2026-10-16 — v0.5 package (mockup rounds, release plan)
- PRD and FRD → v0.5: release plan (R1 = AI Interview, DEC-055); start page, avatar, re-attempts; Performance page; My Prep Book; Home motivation; release gating; retention split; acceptance criteria 35–44.
- SCOPE_TRACEABILITY v0.2 (Release column), DATABASE_DESIGN v0.3, FRONTEND_SPEC v0.2, PROJECT_MASTER v0.5, BRD v0.5; mockups approved (DEC-056).
- No application code, accounts, provider setup, tests or deployment.

## 2026-10-16 — After v0.5 package (now in the v0.6 package)
- DEC-057 admin content management proposed; DEC-058 teaching standard recorded.
- DEC-059 question edits replace text everywhere; DEC-060 spreadsheet import as main content path; OD-21 pool vs all-questions.
- DEC-061–066 proposed: optional AI-drafted key points, personalised topic order, topic parts, guardrails, answer cache + RAG for Clear My Doubt, AI quality process.

## 2026-10-15/16 — Owner decisions and mockup rounds (detail)
- Clear My Doubt retention set to 30 days (DEC-023 approved); interview retention stays 1 year.
- Approved: per-interview settings snapshot (DEC-028); retention as guarded admin setting (DEC-029); follow-ups default stays 1 per question.
- Added DEC-032 (batched documentation delivery) and OD-17 (learning from learner questions without reading private chats).
- Updated OD-03 (anonymous record on account deletion) and OD-05.
- Study Notes: deleted with their conversation; PDF proposed to render in the browser (no file storage).
- Updated PRD, FRD, BRD, DATABASE_DESIGN, PROJECT_MASTER, PROJECT_STATUS, DECISIONS_LOG, DOUBTS_AND_ANSWERS, SESSION_HANDOVER.
- Approved: two-device version-check policy (DEC-026); Study Notes in v1, built last, label "AI-generated" (DEC-031); learner deletion (DEC-033); account deletion with anonymous record (DEC-034); no admin reading + insights approach (DEC-035); storage details deferred to design (DEC-036).
- FRD: FR-112 label text; FR-126–128 deletion; new section 2.11 FR-130–135 content access and insights.
- New: SCOPE_TRACEABILITY.md (D07).
- UI-first approach approved (DEC-037–041): mock-data prototype, React + Vite + Tailwind frontend, laptop-first, mockups before code, Find My College brand. Logo stored at assets/brand/find-my-college-logo.png.
- FRONTEND_SPEC.md (D09) started with the screen map (Step A).
- Step B mockups published (Home, Interview session, Clear My Doubt, History) for review; DEC-042 name and DEC-043 visual direction proposed.
- Mockups revised on owner feedback: illustrated avatar, KPI and streak/goal/badge cards on Home, new Interview start, Question bank and Account screens; every sidebar link works (DEC-044–046 proposed).
- Mockups revised again: interview-first Home with compact progress strip, editable weekly goal, header streak counter, 2 badges; custom topic input on Home and Interview start; Clear My Doubt search, filter and show-more; notes removed from Question bank; scoring-ON reference artboard (DEC-044 updated, DEC-047–049 proposed).
- 2026-10-16: Question bank and Clear My Doubt returned to the earlier layout (owner preference; simple "See more chats" kept); Account weekly goal is a number input; new My Prep Book page and sidebar item (DEC-048 updated, DEC-050 and OD-18 added).
- 2026-10-16: Mockup-only scoring preview switch on Home, Interview session and History; book-note retention approved (DEC-051); OD-19 custom-topic limits proposed; storage/AI estimate recorded.
- 2026-10-16: Scoring preview switch removed (mockups back to previous state); new Performance page replaces the scoring reference board; Performance added to sidebar (DEC-052; OD-20 retention split proposed).
- 2026-10-16: "Your own topic" removed from Home, Interview start and Performance; "Compare tries" link added; retention split approved with last-2-attempts rule (DEC-053, DEC-054; DEC-047 deferred).

## 2026-10-15 — v0.4 reconciliation (owner decisions + master prompt)
- Product renamed consistently to "AI Banking & Finance Interview Practice Platform" (DEC-020).
- BRD, PRD, FRD → v0.4:
  - Interview limits are admin-configurable defaults with bounds and per-interview settings snapshots.
  - Follow-ups are on by default.
  - Google sign-in added alongside Email OTP.
  - Clear My Doubt history saved in v1.
  - Cross-device resume required.
  - Two-device conflict policy proposed.
  - Study Notes feature added (owner request).
  - 1-year interview retention, retention cleanup, and proposed retention settings.
- FRD: new FR-006, FR-007, FR-022–024, FR-036–039, FR-078, FR-107–109, FR-110–119, FR-120–126. Fixed duplicate acceptance-criteria numbering (now 1–28).
- PRD: added version header; integrated the former appended section 11 into section 5.
- DATABASE_DESIGN → v0.2: question bank, conversations, messages, study notes, admin audit log, retention runs, version and settings snapshot on sessions, conflict and idempotency rules, access-policy outline.
- DECISIONS_LOG: DEC-010 and DEC-019 superseded; DEC-011 updated; DEC-020–031 added; new open-decisions register OD-01–OD-16.
- DOCUMENTATION_REGISTER: reconciled to 32 items; D24 is Session Handover only; added D31 Decisions Log and D32 Learning Log; D22 corrected to Planned; mapping to the master prompt list.
- PROJECT_MASTER, PROJECT_STATUS, DOUBTS_AND_ANSWERS, LEARNING_LOG (with concepts-to-revisit list), README_FIRST updated.
- New: SESSION_HANDOVER.md (first real handover).
- Changelog reordered newest first.
- No application code, accounts, provider setup, tests, or deployment.

## 2026-10-15 — Interview progress persistence and history
- Updated PRD, FRD (v0.3), and BRD (v0.3) for automatic saving/resuming of unfinished interviews and private history of completed interviews and feedback.
- Added requirements for save checkpoints, resume state, ownership checks, duplicate prevention, save-failure messaging, and retention/deletion policy.
- Added provisional `DATABASE_DESIGN.md` v0.1.
- Updated Decisions Log, Doubts Log, Learning Log, Project Master, Project Status, and Documentation Register.
- No database, code, tests, or deployment.

## 2026-10-15 — Voice/text requirement alignment
- Revised `FRD.md` from v0.1 to v0.2 to align with the updated PRD (STT/TTS separation, permissions, network loss, provider quota/outage, retries, transcript preservation, duplicate protection, approved alternatives, text continuation).
- Updated `BRD.md` to treat voice and text as core modes.
- Updated `PROJECT_MASTER.md`, `DECISIONS_LOG.md` (revised DEC-004; DEC-014, DEC-015), `DOUBTS_AND_ANSWERS.md`, `LEARNING_LOG.md`, `PROJECT_STATUS.md`, `DOCUMENTATION_REGISTER.md`.
- No code, provider setup, tests, or deployment.

## 2026-10-14 — Documentation starter pack
- Created Project Master, Documentation Register, initial BRD/PRD/FRD drafts, Project Status, Decisions, Learning and Doubts logs, and Session Handover template.
- No code, service setup, integration, testing, or deployment.

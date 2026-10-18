# AI Banking & Finance Interview Practice Platform — Project Master

**Status:** Working draft  
**Version:** 0.7  
**Last updated:** 2026-10-17  
**Purpose:** Central source of truth for scope, decisions, constraints, and documentation.

## 1. Product vision
A finance-focused interview practice platform that helps learners practise answering interview questions, get AI feedback grounded in reviewed expert answers, clarify finance concepts and build their own revision notes. Learner-facing name (proposed): FinReady, under the Find My College brand. The project is also a learn-as-we-build software engineering project: the owner performs every step himself with detailed teaching (DEC-058).

## 2. Target users
- Class 12 pass learners
- College students and graduates
- Early-career professionals
- Career switchers preparing for finance-related interviews

## 3. Learner experiences (approved mockups, DEC-056)
1. AI Interview Practice (R1): pick a topic or part (including Mixed) from a personalised, data-driven list; answer by speaking or typing; feedback after every answer grounded in the expert answer; contextual follow-ups; static avatar "Riya". Auto-save and resume on any device. Re-attempts allowed; last 2 attempts per topic kept for comparison.
2. History (R1): past interviews, resume, compare tries, delete.
3. Account (R1 basic): profile, sign-in methods, preferences, data summary, delete account.
4. Clear My Doubt (later): saved chats (30 days), follow-ups, answer review, listen, rate, share, study notes; answer cache and RAG over our own content.
5. Performance (later, only when an admin turns scoring on): scores, trends, rubric skills, per-topic progress.
6. Question bank (later): curated 50-question PDF and the learner's study notes.
7. My Prep Book (later): study notes arranged into chapters and downloaded as one book.
8. Home motivation (later): progress strip, weekly goal, streak, badges.

"Your own topic" interviews are deferred (DEC-054).

## 4. Admin experiences
- R1: settings with bounds, feature switches, scoring switch (OFF), retention settings, providers and kill switch, audit log, and content management — topics and parts, questions with expert answers, spreadsheet import with preview and approval, retire and restore, preview as learner (DEC-057, DEC-059, DEC-060).
- Later: insights (aggregates only), opt-in shared items, cache review.

## 5. Release plan (DEC-055)
- R1 — AI Interview: everything needed for a learner to sign in, practise topic interviews by voice or text, get grounded feedback, resume, and review history; plus admin settings and content management.
- Later releases: chosen from R1 testing (candidates in PRD 1.1).
- Backend follows the same order: R1 tables and APIs first (DATABASE_DESIGN 4.20).
- Delivery steps C → K and diagrams: TECHNICAL_ARCHITECTURE.md section 5.

## 6. Voice and text requirement
Voice and text are both core. STT and TTS are separate capabilities with independent diagnosis and recovery, approved alternatives only, bounded retries, text continuation, no silent paid fallback, no raw audio storage.

## 7. Content direction
- Topics: financial statements, equities and capital markets, mutual funds, AIF/PMS, company valuation, taxation, plus Mixed; big subjects are split into parts of about 5 questions (DEC-063, DEC-076).
- Content is prepared in the import template by the owner or a finance expert, imported with preview, and approved before learners see it (QUESTION_BANK_GOVERNANCE.md).
- R1 needs reviewed questions for each topic; the owner's decks are the source (not yet supplied).
- AI explanations, feedback and study notes are labelled "AI-generated".
- Scoring is admin-controlled, OFF by default, visible only on the Performance page.

## 8. AI direction
- Grounding: every feedback request carries the expert answer and key points.
- Structured JSON output checked by the backend; low temperature; versioned prompts in Git.
- Guardrails in layers (DEC-064, DEC-072–074); evaluation set gates every prompt or model change (DEC-066).
- Details: AI_BEHAVIOUR_EVALUATION.md.

## 9. Key rules and limits
- Interview defaults: 5 main questions, 1 follow-up each, follow-ups on, about 10–12 AI responses; all admin-configurable within bounds; each interview keeps the settings it started with.
- Retention: interview full detail 90 days (admin-adjustable), last 2 attempts per topic; performance records 1 year; chats and their notes 30 days; book notes until removed.
- Questions are retired, never deleted; edits replace text everywhere with an audit trail.
- Learner deletion of items and accounts; anonymous summary record only.
- No admin reading of private content; insight via topic tags and aggregates (learner ratings removed, DEC-070); the only exception is messages flagged as abuse or injection, reviewable for a short period (DEC-072).
- Sign-in: Email OTP and Google.

## 10. Cost and provider constraints
- Zero-cost prototype; paid services only with explicit owner approval; no silent paid fallback.
- Allowlist of approved, integrated providers with a kill switch and daily limits.
- Free tiers verified from official sources before selection, with review dates (D15).
- Rough estimates (to verify): about 1 MB per very active learner per year after the retention split; about 10–12 AI requests per interview; 1,000–1,800 input tokens per feedback call.

## 11. Technology direction
- Frontend: React + Vite + Tailwind CSS (approved, DEC-038).
- Backend, database, auth, AI and speech providers: candidates in DEC-009 (Cloudflare Workers, Supabase), chosen after free-tier verification (D15).
- Version control: Git with a private GitHub repository; prompts, evals, migrations and docs in the same repository.

## 12. Security principles
- Authentication = who you are; authorisation = what you may do.
- Admin rights and every setting enforced on the server and in database policies.
- Learners can access only their own data; tested directly, not just in the UI.
- Learners never receive expert answers, key points or follow-up hints through the API.
- Secrets never in code or Git; audited admin changes.

## 13. Learn-as-we-build method
Every implementation step follows the 11-part format from the master prompt, in plain English first, with Windows-specific instructions; the owner runs every command and writes every change himself (DEC-058).

## 14. Documentation rules
- This document is the index; `DOCUMENTATION_REGISTER.md` lists all 32 documents.
- Decisions and open decisions live in `DECISIONS_LOG.md`.
- Changes are tracked continuously and delivered as replacement packages every 3–4 conversations, at milestones, or on request (DEC-032).
- To continue with another LLM: `LLM_HANDOVER_PROMPT.md` (DEC-067).

## 15. Current stage
Stage: Phase 2 complete for R1 requirements and mockups; Phase 3 drafts started (architecture diagrams, database v0.4, AI behaviour, content governance); next is Phase 4 (local setup, Step C).  
Not completed: no application code, accounts, integrations, tests or deployment.

### Immediate next actions
1. Owner asks cross-questions on Q-20261016-03 and confirms the pending items (SESSION_HANDOVER section 4).
2. Step C: set up Node.js, VS Code, Git and a GitHub repository on the owner's Windows laptop.
3. Step D: build R1 screens with mock data, matching the mockups.
4. Step E–G: mockups for missing screens; content from decks; Privacy plan (D28) and free-tier verification (D15) before backend work.

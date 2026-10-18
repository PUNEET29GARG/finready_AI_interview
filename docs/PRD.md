# PRD — Product Requirements Document
## AI Banking & Finance Interview Practice Platform

**Status:** Revised draft — mockups approved; pending owner review of text  
**Version:** 0.7  
**Last updated:** 2026-10-17

## 1. Product overview
The AI Banking & Finance Interview Practice Platform helps learners practise finance interviews and clarify finance concepts through interactive AI conversations. The initial version uses free resources where feasible and enforces safeguards against unexpected paid usage. It is not a course-delivery, attendance, or jobs platform.

Learner-facing name (proposed, DEC-042): **FinReady** — "Finance interview practice", shown under the Find My College logo. Approved mockups: the "FinReady UI Mockups" design canvas.

### 1.1 Release plan (incremental delivery — DEC-055)
The product is built and tested in releases. Each release is usable end to end before the next starts. Features in later releases stay hidden (switched off) until built.

| Release | Focus | Included |
|---|---|---|
| R1 — AI Interview | First thing learners use and we test | Sign-in (Email OTP + Google); lean Home (continue / start interview, recent interviews); Interview practice start page (topics incl. Mixed, voice check, daily limit); interview session with Riya avatar, text and voice answers, feedback after every answer, contextual follow-ups; auto-save, resume, cross-device resume, conflict policy; interview History (last 2 attempts per topic); basic Account (profile, sign-in methods, data summary, delete items and account); minimal Admin (settings with bounds, kill switch, provider selection, audit log); admin content management (topics with parts, questions, expert answers, spreadsheet import with preview and approval); AI feedback grounded in expert answers, with guardrails and an evaluation set; scoring capability kept OFF |
| R2 — chosen from R1 testing | Next most-wanted features | Candidates: Clear My Doubt + Study Notes (with answer cache and RAG over our own content); Question bank PDF page; Performance page (when scoring is turned on); Home motivation (progress strip, weekly goal, streak, badges) |
| R3 | Remaining | My Prep Book; opt-in sharing; admin insights page; AI quality workspace and knowledge library screens may be scheduled here or earlier, chosen from R1 testing (learner ratings removed, DEC-070) |

The order of R2 and R3 is decided from R1 usage and feedback. All requirements below stay valid; this table only sets the order.

## 2. Target users
- Class 12 pass learners
- College students and graduates
- Early-career professionals
- Career switchers preparing for finance-related interviews

## 3. Core learner experiences

### 3.1 AI Interview Practice
- The learner selects from available finance topics or practice options and starts a mock interview.
- The platform asks main questions only from approved questions in the content store (section 3.9). The AI writes the feedback and contextual follow-ups.
- Feedback is grounded: with every answer the AI receives the question's expert answer and key points and compares the learner's answer against them (section 3.10).
- Topics are listed from data in a responsive grid, in a personalised order (new and unattempted topics first, then least recently practised), with "See all topics" and search when the list grows. Large subjects are split into parts of about 5 questions (for example Mutual funds 1.1, 1.2, 1.3, with labels the admin chooses), each practised as its own interview and asking all of its questions up to a maximum of 10 (DEC-063, DEC-076). Topic order is personalised (proposed, DEC-062).
- Learners answer using text or voice.
- The AI gives constructive feedback and an explanation after every answer.
- Contextual follow-up questions are enabled by default and allowed within configured limits.
- Learners continue to the next question until the interview ends.
- Progress is saved automatically; an unfinished interview can be resumed later, including on another signed-in device.
- Learners can view their own completed interviews, including questions, answers, and feedback.
- Numerical scoring is administrator-controlled and OFF by default. When OFF, feedback is qualitative only.

Default interview limits (admin-configurable, not hard-coded):

| Setting | Default | Who can change it |
|---|---|---|
| Main questions per interview (Mixed interviews) | 5 | Administrator (e.g. change to 10). Topics and parts ask all their approved questions up to a maximum (default 10), DEC-076 |
| Follow-ups per main question | 1 | Administrator |
| Follow-ups enabled | Yes | Administrator |
| AI responses per interview (soft cap) | about 10–12 | Administrator |
| Interviews / AI requests per learner per day | To be set | Administrator |

The backend validates each value against allowed bounds. A change applies to interviews started after the change; an interview already in progress keeps the settings it started with.

Approved screens (mockups):
- Interview practice start page: topic cards (including Mixed topics), a short summary of the interview (5 questions, up to 1 follow-up, feedback after each answer, speak or type), a quick microphone and speaker test, an unfinished-interview banner, and how many interviews are left today.
- Interview session: a static illustrated AI interviewer ("Riya", original artwork) with a speaking indicator, the question as text with replay, Speak / Type modes, an editable transcript, Start over and Submit, a save-status indicator, step progress, and a feedback panel for the previous answer (what went well, what to improve, follow-up answered, "AI-generated" label). No scores on this screen.
- Learners may re-attempt a topic at any time; each attempt is recorded separately.
- "Your own topic" (AI-written questions on a learner-chosen topic) is deferred; it can be added in a later release (DEC-047, DEC-054).

### 3.2 Clear My Doubt
- Learners ask open-ended finance questions by text or voice and ask follow-ups within configured limits.
- Learners can request examples or simpler explanations.
- Learners can ask the AI to review an interview answer they provide.
- Responses are displayed as text and support spoken playback.
- Conversations are saved automatically and kept for 30 days from the last message (admin-changeable). Learners can see a list of their own previous conversations, reopen one, and continue it while the feature is enabled and within limits.
- Message order and conversation grouping are preserved.
- Consistency and cost (proposed, DEC-065): the first standalone question of a chat is checked against an answer cache (exact match, then same-meaning match) so common questions get the same reviewed answer without a new AI call; answers are grounded in our own content through retrieval (RAG). Follow-ups and answer reviews are never cached. Same-meaning matching and RAG need a verified free option for embeddings and vector search (OD-23); otherwise exact-match only.

### 3.3 Study Notes from a conversation (owner-requested; planned for R2 with Clear My Doubt)
Turn a Clear My Doubt conversation into clean, well-structured revision notes that the learner can download.

- A "Create study notes" action is available on any saved conversation that has at least one completed question-and-answer exchange.
- The AI rewrites the conversation into structured notes: a title, then each doubt as a clear question with a concise answer, key points, and an example where useful.
- Notes carry a visible "AI-generated" label.
- The learner previews the notes, then downloads them as a PDF (Markdown download is a possible extra).
- Notes are saved with the conversation, so downloading again does not use another AI request.
- Notes are deleted with their conversation (30 days after its last message), so the interface shows an "available until" date and encourages download.
- If the conversation continues after notes were created, the notes are marked as out of date and can be regenerated within limits.
- Generation counts toward the learner's AI usage limits. The administrator can enable/disable the feature and set a daily limit.

Why on request rather than automatically when "a doubt is completed": the system cannot reliably tell when a doubt is resolved, and automatic generation would spend the limited free AI quota on notes nobody downloads. A later improvement could suggest notes after a few exchanges.

These notes are personal and AI-generated. They are separate from the curated 50-question PDF, which comes from reviewed content.

### 3.3a Study notes on the Question bank page
Study notes appear inside their chat and also in a "Your study notes" list on the Question bank page, each showing whether it is already in My Prep Book (DEC-048).

### 3.4 Finance content
Topics may include financial statements, equities and capital markets, mutual funds, AIF/PMS, taxation, company valuation, and other selected finance topics informed by the owner's teaching material once supplied. AI-generated answers must be tested and must not be presented as guaranteed correct.

### 3.5 Downloadable question bank
- Provide a pre-generated PDF containing 50 finance interview questions.
- Generate the PDF from the maintained, reviewed question bank, not with AI on every download.
- No separate OTP is required to download the PDF after sign-in.
- Apply reasonable rate limits.

### 3.6 Performance page (shown when scoring is ON)
- Scores appear only here; the interview screen, Home and History stay score-free (DEC-052).
- Contents: average score, best topic, topic needing most practice, biggest improvement; a chart of the last 5 interviews (re-attempts shown as 1st try / 2nd try); average per rubric dimension (concept accuracy, clarity, structure, use of examples) with a "focus next" tip; a per-topic table (attempts, latest score, change since previous try, Compare tries, Re-attempt); the latest interview scored per question.
- Turning scoring on or off is an administrator setting only. Learners never see the switch.
- While scoring is OFF no scores are calculated; if it is turned on later, earlier attempts have no score and the page shows practice activity until scored interviews exist.

### 3.7 My Prep Book (owner-requested)
- Learners arrange their study notes into their own revision book: editable book title and cover, chapters (create, rename, reorder), notes inside chapters (reorder, move to another chapter, remove), a short personal note on each item, and a "not in your book yet" tray.
- "Download whole book" produces one PDF in the learner's chosen order. Arranging uses no AI.
- A note added to the book is copied into it and stays until the learner removes it or deletes their account, even after its chat expires (DEC-051).

### 3.8 Home and motivation
- Home is interview-first: a large card to continue the unfinished interview (with Riya) and to start a new one by topic.
- A compact progress strip: interviews done, questions answered, doubts cleared, topics practised; a learner-set weekly goal (1–14 interviews, editable on Home and in Account); a small streak counter in the header; two badges (5-day streak, 10 interviews). No scores on Home (DEC-044).
- Recent interviews and a quick-doubt box. In R1 Home shows only the interview parts.

### 3.9 Content management (admin, R1 — DEC-057, DEC-059–061, DEC-063)
- Administrators manage topics (name, description, optional split into parts, tile initials and colour, draft/live, optional display order) and questions (question ID, text, expert answer, optional key points, difficulty, optional follow-up hints, status, include in PDF) in the admin screens.
- The main path is importing a fixed spreadsheet template that a finance expert can prepare without app access (QUESTION_BANK_GOVERNANCE.md). Import shows a preview of new, changed, unchanged and error rows; the administrator ticks approved or sends rows to review; nothing is saved before confirmation; rows are matched by question ID; questions missing from the sheet are never deleted.
- Status: draft → in review → approved → retired. Only approved questions reach learners. Retired questions stay visible in learners' past interviews and under an admin "Retired" filter.
- Editing a question replaces its text everywhere, including past interviews; the audit log keeps old and new values (DEC-059). If the meaning changes, retire and add a new question.
- Key points are optional; when blank the AI drafts them once at approval, marked "AI-drafted", visible and editable on the question screen (DEC-061, approved). Admins can export current content back to the sheet format (proposed, DEC-084).
- Parts: big topics are split into parts of about 5 questions (admin setting, default 5). In the import sheet a blank part is assigned automatically: new questions fill the last part, then a new part starts. The preview shows the assignment and the admin can override it (DEC-076).
- Content comes from the owner's finance decks once supplied; nothing is claimed to be reviewed until it has been.

### 3.10 AI quality and safety (R1 — DEC-064, DEC-066; AI_BEHAVIOUR_EVALUATION.md)
- Grounding: feedback compares the learner's answer with the reviewed expert answer and key points.
- Structured output: feedback comes back in a fixed format the backend checks.
- Guardrails in layers: input length and rate limits, finance-only scope, abuse filter, prompt-injection resistance, output checks, no personal investment advice, "AI-generated" label. Only abuse and prompt-injection attempts count as strikes (warning, then a temporary block); off-topic, weak answers and advice requests never do (DEC-073). Flagged messages can be reviewed by an admin for a short period, with logged views and disclosure in the privacy notice (DEC-072, legal check OD-25). Repeated off-topic messages pause the chat without punishment (DEC-074, details later).
- Feedback includes a short "how you answered" note (structure, staying on point, length) with no score (DEC-073). Hindi and Hinglish answers are accepted; replies are in simple English (DEC-075). Blank and "I don't know" answers get a fixed reply with no AI call (proposed, DEC-083).
- Quality process: versioned prompts (files in Git in R1), low-randomness settings, a fixed evaluation set re-run before any prompt or model change, expert grading and admin-written cases feeding new test cases. In R1 this is done by hand with a script and a spreadsheet; a later admin AI quality workspace (prompt versions in the database, sheet import and export, grading, compare, approval) is planned (DEC-071). Learner ratings are not used (DEC-070). Fine-tuning is not planned.

## 4. Voice and text — core product requirement

Voice and text are both core interaction modes, not optional enhancements. The product aims to make voice work across supported browsers and devices, with resilient recovery when a speech method fails.

### 4.1 Required voice capabilities
- Speech-to-Text (STT): convert the learner's spoken answer into text for AI evaluation.
- Text-to-Speech (TTS): read AI questions, feedback, and explanations aloud.
- Show the transcript before submission where practical so learners can correct transcription errors.
- Allow retrying a failed recording or transcription without losing the session.
- Show clear microphone, recording, processing, playback, retry, and error states.
- Keep conversation text available alongside spoken output.
- Treat STT and TTS separately; one may work even if the other fails.
- Use a static avatar with voice in v1.

### 4.2 Voice reliability and recovery strategy
Use a provider-independent speech adapter so the application is not tied to one browser API or one speech vendor. Select initial methods after testing supported browsers and verifying provider terms and quotas.

Recovery sequence:
1. Check capability and permissions.
2. Try the primary approved method.
3. Retry recoverable failures (bounded), avoiding duplicate AI submissions.
4. Try a pre-integrated, administrator-enabled, verified alternative.
5. Recover after network loss: preserve question, answer and session state; detect reconnection; allow retry.
6. If all methods fail, explain the issue, preserve progress, offer text continuation and later voice retry. Never silently switch to a paid service or pretend voice is working.

### 4.3 Handling specific failure cases

| Failure | Required behaviour |
|---|---|
| Browser does not support built-in STT | Attempt an enabled, compatible, approved alternative speech service. |
| Microphone permission denied | Explain how to enable permission; allow retry after permission changes. |
| No microphone detected or hardware unavailable | Explain the issue and allow reconnection/retry; retain text access. |
| Temporary STT/TTS error | Plain-language error, bounded retry, then an approved alternative if configured. |
| Network unavailable | Preserve session state, detect reconnection, allow retry. Cloud speech cannot be guaranteed offline. |
| Primary provider quota exhausted or unavailable | Stop using that method; use an approved alternative only if enabled and within verified limits; otherwise report temporary voice unavailability and preserve progress. |
| STT succeeds but AI request fails | Preserve the transcript; allow resubmission without recording again. |
| AI response arrives but TTS fails | Keep the response visible as text; retry playback or use an approved TTS alternative. |
| All speech methods unavailable | Explain voice is temporarily unavailable, preserve progress, allow text continuation and later voice retry. |

### 4.4 Technical limitation
Voice cannot be guaranteed in every circumstance (no usable microphone or engine, blocked permissions, no connectivity, or all approved services unavailable). Offline voice is possible only if a compatible on-device engine is implemented and available. The goal is maximum practical voice availability, not a promise of 100%.

### 4.5 Speech-provider and cost safeguards
- Use only deliberately integrated, tested, approved providers.
- Keep cloud speech credentials on the backend.
- Verify pricing, free-tier eligibility, quotas, privacy terms, regional availability, and data-retention terms before enabling a provider.
- Never silently fall back to a paid provider.
- Enforce provider allowlists, usage limits, logging, an administrator kill switch, and a review/expiry date for each free-tier approval.
- Do not store raw audio. Log only minimal diagnostics (capability result, error category, browser family, method used, recovery outcome).

### 4.6 Voice testing requirements
Test desktop Chrome and Edge (plus Firefox where relevant) and supported mobile browsers; permission allowed/denied/re-enabled; missing microphone; network loss; provider errors; quota exhaustion; unsupported capability; STT-only and TTS-only failures; retries and duplicate prevention; all-methods-unavailable; and confirmation that no failure triggers a paid or unapproved provider. Document the supported-browser matrix before broader release.

## 5. Session persistence, cross-device resume, and history

### 5.1 Interviews
- Progress is saved automatically on the server at safe checkpoints.
- Resume restores the latest server-confirmed state, on the same or another signed-in device (required in v1).
- The interface shows saving, saved, and save-failed states and never claims an unconfirmed save.
- Retries and resumes must not create duplicate answers, follow-ups, or feedback.

### 5.2 Same interview open on two devices (conflict policy — approved, DEC-026)
- Every saved change increases the interview's version number. Each save says which version it was based on.
- If another device has already saved a newer version, the older device's save is rejected rather than overwriting newer data.
- The older device then loads the latest progress and shows: "This interview was continued on another device. The latest progress has been loaded."
- Any unsent draft on the older device stays visible so the learner can copy it or discard it. Nothing is merged automatically.
- A submitted answer and its feedback are never edited afterwards (append-only), so a completed answer cannot be silently overwritten.

### 5.3 Clear My Doubt
- Conversations and messages are saved on the server with a stable order.
- Learners see only their own conversations.

### 5.4 Retention
- Interviews (DEC-053):
  - A compact performance record of every attempt (topic, date, attempt number, questions answered, scores when scoring is on) is kept for 1 year.
  - The full interview detail (questions, answers, feedback) is kept for 90 days by default (admin-adjustable).
  - For each topic, the full detail of the last 2 attempts is kept so learners can compare old and new answers side by side; a third attempt replaces the oldest full detail. Performance records of all attempts remain.
- My Prep Book notes stay until the learner removes them or deletes their account.
- Clear My Doubt conversations (and any study notes made from them): 30 days from the last message in v1 — confirmed.
- Retention periods are stored as settings. An administrator can change them within bounds, every change is audited, and shortening requires explicit confirmation because it deletes data on the next cleanup run. The privacy notice must be updated whenever the period changes.
- When the period ends, an automatic cleanup permanently deletes the expired items. History shows an "available until" date. Exact behaviour is defined in the FRD and must be tested.
- Learners can permanently delete their own interviews and conversations (with confirmation).
- Account deletion erases personal data and content; one anonymous, unlinked summary record is kept for churn analysis.
- Administrators cannot read private learner content in v1. Product insight comes from topic tags, aggregate stats (including how many answers came from the AI, canned replies, the cache or the library) and chats learners choose to share (admin reads logged). The one exception is a message flagged as abuse or prompt injection (DEC-072).
- Deleted data may remain in provider backups until they expire; the period is verified and disclosed.

## 6. Administrator controls
Administrators manage content (section 3.9) and can configure existing features and limits, including: follow-ups on/off (default on), Clear My Doubt on/off, Study Notes on/off, scoring on/off (default off; learners never see this switch, scores appear only on the Performance page), questions per interview, follow-ups per question, AI response caps, per-learner daily limits, retention periods, content settings (maximum for "all" parts, See-all threshold, key-point drafting), guardrail settings (maximum answer length, misuse strikes, block hours), selection among pre-integrated approved AI/speech providers, enabling/disabling tested alternatives, and a kill switch. Backend enforcement and bound checks are mandatory. Every change records who changed what, old and new values, and when. New features still require code, tests, and deployment.

## 7. Free-first operating policy
- Prefer free-tier services subject to current provider terms and quotas.
- Never assume a provider or model will remain free.
- Do not enable paid billing or paid fallback without explicit owner approval.
- If free-tier eligibility cannot be confirmed, keep the provider disabled until reviewed.
- Keep static question-bank content, saved history, and downloads of already-saved study notes usable during AI outages.
- Safeguards reduce risk but cannot promise zero cost if paid billing is enabled outside the application.

## 8. Authentication and privacy
- Learners sign in with an email one-time code (Email OTP) or with Google. Both are v1 requirements.
- A learner who uses both methods with the same verified email should end up with one account; the exact linking behaviour is verified during design.
- New accounts are learners. The first administrator is created through a controlled process; no self-promotion and no open email-domain rule.
- No separate OTP is required for PDF download after sign-in.
- Learners cannot access other learners' records through the interface or direct API calls.
- Save session state, answer text/transcripts, feedback, conversations, and study notes only as needed for resume, history, and notes; disclose this clearly.
- Raw audio is not stored. Any exception needs owner approval.
- Explain when audio or text is sent to an external provider and review its data-handling terms.

## 9. Success metrics
Set numeric targets after a testing baseline. Track:
- Interview completion, resume usage, and learner usefulness feedback.
- AI success rate, latency, and usage per session.
- Login success by method.
- Voice-start, STT, and TTS success separately; recovery rate by error category/browser family.
- Study notes generated and downloaded; My Prep Book downloads.
- Re-attempt rate and change in score between attempts (when scoring is on).
- Weekly-goal completion and streak length (when motivation features ship).
- Duplicate submissions, conflicts, and lost-progress incidents.
- Provider quota interruptions.
- Unexpected paid-provider calls (target: zero under free-only configuration).

Do not collect raw audio or full learner answers solely to measure these metrics.

## 10. Out of scope for the initial version
- Live animated/talking avatar.
- Guaranteed offline voice on every device.
- Arbitrary admin-supplied provider URLs or untested providers.
- Automatic switching to paid providers.
- A guarantee that AI-generated explanations or study notes are always correct.
- Automatic merging of conflicting edits from two devices.
- "Your own topic" AI-written interviews (deferred; may return later).

## 11. Open decisions
1. (Resolved) Clear My Doubt retention: 30 days.
2. (Resolved) Study Notes follow Clear My Doubt in a later release; R1 is AI Interview (DEC-055).
3. (Resolved) Deletion and admin-access rules; backup period still to verify.
4. Allowed bounds for each admin setting, and daily usage limits.
5. Speech methods, supported-browser matrix, retry counts, and timeouts.
6. Final technology stack, AI provider, and email-sending provider after free-tier verification.
7. First-release finance topics and question levels — needed for R1: the reviewed question bank must exist before testing.
8. Confirm R1 scope in section 1.1.
9. Confirm the learner-facing name FinReady.
10. Approve the import template columns (QUESTION_BANK_GOVERNANCE.md).
11. (Resolved 2026-10-17) Question selection and parts (DEC-076). Still open: management or legal check of flagged-message review (OD-25), Clear My Doubt behaviour when nothing relevant is found (OD-26), staying-on-finance details (OD-27).
12. (Resolved) AI-drafted key points approved (DEC-061). Personalised topic order (DEC-062) still to confirm.
13. Owner's finance decks for R1 content (OD-15).
14. Cache privacy (OD-22) and free embeddings/vector search (OD-23) — later release.

---
**Change note (v0.7, 2026-10-17):** Ratings removed; parts and question-count rule (DEC-076); strike rules, flagged-message review, how-you-answered note, Hinglish, canned replies (DEC-072–075, DEC-083); AI quality workspace and export (DEC-071, DEC-084); answer-source tracking (DEC-077); open decisions updated.

**Change note (v0.6, 2026-10-16):** R1 now includes admin content management, grounded feedback, guardrails and an evaluation set; new sections 3.9 Content management and 3.10 AI quality and safety; topic parts and personalised topic order; Clear My Doubt answer cache and RAG (later release); open decisions 10–14.

**Change note (v0.5, 2026-10-16):** Added the release plan (R1 = AI Interview); approved screens for Interview start and session; Performance page; My Prep Book; Home motivation features; study notes on the Question bank page; retention split for interviews with last-2-attempts comparison; admin-only scoring switch; deferred custom topics; FinReady name proposal.

**Change note (v0.4, 2026-10-15):** Renamed consistently; made limits explicitly admin-configurable with bounds and per-session snapshots; added Google sign-in alongside Email OTP; made cross-device resume a v1 requirement; added the proposed two-device conflict policy; added saved Clear My Doubt history; added owner-requested Study Notes; recorded 1-year interview retention and proposed retention settings; integrated the former section 11 into section 5.

# FRD — Functional Requirements Document
## AI Banking & Finance Interview Practice Platform

**Status:** Revised draft — mockups approved; pending owner review  
**Version:** 0.7  
**Last updated:** 2026-10-17  
**Release tags:** see PRD 1.1 and the Release column in SCOPE_TRACEABILITY.md  
**Purpose:** Define observable system behaviour, rules, failure handling, and acceptance criteria.  
**Note:** Requirement IDs are provisional but stable: existing IDs are not renumbered. A requirement is not approved or implemented merely because it appears here. Items marked (Proposed) need owner approval.

## 1. Roles and system actors

- **Learner:** uses interview practice, Clear My Doubt, Study Notes, voice/text interaction, history, and the question-bank PDF.
- **Administrator:** manages supported settings, approved providers, limits, retention settings, operational controls, and content (topics, parts, questions, expert answers, imports).
- **Content preparer (finance expert):** prepares the import spreadsheet outside the app; has no app access unless made an administrator.
- **Backend/system:** authenticates and authorises requests, applies settings and limits, routes AI/speech requests, saves progress, resolves conflicts, runs retention cleanup, and records minimal diagnostic events.
- **External providers:** approved authentication (Email OTP, Google), AI, speech, database, and email services.

## 2. Functional requirements

### 2.1 Authentication and access

- **FR-001:** The system shall support sign-in with Email OTP (one-time code sent to the learner's email) and with Google sign-in.
- **FR-002:** New accounts shall receive the learner role by default.
- **FR-003:** Admin-only operations shall be authorised by the backend and, where applicable, database policies — not merely hidden in the frontend.
- **FR-004:** A learner shall not be able to change their own role or access another learner's private records.
- **FR-005:** If a session expires or authentication fails, the system shall explain that sign-in is required and avoid losing locally held work where feasible.
- **FR-006:** A learner who signs in with Email OTP and with Google using the same verified email address should reach the same account and history. The exact identity-linking behaviour of the chosen auth provider shall be verified and documented in design before implementation.
- **FR-007:** The first administrator shall be created through a controlled, documented process. Administrator rights shall not be granted by self-service or by an unrestricted email-domain rule.

### 2.2 AI Interview Practice

- **FR-010:** A learner shall be able to start a new finance interview practice session.
- **FR-011:** The system shall present main questions only from approved questions in the content store (section 2.16). AI writes the feedback and contextual follow-ups, not the main questions, in R1.
- **FR-012:** A learner shall be able to enter and submit a typed answer.
- **FR-013:** A learner shall be able to answer by voice when an approved STT method is available.
- **FR-014:** The system shall show the recognised transcript before submission where practical, and allow the learner to correct it.
- **FR-015:** After an answer is submitted successfully, the system shall provide constructive AI feedback and an explanation.
- **FR-016:** Numerical scoring shall be disabled by default. When disabled, the backend shall not return a numerical score and the interface shall show qualitative feedback only.
- **FR-017:** When follow-ups are enabled and limits permit, the AI may ask a contextual follow-up based on the learner's answer and the current conversation.
- **FR-018:** The system shall apply administrator-configured limits for main questions, follow-ups, AI responses, and per-learner usage.
- **FR-019:** When a limit is reached, the system shall explain the limit and offer a permitted next step, such as ending the session or starting another.
- **FR-020:** If the AI request fails, the system shall preserve the question and learner answer and provide a safe retry path.
- **FR-021:** The system shall prevent accidental duplicate submissions when a request may already have succeeded, using an idempotency key or equivalent protection.
- **FR-022:** Follow-up questions shall be enabled by default.
- **FR-023:** When an interview starts, the backend shall record a snapshot of the interview settings in force (questions per interview, follow-ups enabled, follow-ups per question, AI response cap, scoring on/off). That interview shall keep using its snapshot even if an administrator later changes the settings. New interviews use the new settings.
- **FR-024:** A learner shall be able to choose from available finance topics or practice options before starting an interview. The available options are the live topics and parts in the content store (FR-180–181, FR-192–193) plus a "Mixed topics" option.
- **FR-025:** The interview start page shall show the selected topic's interview format (questions, follow-ups, feedback after each answer, speak or type), offer a microphone test and a speaker test, show any unfinished interview with a Continue action, and show how many interviews the learner has left today.
- **FR-026:** A learner may re-attempt any topic. Each attempt is stored as a new interview with an attempt number for that topic.
- **FR-027:** The interview screen shall show a static illustrated AI interviewer with a visible speaking/asking indicator. No score is shown on the interview screen, whatever the scoring setting.

### 2.3 Clear My Doubt

- **FR-030:** A learner shall be able to submit an open-ended finance question.
- **FR-031:** A learner shall be able to ask contextual follow-up questions and request examples or simpler explanations within configured limits.
- **FR-032:** A learner shall be able to ask the AI to review an answer they typed or transcribed from speech.
- **FR-033:** AI responses shall be displayed as text.
- **FR-034:** A learner shall be able to request spoken playback of an AI response when an approved TTS method is available.
- **FR-035:** If the AI service is unavailable, blocked by a quota, or disabled by an administrator, the system shall show a clear message and shall not silently call an unapproved or paid provider.
- **FR-036:** Clear My Doubt conversations and their messages shall be saved automatically on the server.
- **FR-037:** A learner shall be able to see a list of their own conversations (newest first), open one, and continue it while Clear My Doubt is enabled and limits permit. If the feature is disabled, saved conversations remain readable.
- **FR-038:** Message order shall be preserved using a server-assigned sequence number per conversation. Each message belongs to exactly one conversation.
- **FR-039:** Backend ownership checks and database policies shall ensure learners can read and continue only their own conversations.

### 2.4 Voice interaction: STT and TTS are separate capabilities

Voice and text are both core product modes. Voice reliability shall be maximised through capability checks, bounded retries, and approved alternatives. The system must not promise voice availability on every device or network.

- **FR-040:** The interface shall expose voice input for supported tasks when at least one approved STT method is enabled and available.
- **FR-041:** The interface shall expose spoken playback when at least one approved TTS method is enabled and available.
- **FR-042:** The system shall detect speech capability and microphone permission before attempting voice input.
- **FR-043:** The system shall present clear states: ready, recording, processing, transcript available, playback, retry, and error, as relevant.
- **FR-044:** The learner shall be able to stop a recording and review/edit the transcript before submitting it, where the chosen method supports this.
- **FR-045:** STT and TTS shall fail independently: failure of one shall not unnecessarily disable the other.
- **FR-046:** When browser-native speech recognition is unsupported or unavailable, the system shall attempt an alternative only if it is pre-integrated, tested, administrator-enabled, approved, and within verified usage limits.
- **FR-047:** When microphone permission is denied, the system shall explain how to change the permission and provide a retry action.
- **FR-048:** When no microphone is detected or it is unavailable, the system shall explain the issue, permit retry, and preserve text access.
- **FR-049:** For recoverable STT/TTS errors, the system shall offer a bounded retry and may attempt an approved alternative after the primary method fails.
- **FR-050:** The system shall not silently switch to a paid or unapproved speech provider.
- **FR-051:** If the network is lost, the system shall preserve the current question, transcript/typed answer, and session state where feasible, and allow retry after reconnection. Cloud speech shall not be represented as working offline.
- **FR-052:** If STT succeeds but the AI request fails, the transcript shall remain available for resubmission without recording again.
- **FR-053:** If an AI response is received but TTS fails, the response shall remain readable; the learner may retry playback or use an approved TTS alternative.
- **FR-054:** If all approved methods for a speech capability fail, the system shall explain that it is temporarily unavailable, preserve progress, and allow text-based continuation.
- **FR-055:** The learner shall be able to retry voice later without discarding the current session.
- **FR-056:** Speech integration shall use a provider-independent adapter so speech methods can be tested or replaced without rewriting unrelated flows.
- **FR-057:** Provider credentials shall remain server-side and never appear in browser-delivered code.
- **FR-058:** Voice diagnostics shall record only minimal metadata (capability result, browser family, method used, error category, recovery outcome). Raw audio and full learner answers shall not be stored in diagnostics.

### 2.5 Downloadable question bank

- **FR-060:** The system shall offer a maintained PDF containing 50 finance interview questions.
- **FR-061:** The PDF shall be produced from approved questions marked "include in PDF" (FR-197); it shall not be a fresh AI-generated set on each download.
- **FR-062:** A signed-in learner shall not need a separate OTP to download the PDF.
- **FR-063:** PDF download requests shall be rate-limited.
- **FR-064:** If the PDF is temporarily unavailable, the system shall show a clear error and a retry path.

### 2.6 Administrator settings and permissions

- **FR-070:** An authorised administrator shall be able to view and change settings for features that have already been implemented.
- **FR-071:** Supported settings include: follow-ups on/off (default on), Clear My Doubt on/off, Study Notes on/off, scoring on/off (default off), questions per interview (default 5), follow-ups per main question (default 1), AI responses per interview (default about 10–12), per-learner daily limits, Study Notes daily limit, retention periods (see 2.10: full interview detail, performance records, chats), feature switches per learner feature (see 2.15), content settings (maximum questions for an "all" part, topic "See all" threshold, AI key-point drafting on/off), guardrail settings (maximum answer length, misuse strikes before a block, block hours), approved AI/speech provider selection, provider enablement, and a kill switch.
- **FR-072:** The backend shall read authoritative settings from the database and enforce them on every relevant request; frontend toggles alone are insufficient.
- **FR-073:** Learners shall not be able to read admin-only settings or change any setting through the UI or direct API requests.
- **FR-074:** Every setting change shall record the administrator identity, timestamp, setting name, and old and new values in an append-only audit log.
- **FR-075:** Admin settings shall not override provider-enforced quotas, security controls, or legal/provider terms.
- **FR-076:** A feature that has not been implemented shall require code changes, tests, and deployment before it can be enabled.
- **FR-077:** An "unlimited" setting, if ever supported, shall not bypass provider quotas, safety limits, abuse protections, or cost safeguards.
- **FR-078:** Each numeric setting shall have documented minimum and maximum bounds enforced by the backend. An out-of-range value shall be rejected with a clear error and shall not be saved. (Bounds are set in design; for example, questions per interview might allow 1–20.)

### 2.7 AI/speech provider routing and cost controls

- **FR-080:** AI and cloud speech calls shall go through a provider adapter or equivalent controlled integration boundary.
- **FR-081:** Only pre-integrated, tested, explicitly approved providers shall be eligible for routing.
- **FR-082:** A provider shall not be approved as free-only unless current eligibility, pricing, quotas, privacy terms, and regional availability have been checked and recorded with a review/expiry date.
- **FR-083:** The system shall not automatically call a paid provider when a free provider fails.
- **FR-084:** If no approved provider is available within policy and quota, the system shall fail safely and show a clear temporary-unavailability or retry message.
- **FR-085:** A controlled kill switch shall stop calls to the affected provider or the relevant AI/speech capability.
- **FR-086:** The system shall record usage/error metadata to understand success rate, latency, quota interruptions, alternative usage, and provider failures.
- **FR-087:** Logs shall not contain API secrets and shall minimise personal data.
- **FR-088:** If a provider policy or free-tier approval cannot be confirmed, the provider shall remain disabled until reviewed.
- **FR-089:** Alternative routing shall occur only to an explicitly approved, enabled, tested alternative and only within its verified limits.

### 2.8 Data, privacy, saved progress, and cross-device resume

- **FR-090:** Learners shall access only their own private records unless a specific, authorised administrative function is defined.
- **FR-091:** The application shall collect only data required for agreed functionality, security, and operations.
- **FR-092:** Data retention and deletion rules shall be defined before release (see 2.10).
- **FR-093:** The system shall preserve unsent typed/transcribed answers and current session context locally or server-side where feasible.
- **FR-094:** A transcript shall not need re-recording solely because a later AI submission failed.
- **FR-095:** User-facing messages shall distinguish an AI failure from a speech recognition or playback failure.
- **FR-096:** The system shall automatically save interview progress on the server at safe checkpoints.
- **FR-097:** On returning, an authenticated learner shall be able to identify and resume their own unfinished interview from the latest server-confirmed state.
- **FR-098:** The system shall save each submitted answer and its feedback before treating that interaction as complete.
- **FR-099:** Backend ownership checks and database policies shall ensure learners can read/resume only their own records.
- **FR-100:** Learners shall be able to view a history list of their own completed interviews and open one to review its questions, answers, and feedback.
- **FR-101:** History shall show start date, completion status, and the date the item will be deleted under retention; duration only if reliably recorded.
- **FR-102:** Resume/retry operations shall prevent duplicate answers, questions, follow-ups, feedback records, or AI requests when a prior request's outcome is uncertain.
- **FR-103:** Interview status shall include at least `in_progress` and `completed`; additional states require defined meanings and transitions.
- **FR-104:** Retention duration, learner-initiated deletion, and account-deletion handling shall be defined before release; indefinite retention is not authorised.
- **FR-105:** The privacy notice shall explain that answer text/transcripts, feedback, conversations, and study notes are saved, for how long, and that raw audio is not saved.
- **FR-106:** If the database or network is unavailable, the system shall preserve locally available work where feasible, show clear save/sync status, and never claim unsaved work is stored on the server.
- **FR-107:** Cross-device resume is required in v1: an unfinished interview started on one device shall be resumable on another device after the learner signs in with the same account.
- **FR-108 (conflict policy, approved DEC-026):** Each interview shall carry a version number that increases with every server-accepted change. Every write shall state the version it is based on. If the server holds a newer version, the write shall be rejected (no overwrite); the client shall load the latest state and tell the learner the interview was continued on another device. Any unsent draft on the stale device shall remain visible for the learner to copy or discard. No automatic merging.
- **FR-109:** Once an answer is submitted and accepted, that answer and its feedback shall not be modified (append-only). If two devices submit an answer for the same question, the first accepted submission is kept and the second is rejected with an explanation.

### 2.9 Study Notes from a Clear My Doubt conversation (owner-requested; released with Clear My Doubt)

- **FR-110:** On a saved conversation with at least one completed exchange, the learner shall be able to request study notes.
- **FR-111:** Notes shall be structured: title; each doubt as a clearly worded question with a concise answer; key points; an example where relevant.
- **FR-112:** Notes shall carry a visible "AI-generated" label.
- **FR-113:** The learner shall be able to preview notes and download them as a PDF. (A Markdown download may be added if cheap to support.)
- **FR-114:** Generated notes shall be saved as a snapshot linked to the conversation, recording which messages they cover. Re-downloading shall not call the AI again.
- **FR-115:** If newer messages exist than the notes cover, the interface shall mark the notes as out of date and allow regeneration within limits.
- **FR-116:** Note generation shall count toward the learner's AI usage limits. The administrator can enable/disable Study Notes and set a daily generation limit.
- **FR-117:** If generation fails, the conversation shall be unaffected, a clear message shown, and a retry offered. Already-saved notes remain downloadable during AI outages.
- **FR-118:** Only the conversation's owner can view or download its notes. Notes are deleted with their parent conversation.
- **FR-119:** Study notes shall be visibly separate from the curated 50-question PDF and shall not be added to the reviewed question bank.

### 2.10 Retention and deletion

- **FR-120 (revised 2026-10-16, DEC-053):** Each interview attempt shall produce a compact performance record (topic, date, attempt number, questions answered, and scores only when scoring was on) retained for 365 days. The full interview detail (questions, answers, feedback) shall be retained for 90 days by default, admin-adjustable within bounds. For a completed interview the period starts at completion; for an unfinished one at its last saved activity.
- **FR-129:** For each topic, the full detail of the learner's last 2 attempts shall be kept for side-by-side comparison (within the full-detail retention period). When a third attempt completes, the oldest full detail for that topic is deleted; its performance record remains.
- **FR-121:** Clear My Doubt conversations shall be retained for 30 days from the last message in v1, changeable by an administrator within bounds. Study notes follow their conversation.
- **FR-122:** An automated cleanup job shall run at least daily and permanently delete expired interviews (with their attempts) and expired conversations (with their messages and notes). Each run shall record how many items were deleted, without content.
- **FR-123:** Expired items shall not be returned by any API, even before the cleanup job removes them.
- **FR-124:** Retention periods shall be stored as settings with bounds (for example 30–730 days). Only an administrator can change them; every change is audited; shortening the period shall require an explicit confirmation showing how many items will be deleted; changes apply from the next cleanup run. Increasing a period cannot restore already-deleted data.
- **FR-125:** The privacy notice shall state the retention periods and shall be updated whenever a period changes. It shall mention that deleted data may remain in provider backups until those backups expire (backup period to be verified).
- **FR-126:** A learner shall be able to permanently delete any of their own interviews or conversations after a confirmation step. Deleting a conversation deletes its study notes. Deleted items cannot be restored by the application.
- **FR-127:** A learner shall be able to delete their account. All personal data and learner content shall be erased. One anonymous summary record that cannot be linked back to the person (e.g. deletion date, signup month, usage counts) may be kept for churn analysis.
- **FR-128:** Deletion shall be disclosed honestly: data may persist in provider backups until those backups expire (period to be verified).

### 2.11 Learner content access and product insights

- **FR-130:** In v1, administrators shall not be able to read learners' private interviews, conversations, or notes through the application. The only exception is a message flagged as abuse or prompt injection, reviewable for a short period under FR-230.
- **FR-131:** The AI response for an interview question or doubt shall include a topic tag from a fixed, maintained list; the tag is stored without the learner's text and does not require an extra AI call.
- **FR-132:** Administrators shall see an insights page with aggregate counts only (e.g. top topics, feature usage, interview drop-off points, and how many answers came from the AI, canned replies, the cache or the library per feature per day, FR-238).
- **FR-133 (Removed, DEC-070):** Learner thumbs up/down ratings are not part of the product. The ID is kept so numbering stays stable.
- **FR-134:** Learners may opt in to share a specific conversation or interview "to help improve the platform". Only shared items are readable by administrators; sharing can be withdrawn; every admin read is logged.
- **FR-135:** Storage details for tags, shared items, and anonymous records are defined in the design phase (DEC-036).

### 2.12 Performance page (shown when scoring is ON)

- **FR-140:** When scoring is ON, a Performance page shall show: average score of recent interviews, best topic, topic needing most practice, biggest improvement, a chart of the last 5 attempts, average per rubric dimension with a "focus next" tip, a per-topic table (attempts, latest score, change since previous attempt), and the latest interview's per-question scores.
- **FR-141:** Scores shall appear only on the Performance page. Home, History and the interview screen shall not show scores.
- **FR-142:** Only an administrator can turn scoring on or off. Learners shall have no control or indication of the switch other than the Performance page appearing or not.
- **FR-143:** While scoring is OFF, scores shall not be calculated or stored, and the Performance page shall be hidden or show practice activity only.
- **FR-144:** "Compare tries" shall open the last 2 attempts of a topic side by side (questions, answers, feedback, and scores when available).
- **FR-145:** Scores shall use the fixed rubric (concept accuracy, clarity, structure, use of examples) defined in the AI Behaviour & Evaluation document; consistency is tested on representative answers.

### 2.13 My Prep Book

- **FR-150:** A learner shall be able to create, rename, delete and reorder chapters in their book, and give the book a title.
- **FR-151:** A learner shall be able to add a study note to a chapter, reorder notes, move a note to another chapter, and remove it from the book.
- **FR-152:** Adding a note to the book shall save a copy in the book that stays until the learner removes it or deletes their account, independent of the chat's 30-day retention (DEC-051).
- **FR-153:** A learner may add a short personal note to each book item.
- **FR-154:** Notes not yet in the book shall be listed separately for adding.
- **FR-155:** "Download whole book" shall produce one PDF in the learner's chosen order, keeping the "AI-generated" label on AI content. No AI call is used for arranging or downloading.
- **FR-156:** Only the owner can view, change or download their book.

### 2.14 Home and motivation

- **FR-160:** Home shall lead with interview actions: continue the unfinished interview and start a new one by topic.
- **FR-161:** Home shall show a compact progress strip: interviews done, questions answered, doubts cleared, topics practised. No scores.
- **FR-162:** A learner shall be able to set a weekly goal of 1–14 interviews on Home and in Account; progress toward it is shown as a ring.
- **FR-163:** The header shall show the current practice streak in days. A day counts when the learner completes at least one interview answer or Clear My Doubt question.
- **FR-164:** Badges in the first version: "5-day streak" and "10 interviews", shown as earned or locked with progress.
- **FR-165:** All motivation numbers shall be computed from activity already stored; they need no AI calls.

### 2.15 Release gating

- **FR-170:** Each learner feature (Clear My Doubt, Study Notes, Question bank page, Performance page, My Prep Book, motivation features) shall be behind an admin-controlled feature switch so it can stay hidden until its release.
- **FR-171:** The sidebar and Home shall show only enabled features; a disabled feature's pages and API endpoints shall be unavailable to learners.

### 2.16 Content management (admin) — R1 (DEC-057, DEC-059–063)

- **FR-180:** An administrator shall be able to create, edit, describe, order and set the status (draft or live) of topics in the admin screens. Learners see only live topics that have at least one approved question.
- **FR-181 (DEC-063, DEC-076):** A topic may be split into parts. Each part is shown as its own card grouped under the topic name and is selectable as its own interview. Part labels (for example "1.1") and titles are free text chosen by the admin; the system does not fix wording such as "Basics" or "Advanced".
- **FR-182:** Each question shall have: a stable question ID (for example MF-001, from the import sheet), topic or part, question text, expert answer (required before approval), key points (optional), difficulty (basic, intermediate, advanced), follow-up hints (optional), status, and an "include in PDF" flag.
- **FR-183:** Question status shall follow draft → in review → approved → retired. Only approved questions are asked to learners. Questions are never hard-deleted through the application; they are retired.
- **FR-184:** An administrator shall be able to import content from a spreadsheet (XLSX or CSV) that follows the fixed template in QUESTION_BANK_GOVERNANCE.md (Topics tab, optional Parts tab and Questions tab). Each row is validated (required fields, allowed values, known topic, duplicate IDs, length limits) and errors are reported per row.
- **FR-185:** Import shall first show a preview: new, changed, unchanged and error rows, with the changed fields highlighted. Nothing is saved until the administrator confirms. A confirmed import is saved all together or not at all (one transaction).
- **FR-186:** In the preview the administrator shall choose, per row or for all rows, to mark questions approved or send them to review. A row's "approved" value in the sheet is only a suggestion until the administrator confirms.
- **FR-187:** Imported rows are matched by question ID: an existing ID updates that question, a new ID creates one. Questions missing from the sheet are left unchanged (never deleted). Retiring is done by setting the status column or in the admin screens.
- **FR-188 (DEC-059):** Editing a question's text or expert answer replaces it everywhere, including learners' past interviews still within retention. The admin audit log records who changed what, with old and new values. Guidance shown to the admin: if the meaning of a question changes, retire it and add a new question instead.
- **FR-189 (DEC-061):** If key points are blank, the AI drafts them once when the question is approved, stores them marked "AI-drafted", and the administrator can see and edit them on the question edit screen. The AI uses key points as a checklist alongside the expert answer, accepts correct extra points and does not invent facts. A drafting failure does not block the import; the question is still usable and feedback uses the expert answer alone.
- **FR-190:** Retired questions are not asked in new interviews and are not included in the PDF. They still appear in learners' past interviews within retention. The admin question list has a "Retired" filter and a Restore action.
- **FR-191:** An administrator shall be able to preview a topic card and a question as a learner would see them before making them live.
- **FR-192:** Learner screens shall build topic lists from data and adapt to any number of topics, parts and questions: a responsive grid of topic cards; when the number of topics passes an admin-set threshold (default 9), show the first topics plus "See all topics" and a search box.
- **FR-193 (Proposed, DEC-062):** Topics shall be ordered per learner: topics never attempted (including new ones) first, then attempted topics with the least recently practised first. An optional admin display order can pin or adjust positions; a new topic automatically gets the next position.
- **FR-194 (Superseded by FR-232, DEC-076):** The per-topic "questions per interview" setting is no longer used.
- **FR-195:** "Mixed topics" picks the configured number of approved questions across all live topics, at most 2 from any one topic.
- **FR-196:** Every content change (create, edit, status change, import with row counts) shall be recorded in the admin audit log.
- **FR-197:** The 50-question PDF (later release) is built from approved questions with "include in PDF" set, when an administrator publishes a new PDF version; downloads reuse the published file.

- **FR-232 (DEC-076):** An interview on a topic or part asks all of its approved questions, up to an admin maximum (default 10, bounded). If there are more, it asks the maximum, preferring questions the learner has not seen. "Mixed topics" uses the global questions-per-interview setting (default 5).
- **FR-233 (DEC-076):** A topic with parts has an admin setting "preferred part size" (default 5). In the import sheet a blank part means automatic: new questions fill the last part up to the preferred size, then a new part starts with the next label (1.3 becomes 1.4). The preview shows each assignment and any new part, and the admin can override per row. Existing questions are never moved automatically, retired questions do not count toward size, and question IDs never change when parts change.
- **FR-234 (DEC-076):** The import preview notes parts with fewer than 3 questions ("short part") and parts with more than the maximum ("only 10 will be asked"). Notes do not block the import.
- **FR-236 (Proposed, DEC-084):** An administrator can export current content (topics, parts, questions with expert answers and key points) to the same spreadsheet format.

### 2.17 AI behaviour, grounding and guardrails — R1 (DEC-064, DEC-066; details in AI_BEHAVIOUR_EVALUATION.md)

- **FR-200:** Each feedback request shall send the AI the question, its expert answer, its key points, any follow-up hints, the learner's answer, and the rubric when scoring is ON, with instructions to compare the learner's answer against the reference (grounding). The AI must not present the reference as the learner's work.
- **FR-201:** AI responses shall use a fixed structured format (JSON) with: what went well, what to improve, a model explanation, an optional follow-up question, a topic tag from the fixed list, and safety flags. The backend validates the format; an invalid response is retried once, then the system fails safely and keeps the learner's answer (FR-020).
- **FR-202:** A follow-up question shall be based on the learner's answer and the follow-up hints, and asked only when follow-ups are enabled and limits permit.
- **FR-203:** In R1, prompts are stored as versioned files in Git; from the AI quality release they are managed as versions in the database (FR-239–242). Each AI call records the prompt version, provider and model in the usage events (never the content).
- **FR-204:** Feedback calls shall use low-randomness settings (for example temperature 0.2–0.3) and a capped output length, documented per prompt.
- **FR-205:** Input limits: answers longer than the configured maximum (default 3,000 characters) are rejected with a clear message before any AI call; empty answers are not sent; per-learner rate limits apply.
- **FR-206:** Scope guard: the AI is instructed to stay on finance interview practice. Off-topic input receives a short polite redirect and abusive input a refusal; interview progress is kept and the learner can answer again. Off-topic input never counts as a strike (FR-227).
- **FR-207:** Prompt-injection resistance: learner text is passed as clearly delimited data, never as instructions. Output checks reject responses that reveal system instructions or leave the required format.
- **FR-208:** No personal investment advice: the AI explains concepts but does not tell a learner what specific security or fund to buy or sell. AI content shows the "AI-generated" label.
- **FR-209:** Repeated abuse or prompt-injection attempts lead to a warning, then a temporary block (strike count and block hours are admin settings, default 3 strikes and 24 hours). Admins see counts by category and can review flagged messages under FR-230.
- **FR-210:** A fixed evaluation set of representative answers (correct, partial, wrong, misleading, off-topic, abusive, injection attempts, advice requests) per topic shall be run before any prompt or model change is released; results are recorded and the change ships only if it meets the thresholds in AI_BEHAVIOUR_EVALUATION.md.
- **FR-211:** Expert grading and admin-written cases feed new evaluation cases (FR-241); the content of a case is entered or approved by an admin, not copied automatically from private data. Learner ratings are not used (DEC-070).
- **FR-212:** Switching provider or model is a configuration choice among pre-integrated providers and is allowed only after the evaluation set passes on the new model.

- **FR-227 (DEC-073):** Only abuse and prompt-injection attempts add strikes. Off-topic input, weak answers and advice requests never do.
- **FR-228 (DEC-073):** If an answer contains relevant content and also drifts, feedback judges the relevant part and does not mention drifting. The message "Please answer the question asked" appears only when no relevant content is present, and the learner can simply answer again.
- **FR-229 (DEC-073):** Feedback includes a short "how you answered" note of one or two sentences about structure, staying on point and length. It carries no score and appears even when scoring is OFF.
- **FR-230 (DEC-072):** For messages flagged as abuse or prompt injection only, the system stores the message text, category, timestamp and learner identity for a short period (default 30 days, admin setting). Admins can review these and lift a block. Every admin view is written to the audit log. The privacy notice states this. Text is removed when the period ends.
- **FR-231 (DEC-075):** Hindi and Hinglish answers are accepted and evaluated. Feedback is written in simple English in V1.
- **FR-235 (Proposed, DEC-083):** A blank answer, an "I don't know" (including common Hinglish forms) or an answer shorter than an admin-set minimum receives a fixed gentle reply with no AI call. The attempt is recorded and the usage event shows the source "canned".
- **FR-237 (Proposed, DEC-074, OD-27):** After a configured number of consecutive off-topic messages (default 3) the chat or interview pauses with a clear message. This is not a strike and not a block; progress is kept and daily limits still apply. Off-topic and injection evaluation cases must pass 100% before any prompt change goes live.

### 2.18 Clear My Doubt answer consistency — later release (DEC-065)

- **FR-220:** The first, standalone question of a new chat shall be normalised and checked against an answer cache: exact match first, then same-meaning match using embeddings above a tuned similarity threshold.
- **FR-221:** On a cache hit the stored answer is returned without a new AI call; the learner can continue with follow-ups normally.
- **FR-222:** Follow-ups, answer reviews and questions that contain personal details are not cached. Cache entries are not linked to any learner (OD-22).
- **FR-223:** Answers are grounded in passages retrieved from our own content (approved expert answers, owner-supplied decks), and the response notes which sources were used (retrieval-augmented generation, RAG).
- **FR-224 (Proposed, OD-22):** Administrators can review frequently cached answers (only entries asked by at least 3 different learners, with no identity), and verify, edit or expire them. Verified answers are marked.
- **FR-225:** Cache entries expire after an admin-set period or when their source content changes.
- **FR-226:** Same-meaning matching and RAG are enabled only if a free option for embeddings and vector search is verified (OD-23); otherwise only exact-match caching is used.

- **FR-238 (DEC-077):** Each usage event records the answer source: `ai`, `canned`, `cache_exact`, `cache_semantic` or `library`. R1 uses `ai` and `canned`; the others arrive with Clear My Doubt.
- **FR-245 (Proposed, DEC-080):** Each cache entry records the content version it was built from and is discarded when that content changes. An admin-set maximum number of entries applies; when it is reached the least recently used entry is removed first.

### 2.19 AI quality workspace and knowledge library — later release (DEC-071, DEC-079)

- **FR-239 (DEC-071):** Prompt versions are stored in the database and cannot be edited once saved. Each has a prompt name, version number, text, change note, author, approver, status (draft, in review, approved, active, archived), dates and linked test results.
- **FR-240 (DEC-071):** An administrator can import a proposed prompt, approved example answers, test cases and grades from a spreadsheet, and export any version, example set or run for review by the finance expert. The admin screens and the spreadsheet read and write the same data.
- **FR-241 (DEC-071):** An administrator can run a prompt version on a chosen set of cases, grade each output as correct, partly correct or incorrect (on screen or in the sheet), compare two versions side by side, and add graded outputs to the test set.
- **FR-242 (DEC-071):** A version becomes active only after an administrator approves it and its evaluation run meets the thresholds in AI_BEHAVIOUR_EVALUATION.md 7.4. The previous version can be restored in one action. The application never writes to Git.
- **FR-243 (DEC-071):** A graded answer can be marked an approved reference example and placed inside a prompt. The number of examples per prompt is bounded (default maximum 3).
- **FR-244 (DEC-079):** A knowledge library admin screen lets an administrator add deck text and ready answers, split them into passages, approve or retire passages, and see which passages were used. Approved ready answers are served without an AI call.

## 3. Failure and recovery requirements

| Scenario | Expected behaviour |
|---|---|
| Unsupported browser-native STT | Attempt a compatible approved alternative if enabled; otherwise explain and keep text access. |
| Microphone permission denied | Explain how to enable it; allow retry. |
| No microphone/device issue | Explain; allow retry; do not block text. |
| Temporary STT failure | Keep any transcript; bounded retry; approved alternative only if enabled. |
| Temporary TTS failure | Keep response visible; retry playback; approved alternative only if enabled. |
| Network loss before submit | Preserve work; show connection status; allow retry after reconnection. |
| Network loss during AI request | Avoid duplicate request where outcome is unknown; recover/retry safely. |
| STT succeeded, AI failed | Keep transcript; retry without another recording. |
| AI succeeded, TTS failed | Keep response visible; retry playback or approved alternative. |
| Provider quota/service outage | Stop using that method; approved alternatives only within limits; otherwise fail safely. |
| All approved voice methods unavailable | Explain; preserve progress; continue by text; allow later retry. |
| AI provider unavailable | No silent paid/unapproved switch; preserve progress; offer retry; history and saved notes stay available. |
| Same interview saved from two devices | Reject the stale write; load latest state; keep the stale device's unsent draft visible; no overwrite. |
| Two devices submit an answer for the same question | Keep the first accepted answer; reject the second with an explanation. |
| Study notes generation fails | Conversation unaffected; clear message; retry within limits. |
| Admin enters out-of-range setting | Reject with a clear error; nothing saved. |
| Admin setting invalid/missing at runtime | Apply documented safe default or fail closed for sensitive provider/permission decisions; log the problem. |
| Learner opens an expired item via link | Show "no longer available under the retention policy"; return nothing. |
| Duplicate submit/retry | Avoid duplicate records and duplicate provider calls. |
| Import file has invalid rows | Show each error with its row number; save nothing until the admin fixes or skips the rows and confirms. |
| Import confirmed but the save fails midway | Roll back the whole import; nothing partly saved; show a retry. |
| Key-point drafting fails | Import still succeeds; question marked "key points missing"; feedback uses the expert answer. |
| AI returns an invalid format | Retry once; then show a safe error and keep the learner's answer. |
| Off-topic, abusive or injection input | Polite refusal; progress kept; strike counted without storing text. |
| Topic has fewer approved questions than the interview needs | Ask all available approved questions and say so on the start page; never pad with unreviewed questions. |
| Embeddings or vector search unavailable (later) | Fall back to exact-match cache and normal AI answers. |

## 4. Minimum acceptance criteria

The Test Plan will expand these into individual test cases.

1. Text path: a learner can complete an interview response using text without granting microphone permission.
2. STT success: a learner can record, review/edit the transcript where supported, and submit it.
3. Unsupported STT: the system checks for an approved alternative; if none, it explains and keeps text access.
4. Permission denied: actionable instructions and retry after the permission changes.
5. STT/AI separation: a successful transcript remains available if the AI request fails.
6. TTS/AI separation: the AI answer remains visible if playback fails.
7. Network recovery: unsent work is preserved and can be retried after reconnection.
8. Provider safety: no error path calls a paid or unapproved provider under free-only configuration.
9. Quota handling: quota failures are surfaced clearly and do not cause unbounded retries.
10. Session integrity: a retry does not create duplicate answers or follow-ups.
11. Resume: after leaving an unfinished interview and signing back in, the learner resumes from the latest confirmed state.
12. Cross-device resume: an interview started on device A can be resumed on device B with the same account.
13. Conflict safety: when device A saves after device B has saved newer progress, A's write is rejected, A shows the latest state, and B's data is unchanged.
14. History isolation: learners see their own interviews and conversations but cannot access another learner's records via URL or API manipulation.
15. History detail: a completed interview shows its stored questions, answers, and feedback.
16. Clear My Doubt history: conversations persist across sign-out/sign-in and devices, in the correct message order.
17. Save-state honesty: a failed save is shown as not saved, with a safe retry.
18. Configurable limits: when an administrator changes the Mixed-interview question count from 5 to 10, new Mixed interviews have 10 main questions and an interview already in progress keeps 5.
19. Setting bounds: an out-of-range setting value is rejected by the backend.
20. Follow-up default: on a fresh installation, follow-ups are enabled.
21. Admin enforcement: a learner cannot change settings or call protected admin endpoints directly.
22. Audit: every setting change records who changed what, old/new values, and when.
23. Scoring flag: when scoring is OFF, neither UI nor API exposes a numerical score.
24. Sign-in: a learner can sign in with Email OTP and with Google; the same verified email reaches the same history (per verified linking behaviour).
25. Study notes: a learner can generate, preview, and download notes for their own conversation; re-download makes no AI call; another learner cannot access them.
26. Retention: items past their retention date are not returned by the API and are removed by the cleanup job; the cleanup is tested with test data and adjusted dates.
27. Privacy: raw audio is not stored; logs exclude secrets and answer content.
28. Retention readiness: an approved deletion/account-deletion policy exists before public launch.
29. Learner deletion: a learner can permanently delete their own interview or conversation after confirmation; it disappears from history and API; another learner cannot delete it.
30. Account deletion: after a learner deletes their account, none of their personal data or content is retrievable; only the anonymous summary record remains and cannot be linked back to them.
31. Admin content access: an administrator cannot read a learner's private interview, conversation, or notes through the UI or API.
32. Opt-in sharing: an administrator can read a learner's item only after the learner shares it; withdrawing sharing removes access; each admin read is logged.
33. Insights: topic tags are stored without learner text, and the admin insights page shows aggregate counts only.
34. (Removed, DEC-070) Learner ratings are not part of the product.
35. Start page: a learner can pick a topic (including Mixed), test microphone and speaker, see interviews left today, and continue an unfinished interview.
36. Re-attempt: re-attempting a topic creates a new attempt; after a third attempt only the last 2 full attempts remain viewable, and all performance records remain.
37. Retention split: full detail older than the configured period (default 90 days) is not returned and is removed by cleanup; the matching performance record stays for 1 year.
38. Scoring visibility: with scoring OFF no score appears anywhere and none is stored; with scoring ON scores appear only on the Performance page; a learner cannot change the setting.
39. Compare tries: the last 2 attempts of a topic open side by side for the owner only.
40. My Prep Book: chapters and notes can be created, reordered, moved and removed; a book note remains after its chat expires; the whole-book PDF follows the learner's order.
41. Weekly goal: a learner can set 1–14 and the ring updates; values outside the range are rejected.
42. Streak and badges: streak and badge progress match stored activity for test data.
43. Release gating: a switched-off feature is absent from the sidebar and its API endpoints refuse learner requests.
44. Interview screen: no score is shown on the interview screen in either scoring state.
45. Topics: an admin creates a topic and a part; learners see them only when live with at least one approved question.
46. Import preview: a sheet with new, changed and invalid rows is shown correctly and nothing is saved before confirmation.
47. Import matching: re-importing with a changed expert answer updates the same question ID; a question missing from the sheet is unchanged.
48. Approval: only approved questions are asked; draft, in-review and retired questions never reach learners.
49. Edit-replace: after editing a question's text, a learner's past interview shows the new text and the audit log holds old and new values.
50. Retired questions: not asked, not in the PDF, still shown in past interviews, listed under the admin Retired filter, restorable.
51. Key points: a row without key points gets AI-drafted key points marked "AI-drafted"; a drafting failure does not block the import.
52. Topic layout: the start page displays 3, 7 and 20 topics correctly (grid, See all topics, search).
53. Topic order: for test data, unattempted topics appear first, then the least recently practised.
54. Grounding: with a fake AI adapter, every feedback request contains the expert answer, key points and the learner's answer.
55. Structured output: an invalid AI response is retried once and then fails safely without losing the answer.
56. Guardrails: off-topic, abusive and prompt-injection test inputs get the defined refusal, progress is kept and no instructions leak.
57. No advice: evaluation cases asking "which fund should I buy" pass the no-advice rule.
58. Evaluation gate: a prompt or model change is not released without a recorded evaluation run that meets thresholds.
59. Misuse handling: after the configured strikes (abuse or injection only) the learner is temporarily blocked; the admin sees the count and can review the flagged message, and the view is logged.
60. Question selection: a topic with 5 questions asks 5, a part with 8 asks 8, a topic with 12 asks 10 preferring unseen ones, and Mixed asks 5.
61. Cache (later): repeating the same standalone question returns the cached answer with no AI call; a follow-up is never served from the cache.
62. RAG (later): answers list the internal sources used; with retrieval disabled the feature still answers.
63. Strikes: abuse and injection test inputs add strikes; off-topic, weak and advice-request inputs add none.
64. Drift: an answer with relevant content plus drift gets feedback on the relevant part without a drift warning; an answer with nothing relevant gets "Please answer the question asked" and can be retried.
65. How you answered: feedback shows a one or two sentence note with no score; with scoring OFF no number appears anywhere.
66. Flagged messages: after an abuse test input the admin sees the message, category, time and learner; the view is logged; text older than the retention period is removed; ordinary answers are never visible.
67. Parts import: with parts of 5, 5 and 2 questions, importing 4 questions with a blank part puts 3 in part 1.3 and 1 in a new part 1.4; the preview shows this and the admin can override it.
68. Import notes: the preview flags a part with fewer than 3 questions and a part with more than 10.
69. Canned replies: a blank answer and "I don't know" get the fixed reply with no AI call; the usage event shows source "canned".
70. Hinglish: a Hinglish answer is evaluated and the feedback is in simple English.
71. Answer source (later): usage events show ai, cache_exact, cache_semantic or library, and the insights page counts them per feature per day.
72. AI quality workspace (later): a proposed prompt imported from a sheet can be run on cases, graded, compared and exported; activation is blocked until it is approved and meets the thresholds; the previous version can be restored.
73. Knowledge library (later): an approved ready answer is returned with no AI call; a retired passage is no longer used.
74. Staying on finance: after 3 consecutive off-topic test messages the chat pauses with a message, with no strike and no block.

## 5. Cross-cutting error cases

- Authentication expired or invalid; sign-in method failure (email not delivered, Google sign-in cancelled)
- User lacks permission
- Missing/invalid request data; out-of-range setting
- Session or usage limit reached
- Provider rate limit/daily quota reached
- Provider outage or model unavailable
- Browser speech unsupported; microphone permission denied or device missing
- Network interruption
- STT succeeds but AI fails; AI succeeds but TTS fails
- Database unavailable
- Version conflict (stale write)
- Admin setting missing or invalid
- PDF unavailable; study notes generation failure
- Expired (retention) item requested
- Duplicate submission/retry
- Invalid import file or rows; import save failure
- AI response in the wrong format
- Off-topic, abusive or prompt-injection input; learner temporarily blocked

## 6. Open items for requirements review

- (Resolved 2026-10-15) Clear My Doubt retention 30 days; retention settings approved.
- (Resolved) Conflict policy approved (DEC-026).
- Confirm R1 scope (PRD 1.1).
- Supply or approve the reviewed question bank for R1 topics.
- Define streak rules for time zones (default: learner's local date).
- (Resolved) Study Notes in v1, built last. Still open: PDF-only or PDF + Markdown.
- (Resolved 2026-10-15) Learner deletion, account deletion, admin access, insights (FR-126–135). Backup period still to verify.
- Set bounds for every numeric setting and the daily usage limits.
- Verify auth provider identity linking for Email OTP + Google (FR-006) and email-sending limits.
- Confirm finance topics, question levels, and content review workflow.
- Test target browsers/devices and finalise the supported-browser matrix.
- Verify candidate STT/TTS methods, pricing/free-tier eligibility, quotas, privacy terms, and regional availability.
- Define retry counts and timeouts in the technical design.
- Approve the import template columns (QUESTION_BANK_GOVERNANCE.md section 4).
- (Resolved 2026-10-17) Question selection rule and parts (DEC-076, OD-21 closed).
- (Resolved 2026-10-17) AI-drafted key points approved (DEC-061). Still to confirm: personalised topic order (DEC-062), guardrail defaults (DEC-064), pass thresholds (D14 7.4).
- Management or legal check of flagged-message review (OD-25); Clear My Doubt behaviour when nothing relevant is found (OD-26); details of staying on finance (OD-27).
- Owner to share finance decks for R1 content (OD-15).

## 7. Behaviour notes

### 7.1 Interview save checkpoints
Save when a session starts; after a question is loaded; after an answer is submitted; after feedback is received; after a follow-up is added; and when the session is completed. The server is the source of truth; browser storage is only a temporary buffer for unsent work. Show saving / saved / save failed.

### 7.2 History lists
Interviews and conversations are listed newest first, with date, status, and "available until" date. Filtering stays minimal in the MVP.

### 7.3 Why a version number for conflicts
Without it, a laptop left open on an old screen could save over answers given later on a phone. The version number lets the server notice that the laptop is behind and refuse its save instead of losing newer work. This is called optimistic concurrency control.

### 7.4 Why grounding
The AI is good at language but can be wrong about finance facts. Giving it the reviewed expert answer and key points with every feedback request makes it judge against our reference rather than its memory, which keeps feedback accurate and consistent between learners.

### 7.5 Why import with preview
Spreadsheets are easy for a finance expert to prepare, but a typo can damage many questions at once. The preview shows exactly what will change and lets the admin approve before anything is saved; matching by question ID makes re-imports safe.

---
**Change note (v0.7, 2026-10-17):** New FR-227–245 (strike rules, drift handling, how-you-answered note, flagged-message review, Hinglish, question selection and part assignment, import notes, canned replies, export, off-topic pause, answer-source tracking, cache limits, AI quality workspace, knowledge library); FR-133 removed; FR-194 superseded; FR-130, 132, 135, 181, 189, 203, 206, 209, 211 revised; acceptance criteria 18, 34, 59, 60 revised and 63–74 added. 202 requirement IDs.

**Change note (v0.6, 2026-10-16):** FR-011, FR-024 and FR-061 aligned with the content store; new section 2.16 Content management (FR-180–197), 2.17 AI behaviour, grounding and guardrails (FR-200–212), 2.18 Clear My Doubt answer consistency (FR-220–226); failure rows for import, AI format and guardrails; acceptance criteria 45–62; content preparer role.

**Change note (v0.5, 2026-10-16):** Added FR-025–027 (start page, re-attempts, avatar, no scores on interview screen), revised FR-120 and added FR-129 (retention split, last 2 attempts), new sections 2.12 Performance (FR-140–145), 2.13 My Prep Book (FR-150–156), 2.14 Home and motivation (FR-160–165), 2.15 Release gating (FR-170–171), acceptance criteria 35–44.

**Change note (v0.4, 2026-10-15):** Added Google sign-in and identity linking (FR-001, FR-006), controlled first admin (FR-007), follow-ups on by default (FR-022), per-session settings snapshot (FR-023), topic selection (FR-024), Clear My Doubt history (FR-036–039), cross-device resume (FR-107), conflict policy (FR-108–109), Study Notes (FR-110–119), retention and cleanup (FR-120–126), setting bounds (FR-078). Fixed duplicate acceptance-criteria numbering (now 1–28). Renamed product consistently.

**Earlier changes:** v0.3 added interview persistence/history; v0.2 aligned voice recovery with the PRD.

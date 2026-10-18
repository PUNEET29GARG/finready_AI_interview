# Doubts, Answers and Open Questions Log
## AI Banking & Finance Interview Practice Platform

Record the owner's questions and short answers. Longer explanations go in the Learning Log or Teaching Document.

## Resolved / discussed

### Earlier sessions
- **Why is a backend needed?** To protect provider credentials, enforce roles and limits, call AI services safely, and coordinate database operations.
- **Does a hidden admin page provide security?** No. The backend/database must check the user's role for each protected operation.
- **Does an API key itself mean free or paid?** No. Charges depend on the provider account's billing configuration, model, quotas, and current terms.
- **Can the app promise zero cost if paid billing is enabled?** No. App limits help, but the safest design avoids enabling paid billing and blocks unapproved paid providers.
- **Will the database log every click automatically?** No. We record only the events we deliberately instrument.
- **Can a new AI provider be added by pasting an API key only?** Not usually. It must be integrated and tested first; afterwards, choosing among pre-integrated providers can be a setting.
- **Can the platform scale without rebuilding everything?** Usually yes, if components are modular; scaling still needs testing and operational work.
- **What if a browser does not support speech recognition?** Try a pre-integrated, approved alternative if enabled and within limits; otherwise explain, preserve progress, and allow text.
- **What if voice recognition works but the AI request fails?** Keep the transcript and retry the AI request without recording again.
- **What if the AI answer is ready but spoken playback fails?** Keep the answer visible as text and allow playback retry.
- **Can voice be guaranteed on every device or offline?** No. The product must make recovery clear and keep text available.
- **What happens if a learner leaves midway through an interview?** Progress is saved on the server and the learner can resume later.
- **Can learners review previous interviews?** Yes, only their own.
- **Does saving history mean saving audio?** No. Only text (answers/transcripts, feedback) is saved.

### Q-20261015-01 — Can the admin change "5 questions" to 10?
- **Answer:** Yes. 5 questions and 1 follow-up are only starting values stored as settings in the database, not hard-coded. An admin can change them from the admin page without a new release. The backend checks each value against allowed bounds (for example 1–20). A change applies to new interviews; an interview already in progress keeps the settings it started with, so it doesn't suddenly get longer halfway through.
- **Status:** Resolved — DEC-011, DEC-028 (approved), FR-023, FR-078.

### Q-20261015-02 — What did "Clear My Doubt history is open (DEC-019) but the master prompt says saved in v1" mean?
- **Answer:** Two of our documents disagreed. The older Decisions Log said "we haven't decided whether to save Clear My Doubt chats." The newer master prompt said "save them in v1 and let learners see their old chats." The owner confirmed the master prompt, so DEC-019 is closed and replaced by DEC-021: Clear My Doubt chats are saved and learners can reopen them.
- **Status:** Resolved — DEC-021.

### Q-20261015-03 — Should retention (1 year) be an admin setting?
- **Answer:** Recommended yes, with guardrails. Storing it as a setting means no code change is needed later. But shortening it deletes learners' data, and the privacy notice promises a specific period, so: allowed range (for example 30–730 days), every change audited, a confirmation that shows how many items will be deleted when shortening, and the privacy notice updated at the same time. Increasing the period cannot bring back data already deleted.
- **Status:** Resolved — DEC-029 approved (FR-124).

### Q-20261015-04 — Can learners get well-crafted Q&A notes from a doubt conversation and download them?
- **Answer:** Yes — added as Study Notes. Recommended design: a "Create study notes" button on a saved conversation. The AI rewrites the chat into clean question-and-answer notes with key points and examples, labelled AI-generated. The learner previews and downloads a PDF. Notes are saved, so re-downloading costs no extra AI request. Notes are made on request rather than automatically because the system cannot reliably know when a doubt is "finished," and automatic generation would waste the limited free AI quota.
- **Status:** Approved (DEC-031); now planned with Clear My Doubt in a later release (DEC-055).

### Q-20261015-05 — Can we have Google sign-in as well as Email OTP?
- **Answer:** Yes, both are now v1 requirements. Two things to verify during design: that the same person using both methods with the same email ends up with one account, and the email-sending limits for OTP codes on the free tier.
- **Status:** Resolved as requirement — DEC-024; verification open (OD-12, OD-13).

### Q-20261015-06 — Is the "AI-generated" label on Study Notes important?
- **Answer:** Yes. Finance facts in AI output can be wrong, learners may rely on the notes in real interviews, and the label keeps them separate from the reviewed 50-question PDF. Owner decision: the label reads "AI-generated" only.
- **Status:** Resolved — owner chose the label "AI-generated" only (FR-112).

### Q-20261015-07 — Where are Study Notes saved, given zero cost?
- **Answer:** As a small block of text (a few KB) in the same database as everything else, not as PDF files. The PDF is built in the learner's browser at download time, so no file storage and no server processing. Rough estimate: 10,000 notes at about 5 KB is about 50 MB; the exact free database limit is verified in the Free-vs-Paid step. The 30-day retention keeps it small.
- **Status:** Deferred — storage to be decided in a dedicated design discussion (DEC-036).

### Q-20261015-08 — Can we keep deleted learners' data for analysis, and does it affect zero cost?
- **Answer:** Recommended: on account deletion, erase all personal data and content, but keep one anonymous record (date deleted, signup month, how many interviews/chats they did) that is not linked to the person. This gives churn numbers without keeping private data. Keeping full content after a user asks for deletion conflicts with erasure rights under privacy law (in India, the DPDP Act, 2023; verify exact obligations before launch — not legal advice) and with learner trust. Cost impact is negligible: a few bytes per deleted account. "Learners who left" is mostly measured by inactivity (no sign-in for N days), which needs no deletion at all.
- **Status:** Resolved — DEC-034.

### Q-20261015-09 — If admins can't read learner content, how do we learn what learners ask?
- **Answer:** Four privacy-friendly ways: (1) the same AI call that answers a question also returns a topic tag from a fixed list (e.g. "mutual funds"), stored without the question text — no extra AI cost; (2) an admin page with counts: top topics, drop-off points, feature usage; (3) thumbs up/down on AI answers with an optional comment; (4) an opt-in "share this chat to help improve the platform" button — admins can read only chats learners chose to share, with access logged.
- **Status:** Resolved — DEC-035.

### Q-20261015-10 — Do we need a new docs package after every change?
- **Answer:** No. Changes are tracked in the working copy and delivered every 3–4 conversations, at milestones, or on request.
- **Status:** Resolved — DEC-032.

### Q-20261016-01 — Do notes, My Prep Book and custom topics affect database storage and AI usage?
- **Answer (estimates, to be verified in D15):** Storage is driven mainly by 1-year interview history (about 40 KB of text per interview), not by notes (about 5 KB each), the book (rearranging adds nothing) or custom topics (questions are stored inside the interview). A very active learner (8 interviews a month) adds about 4 MB a year; a third-party summary puts the Supabase free database at 500 MB (to confirm on the official pricing page), which fits roughly 100+ very active or 500+ light learners. AI: a standard interview is about 10–12 AI calls; a custom topic adds 1 call (about 10%); a study note is 1 call; arranging the book, topic tags and scoring add no extra calls. Controls: per-learner daily limits, a custom-topic daily limit, reusing generated question sets, storage alerts, the kill switch.
- **Status:** Answered with estimates; real numbers come from free-tier verification and testing. Update: the retention split (DEC-053) later cut this to about 1 MB per very active learner per year.

### Q-20261016-02 — How does Riya use an expert answer if she is an AI?
- **Answer:** Each time Riya gives feedback, the backend sends the AI the question, the expert answer, the key points and the learner's answer together, with instructions to compare them. The AI still writes its own feedback, but it judges against the reviewed answer instead of only its general knowledge. This is called grounding (reference-based evaluation). It reduces wrong or invented feedback and keeps feedback consistent between learners.
- **Status:** Resolved.

### Q-20261016-03 — Key points, improving AI, Clear My Doubt consistency, caching and RAG, prompts and tokens, guardrails, topic order, retired questions, topic parts
This entry records the full answer given on 2026-10-16. The owner has cross-questions on it; the next session starts by inviting them (see `LLM_HANDOVER_PROMPT.md` section 9).

- **03a. Where do key points come from?** From the import sheet (written by the finance expert). They are optional: if blank, the AI drafts them once when the question is approved, they are stored marked "AI-drafted", and an admin can edit them. Drafting happens once per question, not on every learner answer, so it costs one AI call per question in total. Status: proposed (DEC-061, FR-189).
- **03b. How do we improve AI responses?** Five levers, in order of impact: (1) better reference content — expert answers, key points, follow-up hints; (2) prompt revisions, each a new version in Git; (3) settings — low temperature, capped length, fixed JSON output; (4) an evaluation set of about 85 representative answers re-run before every prompt or model change, with pass thresholds; (5) learner ratings and opt-in shared chats (later) turned into new test cases. Fine-tuning is not planned: it costs money and is hard to change, while grounding plus prompts plus evals give most of the benefit free. Status: proposed (DEC-066; AI_BEHAVIOUR_EVALUATION.md).
- **03c. Can Clear My Doubt give the same answer to the same question, and save cost?** Yes, with an answer cache: the first standalone question of a chat is normalised and checked for an exact match, then for a same-meaning match using embeddings; a hit returns the stored answer with no AI call. New answers are grounded in our own content through RAG (retrieval-augmented generation: fetch the relevant expert answers and deck passages, then ask the AI to answer from them and list sources). Follow-ups, answer reviews and questions with personal details are not cached, because they depend on the conversation or the person. Status: proposed for the Clear My Doubt release (DEC-065, FR-220–226); privacy of cached questions is OD-22.
- **03d. Is caching and RAG free? What does paid add?** Exact-match caching is free (it is just a database lookup). Same-meaning matching and RAG need embeddings and vector search: PostgreSQL has a free extension (pgvector), and some AI providers have free embedding quotas, or a small open model can create embeddings — all to verify in D15 (OD-23). Paid options would add higher quotas, stronger models, managed vector databases and speed; none is approved and none will be used without the owner's explicit approval. If no free option is verified, we ship exact-match caching only.
- **03e. Prompts, tokens and testing AI quality.** A prompt is the instruction text sent to the AI; the fixed rules part is the system prompt. Tokens are the units providers count (about 4 characters each); a feedback call is estimated at 1,000–1,800 tokens in and up to about 500 out; real counts are logged per call. AI quality is tested like code: the evaluation set with automatic checks (valid format, must-include and must-not-include, guardrail behaviour) plus human rating by the owner or an expert. The owner will write the prompts and eval cases himself with guidance.
- **03f. Guardrails.** Layers: sign-in and ownership; input length (default 3,000 characters) and rate limits; finance-only scope; abuse refusal; prompt-injection resistance (learner text passed as delimited data, output checked for leaked instructions or broken format); output checks (valid JSON, no score when scoring is off, no personal buy/sell advice); "AI-generated" label; repeated misuse → warning then temporary block (default 3 strikes, 24 hours), with admin counts but no learner text. Status: proposed (DEC-064, FR-205–209).
- **03g. Personalised topic order — is it complex?** No. It is one sorted database query per request using the learner's attempts: never-attempted topics first (including new ones), then attempted topics with the least recently practised first. The admin display order is optional, only to pin or adjust. No extra table and no AI. Status: proposed (DEC-062, FR-193).
- **03h. Where do retired questions appear?** Learners: only inside their own past interviews within retention (so old feedback still makes sense). Not in new interviews and not in the PDF. Admins: under a "Retired" filter in the question list, with a Restore action. Questions are never deleted by the app. Status: FR-190; edit-replace rule DEC-059.
- **03i. Topic parts (Mutual funds 1.1, 1.2).** A big subject can be split into parts, each practised as its own interview, grouped under one heading. Proposed question rule (OD-21): each topic or part may set "questions per interview" — blank = global default 5, a number, or "all" = every approved question of that part up to an admin maximum (default 10). Status: proposed, awaiting confirmation (DEC-063, FR-181, FR-194).
- **03j. Teaching commitment.** The assistant provides everything (explanations, commands, code, SQL, prompts) and the owner performs every step himself — Git and GitHub, database schema and migrations, AI prompts and evals — with checks after each step (DEC-058).
- **Status:** Answered 2026-10-16; the owner's cross-questions were answered on 2026-10-17 (Q-20261017-01 and -02); decisions DEC-061 and DEC-063 approved, the rest as recorded there.

### Q-20261016-04 — Can another LLM continue this project the same way?
- **Answer:** Yes. `LLM_HANDOVER_PROMPT.md` gives the role, teaching standard, what is decided, done and next, how to reproduce the mockups exactly, and the first actions (assessment, cross-questions on Q-20261016-03, pending confirmations, then Step C). Give it with the full package (docs, master prompt, mockup sources, template) and the mockup PDF.
- **Status:** Resolved — DEC-067.

## Open questions
See the open-decisions register in `DECISIONS_LOG.md` (OD-01 to OD-24). Additional open questions:
- Which finance teaching decks will be supplied, and when?
- What retry counts and timeouts should be used for speech and AI requests?
- Which deployment topology should be approved after architecture review?

## New entry template
### Q-YYYYMMDD-##
- **Question:**
- **Answer:**
- **Status:** Open / Resolved / Needs verification
- **Related decision/document:**
- **Follow-up action:**

### Q-20261017-01 — Cross-questions on Q-20261016-03 (key points, prompts, AI improvement, caching, language, guardrails, parts)
- **a. Where do I check AI-drafted key points? Does the AI rely only on them?** On the question edit screen in the admin area, marked "AI-drafted"; an Export button (proposed) returns the sheet with key points. The AI uses expert answer plus key points as a checklist, accepts correct extra points and does not invent facts. Owner confirmed AI-drafting when blank. Status: DEC-061 approved; FR-189; DEC-084 proposed.
- **b. A document to explain how AI responses are generated, for stakeholders.** Written as D33 `AI_RESPONSES_EXPLAINED.md`. Status: DEC-082.
- **c. How are prompts sent — with every question or once?** With every AI call. The AI has no memory between calls, so each call carries the fixed rules, the question, expert answer, key points and learner answer (about 1,000–1,800 tokens in). A follow-up is another call.
- **d. Improving the AI with a test-and-grade system.** Real practice: an evaluation harness with a labelled gold set and human-in-the-loop grading. Grades do not retrain the model; they decide which prompt version is better, and good ones can become approved examples inside the prompt (2–3 at most, each adds tokens). Admin screen and sheets both ways; finance expert uses exported sheets; no separate reviewer role; V1 by hand with a script and spreadsheet; workspace in a later release. Status: DEC-071, DEC-066; FR-239–243.
- **e. Learner thumbs up/down.** Owner: not needed. Removed from the product. Status: DEC-070; FR-133 removed.
- **f. Temperature, output cap and other settings: is there a system? Does it cost?** Model, temperature and output cap are set in a versioned config next to the prompt; admins choose among approved providers and models. Setting them costs nothing; a lower cap only reduces token use; too low a cap cuts the JSON off, so about 800 is proposed (expected output about 500). Some newer models fix temperature (check provider docs).
- **g. How do admins see and do all this if users cannot?** Admin screens inside the same app, opened only by admin accounts and checked on the server. Prompt and evaluation work is developer work in V1.
- **h. Fine-tuning.** Training the model on our examples: needs many good examples, usually costs money, ties us to one model and must be redone when facts change. Grounding plus prompts plus tests first.
- **i. Library of trusted content with an easy interface.** An admin knowledge library screen is planned with Clear My Doubt. Status: DEC-079; FR-244. Embeddings will be taught hands-on at that release.
- **j. Caching: what, where, how much, what if exceeded; entry expiry.** A saved answer reused without an AI call; a database table. Text answers are small (a few KB each), so thousands fit in a few tens of MB; the real limit is the free database size (verify in D15). Entries record the content version they were built from and are discarded when that content changes (for example an edited expert answer); an admin-set maximum number of entries with least-recently-used removal. Status: DEC-080 proposed; FR-245.
- **k. Is reuse RAG? Does reuse end AI dependence? Can interview questions be reused?** The cache decides whether to call the AI at all; RAG applies when we do call it (find relevant passages by meaning, AI writes the answer from them). Reuse reduces AI use for Clear My Doubt but cannot replace interview feedback, because every answer differs. Riya's questions already come from the question bank, so they cost no AI call; blank, "I don't know" and very short answers get a fixed reply (proposed). Status: DEC-065, DEC-083.
- **l. Track AI use against internal answers.** Usage events record the answer source; insights show counts per feature per day. Status: DEC-077; FR-238.
- **m. Hindi and Hinglish.** Understood by the AI; speech-to-text is the harder part (speech test matrix, OD-14). V1: accept, reply in simple English. Status: DEC-075.
- **n. What belongs in V1 versus later; how to go about it.** Step D builds a clickable demo on mock data (Home, Interview practice start, session, History, Account) to show stakeholders; prompt and test cases run in parallel as a script against a free provider; the backend follows in small steps. Status: DEC-078.
- **o. Admin should see details of misuse.** Agreed with limits: flagged abuse/injection messages kept briefly (default 30 days) with category, time and learner; views logged; disclosed in the privacy notice; management or legal to check. Status: DEC-072; OD-25.
- **p. Off-topic and rambling learners; feedback on the way of answering.** Only abuse and injection are strikes; drift is judged on the relevant part; "please answer the question asked" only when nothing relevant; a short "how you answered" note without a score (needs mockup approval). Status: DEC-073; FR-227–229.
- **q. Staying on finance and tricks.** Non-finance requests are not answered; trickery is injection (strike); repeated innocent off-topic pauses the chat with no punishment; safety cases must pass 100%. Details later. Status: DEC-074; OD-27.
- **r. Parts: no "Basics/Advanced"; fixed 5 per part?** Labels are free text. Option B approved: blank part = automatic (fill the last part to the preferred size, then start a new one; preview and override); every interview asks all approved questions of its topic or part up to 10; Mixed uses 5. Status: DEC-076; FR-232–234; OD-21 closed.
- **s. Documentation cadence.** Updated files after every 3–4 conversations; handover prompt only when asked. Status: DEC-081.

### Q-20261017-02 — Follow-ups: Git and "automatic", RAG versus stored answers, tone
- **Does the AI-quality workspace need VS Code or Git to go live?** No. Prompt versions live in the database, so activation needs no commit. Git is for code; in R1 the prompt is a file edited in VS Code and committed. Later a Git copy is an optional manual export. Status: DEC-071.
- **If the answer is stored, why call the AI — only for tone?** A stored or approved answer is returned with no AI call and its tone is fixed when it is written. The AI is needed only when our content has the facts but no ready answer to this exact question (it selects, combines and phrases passages — RAG). Nothing found: OD-26.
- **Does RAG fetch similar answers from stored data?** RAG fetches relevant passages by meaning; the cache's same-meaning match fetches similar earlier answers. Both use embeddings.

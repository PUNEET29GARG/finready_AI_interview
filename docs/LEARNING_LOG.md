# Software Engineering Learning Log
## AI Banking & Finance Interview Practice Platform

Dated entries for concepts learned while building the project. The detailed Teaching Document (D22) will be built from these entries.

## Entry template
### YYYY-MM-DD — Topic
- **Concept:**
- **Plain-English explanation:**
- **Industry term(s):**
- **Why it matters in this project:**
- **Example/command:**
- **What I practised:**
- **Remaining questions:**

## Initial learning map
- Project requirements: BRD, PRD, FRD, user stories, acceptance criteria
- Frontend, backend, server, hosting, serverless, database
- HTTP, APIs, request/response, status codes, JSON
- Authentication versus authorisation; OTP and OAuth sign-in
- Relational databases, schema, tables, keys, indexes, row-level security
- API keys, environment variables, secret management
- AI provider adapters, prompts, tokens, quotas, rate limits, hallucinations, evaluation
- STT, TTS, capability detection, permissions, retries, speech adapters
- Git, GitHub, branches, commits, pull requests, `.gitignore`, rollback
- Unit, integration, end-to-end, security, regression testing
- Deployment, CI/CD, monitoring, incident response
- Data privacy, retention, deletion

## 2026-10-15 — Voice recovery and functional requirements
- **Concept:** STT and TTS are separate capabilities.
- **Plain-English explanation:** STT turns speech into text; TTS reads text aloud. One can fail while the other works, so each is diagnosed and recovered separately.
- **Industry terms:** Speech-to-Text (STT), Text-to-Speech (TTS), graceful degradation, provider adapter, capability detection, bounded retry, idempotency, telemetry.
- **Why it matters:** Voice and text are core; the learner's work must survive any single failure.
- **Example:** STT produces a transcript but the AI call fails → retry the AI call with the saved transcript.
- **What I practised:** Turning PRD statements into testable functional requirements.
- **Remaining questions:** Which speech methods work reliably on target browsers within cost, privacy, and quota limits?

## 2026-10-15 — Session persistence, resume, and history
- **Concept:** Persistent state and session history.
- **Plain-English explanation:** Persistent state means saving confirmed progress on the server so it can be restored later. History is the record of finished sessions a learner can revisit.
- **Industry terms:** Server-side persistence, checkpoint, session lifecycle, data ownership, row-level security (RLS), idempotency, retention policy.
- **Why it matters:** Learners should not lose unfinished interviews, and only they should see their records.
- **What I practised:** Translating product preferences into requirements and data-model implications.

## 2026-10-15 — Configuration, conflicts, retention, and sign-in
- **Concept 1: Configuration vs code.**
  - Plain English: values that may change (like "5 questions") are stored as settings in the database instead of being written into the code, so an admin can change them without a new release.
  - Terms: feature flag, configuration, runtime settings, bounds validation.
  - Project link: DEC-011, FR-078. Each interview stores a "settings snapshot" so a running interview isn't affected by changes (FR-023).
- **Concept 2: Two devices editing the same thing.**
  - Plain English: each interview has a version number. A device must say "I'm saving on top of version 7." If the server already has version 8 from another device, it refuses, and the device reloads the latest progress instead of overwriting it.
  - Terms: optimistic concurrency control, version check, stale write, HTTP 409 Conflict, append-only records.
  - Project link: DEC-026, FR-108, FR-109.
- **Concept 3: Retention and cleanup.**
  - Plain English: data has an expiry date; a scheduled job deletes it after the expiry. Expired items are hidden immediately even before the job runs.
  - Terms: retention policy, scheduled job (cron), hard delete, backup retention.
  - Project link: DEC-022, DEC-030, FR-120–126.
- **Concept 4: Two sign-in methods.**
  - Plain English: Email OTP sends a one-time code to your inbox; Google sign-in lets Google confirm who you are. Both should lead to the same account when the email is the same.
  - Terms: one-time password (OTP), OAuth / OpenID Connect, identity provider, account (identity) linking.
  - Project link: DEC-024, FR-001, FR-006.
- **Concept 5: Generated content vs curated content.**
  - Plain English: the 50-question PDF is reviewed content that stays the same; Study Notes are AI-written per learner and must be labelled as not reviewed.
  - Terms: content governance, snapshot, AI disclaimer.
  - Project link: DEC-013, DEC-031, FR-110–119.
- **What I practised:** Reconciling conflicting documents, recording decisions with statuses, and separating confirmed decisions from proposals.
- **Remaining questions:** Exact setting bounds; Clear My Doubt retention; deletion rules.

## 2026-10-16 — Mockups, releases and data lifecycle
- **Concept 1: Prototype before code.** A clickable mockup lets you judge screens before writing code. Terms: wireframe, mockup, prototype, design review.
- **Concept 2: Incremental delivery.** Ship the smallest useful slice first (R1 = AI Interview), learn from real use, then add features. Terms: MVP, release, vertical slice, iteration.
- **Concept 3: Feature switches.** Features can be built and kept hidden until ready, then turned on by the admin without a new release. Terms: feature flag, toggle, dark launch.
- **Concept 4: Detail vs summary records.** Keep big records (full answers) for a short time and small summaries (scores, dates) for longer, to save storage. Terms: data lifecycle, retention tiers, aggregation.
- **Concept 5: Settings change vs code change.** Settings change behaviour instantly; new features need code, tests and a release; data-structure changes need a migration. Terms: configuration, deployment, schema migration, rollback.
- **What I practised:** Reviewing screens, setting scope per release, and judging storage and AI cost before building.

## 2026-10-16 — AI concepts: grounding, prompts, tokens, evaluation, guardrails, RAG
- **Concept 1: Grounding.** The AI judges a learner's answer against our reviewed expert answer and key points, sent with every request, instead of relying on its memory. Terms: grounding, reference-based evaluation, context. Project link: FR-200, DEC-064.
- **Concept 2: Prompts and versions.** The instructions we send are a prompt; the fixed rules part is the system prompt. Prompts are stored as files in Git so every change is reviewed, tested and reversible. Terms: system prompt, prompt template, prompt versioning. Project link: FR-203, DEC-066.
- **Concept 3: Tokens.** Providers count text in tokens (about 4 characters each) and set free limits per minute and per day. Longer prompts cost more tokens; we log token counts per call to stay inside free limits. Terms: token, context window, rate limit, quota.
- **Concept 4: Temperature and structured output.** Low temperature makes wording more consistent; asking for a fixed JSON format lets the backend check the answer before showing it. Terms: temperature, structured output, schema validation.
- **Concept 5: Evaluation set.** A fixed list of test answers with expected behaviour, re-run before any prompt or model change, like automated tests for AI. Terms: evals, regression testing, pass threshold, human review. Project link: FR-210, AI_BEHAVIOUR_EVALUATION.md section 7.
- **Concept 6: Guardrails.** Layers of protection: input limits, finance-only scope, abuse handling, prompt-injection resistance, output checks, no personal investment advice, strikes and temporary blocks. Terms: guardrails, prompt injection, moderation, defence in depth.
- **Concept 7: Caching, embeddings and RAG (later release).** A cache stores an answer so the same question gets the same answer without a new AI call. An embedding is a numeric fingerprint of meaning; vector search finds questions that mean the same thing. RAG fetches passages from our own content so the AI answers from them. Terms: cache hit, semantic similarity, embedding, vector database (pgvector), retrieval-augmented generation.
- **Concept 8: Why not fine-tuning.** Retraining a model costs money and is hard to change; grounding, better prompts and evals give most of the benefit for free.
- **What I practised:** Turning AI quality worries into testable requirements and a repeatable test process.

## 2026-10-16 — Content management and handover
- **Concept 1: Content management system (CMS).** Content (topics, questions, expert answers) lives in the database and is managed from admin screens, so changing content needs no code. Terms: CMS, admin panel, content workflow, status lifecycle.
- **Concept 2: Import with preview.** Upload a spreadsheet, see exactly what will change, then confirm; everything is saved together or not at all. Terms: bulk import, dry run / preview, validation, transaction, upsert by key (matching by question ID).
- **Concept 3: Soft retire instead of delete.** Questions are retired, not deleted, so past interviews stay complete. Terms: soft delete, referential integrity.
- **Concept 4: Diagrams as text.** Mermaid diagrams are text in Markdown, so they are versioned in Git like code. Terms: diagrams as code, flowchart, sequence diagram, state diagram, ER diagram.
- **Concept 5: Handover.** A written handover lets any person or AI continue the work without losing decisions. Terms: handover, single source of truth, runbook.

## 2026-10-17 — Prompt workflow, caching versus RAG, parts and safety rules
- **Concept 1: Statelessness.** An AI call has no memory, so every call carries the rules, the reference and the learner's answer. Terms: stateless, context, system prompt.
- **Concept 2: Evaluation harness and human-in-the-loop.** A script runs a prompt on a fixed set of cases, and a person grades the outputs (correct, partly correct, incorrect). Grades pick the better prompt; they do not retrain the model. Terms: gold set, labelled data, regression, human review.
- **Concept 3: Few-shot examples.** Approved good examples placed inside the prompt teach the style; each adds tokens to every call. Terms: few-shot prompting, reference examples.
- **Concept 4: Where prompts live.** Files in Git (reviewed, simple) versus versions in a database (editable by non-developers, with approval and rollback). The app should not hold a Git write token. Terms: source of truth, immutable version, rollback.
- **Concept 5: Cache versus RAG.** A cache answers "do we need the AI at all?"; RAG answers "which of our passages should the AI use?". Cache entries must expire when their source changes and be capped in size. Terms: cache invalidation, content version, eviction (least recently used), retrieval-augmented generation.
- **Concept 6: Temperature and output cap are free.** Cost depends on tokens used; a cap that is too low breaks structured output. Terms: max output tokens, truncation.
- **Concept 7: Strikes versus guardrails.** Punish deliberate misuse, not clumsy learners; handle off-topic by redirecting. Terms: false positive, abuse review, data minimisation.
- **Concept 8: Stable identifiers.** A question ID never changes, so labels such as part numbers can be reorganised safely. Terms: surrogate key, label versus identifier.
- **What I practised:** Turning product ideas into decisions with owners' words, and separating "agreed", "proposed" and "later".


## Concepts to revisit
| Concept | Why revisit | Planned moment |
|---|---|---|
| Row-level security (RLS) | Core to history isolation | When creating the database (Phase 5) |
| Idempotency keys | Prevent duplicate answers/AI calls | When building answer submission (Phase 6) |
| Optimistic concurrency (version check, 409) | Cross-device safety | Phase 3 API design and Phase 6 build |
| OAuth / identity linking | Google + Email OTP | Phase 3 auth design |
| Retention cleanup job | Must be tested | Phase 7–8 |
| Free API quota vs paid billing | Zero-cost constraint | Free-vs-Paid comparison (D15) |
| Environment variables and secrets | Keep keys out of Git | Phase 4–5 setup |
| Feature flags | Release gating (FR-170) | When building admin settings |
| Schema migrations | Changing stored data safely later | First database change after R1 |
| Prompt versioning and evals | Every AI change must pass the evaluation set | First AI integration (Step H) |
| Tokens and free quotas | Stay within free limits | D15 and first AI call |
| Structured output and schema validation | Backend checks AI responses | Feedback endpoint build |
| Prompt injection and guardrails | Misuse protection | AI integration and security tests |
| Database transactions | Import and last-2-attempts rule must be all-or-nothing | Import build (Step H) |
| Embeddings, vector search, RAG | Later Clear My Doubt release | Before R2 if Clear My Doubt is chosen |
| Mermaid diagrams | Keep diagrams updated with changes | Every design change |

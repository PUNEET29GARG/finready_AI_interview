# Documentation Register
## AI Banking & Finance Interview Practice Platform

**Status:** Living register  
**Last updated:** 2026-10-17  
**Rule:** Do not silently omit an item. Existing IDs are never renumbered; new documents get the next ID. If documents are merged, record it here.

| ID | Document | File | Purpose | Planned stage | Status |
|---|---|---|---|---|---|
| D01 | Project Master | `PROJECT_MASTER.md` | Central source of truth and navigation | Start | Draft v0.6 |
| D02 | Documentation Register | `DOCUMENTATION_REGISTER.md` | Tracks all planned documentation | Start | Updated — 32 items reconciled |
| D03 | Project Status | `PROJECT_STATUS.md` | Current stage, verified progress, next task | Every session | Updated |
| D04 | BRD — Business Requirements | `BRD.md` | Business problem, objectives, stakeholders, needs | Requirements | Draft v0.6 — pending owner review |
| D05 | PRD — Product Requirements | `PRD.md` | Users, scope, features, metrics, release plan | Requirements | Draft v0.7 — pending owner review |
| D06 | FRD — Functional Requirements | `FRD.md` | Detailed behaviour, rules, acceptance criteria | Requirements | Draft v0.7 — 202 requirement IDs (FR-133 removed), 74 acceptance criteria; pending owner review |
| D07 | Scope, Assumptions & Traceability Register | `SCOPE_TRACEABILITY.md` | In/out of scope, assumptions, requirement-to-test links | Requirements | Draft v0.4 — regenerated from FRD v0.7; pending owner review |
| D08 | Technical Architecture | `TECHNICAL_ARCHITECTURE.md` | Components, diagrams, data flows | Architecture | Draft v0.2 — flow diagrams; stack still proposed |
| D09 | Frontend Specification | `FRONTEND_SPEC.md` | Pages, components, voice/text UX, accessibility | Design | Draft v0.4 — build-ready R1 screen detail; "How you answered" placement needs approval |
| D10 | Backend Specification | `BACKEND_SPEC.md` | Endpoints, validation, permissions, quotas, errors | Design | Planned |
| D11 | Database Design | `DATABASE_DESIGN.md` | Tables, relationships, indexes, policies, retention | Design | Draft v0.5 — parts, guardrail events, AI quality tables; provisional |
| D12 | API & Integration Reference | `API_REFERENCE.md` | Endpoints, payloads, provider integrations | Design/build | Planned |
| D13 | Security & Access Control | `SECURITY_ACCESS.md` | Roles, authorisation, secrets, abuse controls | Design/build | Planned |
| D14 | AI Behaviour & Evaluation | `AI_BEHAVIOUR_EVALUATION.md` | Prompts, feedback, guardrails, scoring rubric, evaluation set, AI quality workspace, cache and RAG | AI integration | Draft v0.2 |
| D15 | Free-vs-Paid Services Comparison | `FREE_VS_PAID_SERVICES.md` | Free limits, risks, alternatives, verification dates | Before service selection | Planned |
| D16 | Monitoring, Quotas & Provider-Failure Plan | `MONITORING_QUOTAS.md` | Logs, quota failures, kill switch | AI integration/ops | Planned |
| D17 | Feature & Implementation Ticket List | `TICKETS.md` | Prioritised tasks, dependencies, acceptance criteria | Build | Planned |
| D18 | Test Plan & Test Cases | `TEST_PLAN.md` | Functional, security, AI, voice, persistence, retention tests | Build/test | Planned |
| D19 | Git & Version-Control Guide | `GIT_GUIDE.md` | Branches, commits, secrets, rollback | Before coding | Planned |
| D20 | Deployment & Operations Guide | `DEPLOYMENT_OPERATIONS.md` | Environments, deployment, migrations, backups | Deployment | Planned |
| D21 | Build Summary & Changelog | `CHANGELOG.md` | Doc/code changes, versions, known issues | Every session | Updated |
| D22 | Detailed Software Engineering Teaching Document | `TEACHING_GUIDE.md` | Structured explanations, exercises, reference | Grows from Phase 4 | Planned — fed by the Learning Log |
| D23 | Doubts & Answers Log | `DOUBTS_AND_ANSWERS.md` | Questions, answers, open questions | Every session | Updated |
| D24 | Session Handover | `SESSION_HANDOVER.md` (template: `SESSION_HANDOVER_TEMPLATE.md`) | State, blockers, exact next action | Every session | Updated 2026-10-16 |
| D25 | Learner User Guide | `LEARNER_GUIDE.md` | How learners use the platform | Before release | Planned |
| D26 | Admin Guide | `ADMIN_GUIDE.md` | Settings, bounds, monitoring, role controls | Before release | Planned |
| D27 | Question Bank & Content Governance | `QUESTION_BANK_GOVERNANCE.md` | Topics, parts, import template, review workflow, PDF | Content design | Draft v0.2 — parts redesigned; template columns awaiting approval; decks not yet supplied |
| D28 | Privacy, Data Inventory & Retention Plan | `PRIVACY_RETENTION.md` | Data collected, purpose, access, retention, deletion | Requirements/design | Planned — high priority |
| D29 | Incident & Recovery Runbook | `INCIDENT_RUNBOOK.md` | Outage, leaked key, data issue, restore | Pre-release | Planned |
| D30 | Accessibility & Browser Compatibility Checklist | `ACCESSIBILITY_BROWSER.md` | Keyboard, screen readers, responsive, speech matrix | Build/test | Planned |
| D31 | Decisions Log (with open-decisions register) | `DECISIONS_LOG.md` | Decisions, statuses, open decisions | Every session | Updated |
| D32 | Learning Log (with concepts to revisit) | `LEARNING_LOG.md` | Dated learning entries; revisit list | Every session | Updated |
| D33 | How Our AI Responses Are Generated (stakeholder explainer) | `AI_RESPONSES_EXPLAINED.md` | Plain-language explanation of what the AI is sent, what is checked, how quality is controlled; V1 versus later | Stakeholder communication | Draft v0.1 — DEC-082 |

## Mapping to the master prompt's 32-item list
1 → D01, 2 → D02, 3 → D03, 4 → D07, 5 → D04, 6 → D05, 7 → D06, 8 → D08, 9 → D13, 10 → D09, 11 → D10, 12 → D11, 13 → D12, 14 → D17, 15 → D18, 16 → D14, 17 → D16, 18 → D28, 19 → D20, 20 → D29, 21 → D25, 22 → D26, 23 → D27, 24 → D30, 25 → D19, 26 → D22, 27 → D23, 28 → D31, 29 → D32, 30 → D21, 31 → D15, 32 → D24.

## Other files (not numbered documents)
- `README_FIRST.md` — project-folder entry point.
- `REPLACE_INSTRUCTIONS.md` — instructions for the latest update package.
- `LLM_HANDOVER_PROMPT.md` — the prompt to continue this project with any LLM (DEC-067); part of the Session Handover (D24) family.
- `MASTER_PROMPT.md` — the owner's original master project prompt, unchanged; later owner decisions in `DECISIONS_LOG.md` take precedence where they differ.
- `design/mockups/` — mockup source files and README (DEC-067).
- `templates/FinReady_content_import_template_DRAFT.xlsx` — draft content import template (D27).
- `assets/brand/` — logos.

## Status definitions
- Planned: not yet drafted.
- Draft: content exists; owner review required.
- Under review: being checked or revised.
- Approved: explicitly reviewed and accepted by the owner.
- Superseded: replaced; keep history.

## Maintenance rule
When a requirement or decision changes, update every affected document, this register, and the changelog. A revised document stays a draft until the owner approves it.

---
**Change note (2026-10-17):** Added D33 (stakeholder explainer, DEC-082). Versions raised for D05–D09, D11, D14, D27.

**Change note (2026-10-15):** Reconciled to 32 items. D24 is now Session Handover only (Project Status stays D03). Added D31 Decisions Log and D32 Learning Log. D22 corrected to Planned (the dedicated teaching document does not exist yet; the Learning Log feeds it). Added planned file names and the mapping to the master prompt.

**Change note (2026-10-16, v0.6 package):** D08, D14 and D27 started as drafts; D01, D04–D07, D09, D11 versions raised; added the handover prompt, master prompt copy, mockup sources and import template to Other files.

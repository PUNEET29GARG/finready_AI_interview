# Project Status
## AI Banking & Finance Interview Practice Platform

**Last updated:** 2026-10-17  
**Current stage:** R1 requirements, mockups and first design drafts done; next is local development setup (Step C)  
**Status:** In progress

## Status by level
| Level | Items |
|---|---|
| Confirmed decisions | Approved rows in DECISIONS_LOG.md (up to DEC-084), including 2026-10-17: DEC-061, 063, 070–073, 075–079, 081, 082 and DEC-074 in principle |
| Proposed, awaiting approval | Exact R1 list (PRD 1.1), FinReady name (DEC-042), DEC-030, DEC-057 basic scope, DEC-062 topic order, DEC-064 defaults (3 strikes, 24 hours, 3,000 characters), DEC-065, DEC-068, DEC-069, DEC-080, DEC-083, DEC-084, template columns (DEC-060), pass thresholds (D14 7.4), setting bounds (OD-08), OD-24–27 and the rest of the open register |
| Implemented features | None |
| Tested features | None |
| Deployed features | None |

## Verified completed (documentation and design only)
- Phase 1 audit (2026-10-15).
- Requirements: BRD v0.6, PRD v0.7, FRD v0.7 (202 requirement IDs, 74 acceptance criteria).
- Scope & Traceability Register v0.4 (R1: 138, later: 59, process: 4, removed: 1).
- Database Design v0.5 (content tables with parts, guardrail events, AI quality tables, ER and cleanup diagrams).
- Frontend Specification v0.4 (build-ready R1 screen detail).
- Drafts: Technical Architecture v0.2, AI Behaviour & Evaluation v0.2, Question Bank & Content Governance v0.2 with a rebuilt draft import template, and the stakeholder explainer D33 v0.1.
- Mockups approved: 9 learner screens; source files in `design/mockups/`.
- Handover prompt for continuing with any LLM (`LLM_HANDOVER_PROMPT.md`).
- All 20 Mermaid diagrams checked to render with the Mermaid command-line tool.

## Not yet completed
- Remaining owner confirmations: R1 scope, FinReady name, import template columns, retention wording (DEC-069), guardrail defaults, topic order, thresholds, finance decks; management or legal check of flagged-message review (OD-25).
- Mockups for sign-in, landing, privacy notice, admin and content screens, empty and error states.
- R1 content (decks not yet supplied).
- Privacy, Data Inventory & Retention Plan (D28); Free-vs-Paid comparison (D15); security, backend, API, test plan, tickets, Git guide.
- Local Windows setup, Git repository, any code, accounts, tests, deployment.

## Next exact actions
1. Owner places this package per `REPLACE_INSTRUCTIONS.md`.
2. Owner confirms the remaining items above (partial answers are fine) and asks any further cross-questions.
3. Step C: local setup on Windows, one verified step at a time.
4. Step D: R1 screens with mock data.

## Important constraint
Do not represent a proposed technology, provider, test, or feature as implemented or approved until it has been verified and explicitly accepted.

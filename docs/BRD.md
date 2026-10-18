# BRD — Business Requirements Document
## AI Banking & Finance Interview Practice Platform

**Status:** Revised draft — pending owner review  
**Version:** 0.6  
**Last updated:** 2026-10-16

## 1. Business problem
Learners preparing for finance-related interviews need a convenient way to practise explaining finance concepts, receive feedback, and clarify doubts. The platform aims to provide an accessible self-practice experience that supports both typing and speaking, with a dependable text path when voice cannot be used.

## 2. Business objectives
- Provide an approachable finance interview practice experience.
- Help learners identify gaps in their answers and improve explanations.
- Make finance doubt-clearing available in a conversational format, with saved conversations learners can return to.
- Let learners turn a doubt-clearing conversation into downloadable study notes for revision.
- Support voice and text as core interaction modes, with clear recovery when voice methods fail.
- Offer a downloadable collection of 50 finance interview questions.
- Let learners resume unfinished interview practice on any signed-in device and review their own completed sessions and feedback.
- Let the administrator tune practice limits (for example, questions per interview) without a code release.
- Let the administrator add and change topics, questions and expert answers without code changes, mainly by importing a spreadsheet a finance expert prepares.
- Keep AI feedback accurate and consistent by grounding it in reviewed expert answers, with guardrails against misuse and a repeatable quality check.
- Validate the idea through a small, zero-cost prototype before considering larger-scale implementation.
- Release in steps: first the AI Interview (R1), then other features chosen from real testing usage.
- Help the project owner learn professional software engineering practices while building the platform.

## 3. Stakeholders
- Learners
- Project owner/product administrator
- Finance content expert (prepares and reviews questions and expert answers)
- Development and maintenance owner
- AI, hosting, database, authentication (email OTP and Google), speech, and email service providers

## 4. Business needs
- Interview practice and doubt clearing should be distinct, understandable experiences.
- The product should be finance-focused.
- Learners should be able to sign in with an email one-time code or with Google.
- Learners should be able to answer by text or voice when an approved voice method is available.
- Voice recognition and spoken playback should be handled as separate capabilities; one may work even if the other fails.
- If voice cannot be used, the platform must explain why, preserve work where feasible, and allow text-based continuation.
- Learners need continuity when they leave an interview midway, including switching devices, plus a private history of completed interviews and feedback.
- Learners need a private history of their Clear My Doubt conversations.
- Saved history must be isolated by learner identity and governed by a clear retention/deletion policy (interview detail: 90 days, performance records: 1 year; Clear My Doubt: 30 days).
- Administrators must be able to control supported features, approved providers, and limits securely.
- The initial prototype should avoid paid services unless the owner explicitly approves them.
- The product must handle AI/speech provider outages and quotas safely without silently switching to paid services.
- Content must be reviewed before learners see it; changes must be traceable (who changed what and when).
- The AI must stay on finance interview practice, resist misuse, and never give personal investment advice.

## 5. Constraints
- Zero-cost resources for the prototype; paid services only with explicit owner approval.
- Free-tier availability and terms may change and must be verified.
- Browser and device speech support varies; voice cannot be guaranteed in every circumstance.
- Cloud speech cannot be guaranteed offline.
- AI responses may be incorrect; evaluation and safeguards are required. AI-generated study notes are not reviewed content.
- No application implementation is claimed complete at this stage.

## 6. Assumptions to validate
- Learners have access to a modern browser and usually an internet connection.
- A free-tier AI service may be suitable for limited prototype use.
- Email OTP and Google sign-in can both be provided within free-tier limits (email sending limits and Google OAuth setup must be verified).
- Compatible speech methods can be selected after testing and current provider-policy review.
- A curated, maintained question bank is preferable to generating the downloadable PDF on every request.
- The owner's finance teaching decks can be turned into reviewed questions and expert answers for each R1 topic.
- A free option for embeddings and vector search exists for the later Clear My Doubt cache (to verify).
- Free-tier database storage is sufficient for one year of text-only history at prototype scale (to be estimated in design).

## 7. Out of scope for initial MVP (proposed)
- Course delivery and attendance management
- Job listings or placement management
- Live animated/talking avatar
- Guaranteed offline voice on every device
- Automatic paid-provider fallback
- Unreviewed, unrestricted AI-generated replacement of the curated 50-question PDF
- Arbitrary admin-supplied provider URLs or untested providers
- Storing raw audio

## 8. Business success measures — targets to be set after baseline
- Interview sessions started and completed
- Learner return usage, including resumed sessions
- Learner usefulness/satisfaction feedback
- Study notes generated and downloaded
- Successful AI response rate and response latency
- Login success rate by method (email OTP, Google)
- Voice-start, STT, and TTS success rates measured separately
- Percentage of voice failures recovered through an approved alternative
- Lost-progress, conflict, and duplicate-submission incidents
- Cost per session, with a zero-paid-spend goal while operating in approved free-only prototype mode

## 9. Open decisions
- Confirm first-release finance topics and question levels.
- Set measurable success targets after prototype testing.
- Confirm deployment approach after technical and free-tier review.
- Select and test the initial voice methods and supported-browser matrix.
- Confirm learner deletion and account-deletion behaviour.
- Confirm the R1 scope and the learner-facing name (FinReady proposed).
- Supply or approve the reviewed question bank for R1 topics (owner's decks).
- Approve the content import template.

## 10. Session continuity and learner history
The platform saves interview progress so learners do not need to restart if they leave, close the browser, or switch to another signed-in device. Learners can review their own completed interviews and feedback, and their own Clear My Doubt conversations. This requires authenticated server-side persistence, a conflict-handling policy for the same interview open on two devices, access-control tests, clear save status, and a defined retention/deletion policy. Full interview detail is kept for 90 days (last 2 attempts per topic) and compact performance records for one year. Raw audio is not stored.

---
**Change note (v0.6, 2026-10-16):** Added content management and AI-quality objectives, the finance content expert stakeholder, content-review and AI-safety needs, and related assumptions.

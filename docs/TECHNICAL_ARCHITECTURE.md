# Technical Architecture (D08)
## AI Banking & Finance Interview Practice Platform

**Status:** Draft v0.2 — diagrams of agreed flows; backend components are proposals until free-tier verification (D15) and owner approval  
**Last updated:** 2026-10-17  
**Decisions:** DEC-009 (candidate stack, proposed), DEC-037–039 (frontend, approved), DEC-055 (releases), DEC-068 (Mermaid diagrams, proposed)

Diagrams are written in Mermaid. They render on GitHub and in VS Code with a Mermaid preview extension.

## 1. What is decided and what is not
| Part | Status |
|---|---|
| Frontend: React + Vite + Tailwind CSS, mock data first through one data layer | Approved (DEC-037, DEC-038) |
| Backend runtime: Cloudflare Workers | Proposed — verify free tier |
| Database and auth: Supabase (PostgreSQL, Auth with Email OTP + Google, row-level security) | Proposed — verify free tier, inactivity pause, email limits, identity linking |
| AI: one free-eligible provider behind an adapter | Proposed — provider not chosen (OD-11) |
| Speech: browser speech APIs first, approved alternative later | Proposed — browser matrix to test (OD-14) |
| Embeddings and vector search (later release) | Open — OD-23 |
| Hosting of the frontend | Open — choose a free static host after D15 |

## 2. System context (proposed)
```mermaid
flowchart LR
    subgraph Browser
        W[React app<br/>FinReady]
        SP[Browser speech<br/>STT and TTS]
    end
    W -- HTTPS JSON --> API[Backend API<br/>proposed: Cloudflare Workers]
    W -- sign-in --> AUTH[Auth<br/>proposed: Supabase Auth<br/>Email OTP + Google]
    API -- SQL with RLS --> DB[(PostgreSQL<br/>proposed: Supabase)]
    API -- adapter --> AI[Approved AI provider<br/>free tier, allowlisted]
    API -. later .-> STTALT[Approved speech alternative]
    AUTH -- email --> MAIL[Email sending<br/>auth built-in or free SMTP]
    CRON[Daily scheduled job] --> API
    W --- SP
```
Rules that hold whatever the final choice: provider keys only on the backend; admin and settings checks on the backend and in database policies; no paid fallback; raw audio never stored.

## 3. Components
| Component | Responsibility |
|---|---|
| React app | Screens, routing, voice capture and playback through the speech adapter, save-status display, feature flags |
| Data layer (`src/data/api.js`) | One module the screens call; mock data first, real API later |
| Backend API | Authentication check, authorisation, validation, settings and limits, question selection, AI calls, guardrails, saving with version checks and idempotency, admin endpoints, import |
| Database | Tables in DATABASE_DESIGN.md, row-level security, constraints |
| AI adapter | One interface (`generateFeedback`, `draftKeyPoints`, later `answerDoubt`, `makeNotes`) with one implementation per approved provider plus a fake adapter for tests |
| Speech adapter | `startRecognition`, `speak`, capability checks; browser implementation first |
| Scheduled job | Retention cleanup, later cache expiry |
| Prompts and evals | In R1: versioned files in Git (`prompts/`, `evals/`) run by a script with a grading spreadsheet. From the AI quality release: prompt versions, examples, cases and grades in the database, managed from admin screens and sheets; the app never writes to Git (DEC-071) |

## 4. Repository layout (proposed, one private GitHub repository)
```
finready/
  apps/web/            React + Vite + Tailwind frontend
  apps/api/            Backend (after stack approval)
  db/migrations/       Numbered SQL files written by the owner
  prompts/             Versioned prompt files
  evals/               Evaluation cases and results
  docs/                This documentation
  design/mockups/      Mockup sources
  assets/brand/        Logos
  templates/           Content import template
  .gitignore           Excludes .env, node_modules, build output
```

## 5. Delivery roadmap
```mermaid
flowchart LR
    C[Step C<br/>Windows setup<br/>Node, VS Code, Git, GitHub] --> D[Step D<br/>R1 demo screens<br/>mock data, shown to stakeholders]
    D --> E[Step E<br/>Mockups for sign-in,<br/>admin, content, states]
    E --> F[Step F<br/>Content from decks<br/>import template]
    F --> G[Step G<br/>Privacy plan D28,<br/>free-tier check D15,<br/>architecture, security,<br/>API, test plan]
    G --> H[Step H<br/>R1 backend<br/>DB, auth, API, AI,<br/>voice, admin]
    H --> I[Step I<br/>Testing incl.<br/>AI evals]
    I --> J[Step J<br/>Free deployment]
    J --> K[Step K<br/>R1 user testing]
    K --> R2[Choose R2 from usage]
```
Steps E–G can overlap with D when it saves time; the order of first use is C → D.
In parallel with Step D, with no app needed: write the first feedback prompt and test cases and run them against a free AI provider with a small script (DEC-078). This tests feedback quality and free limits early.

```mermaid
flowchart LR
    R1[R1 AI Interview<br/>sign-in, Home lean, start, session,<br/>history, account, admin, content] --> T{Test with learners}
    T --> R2[R2 candidates<br/>Clear My Doubt + Study Notes,<br/>Question bank page, Performance,<br/>motivation]
    R2 --> R3[R3<br/>My Prep Book, opt-in sharing,<br/>insights; AI quality workspace and<br/>knowledge library when chosen]
```

## 6. Key flows

### 6.1 Sign-in
```mermaid
flowchart TD
    A[Sign-in page] --> B{Method}
    B -- Email --> C[Enter email] --> D[Code sent] --> E{Code correct<br/>and not expired?}
    E -- no --> F[Show error, resend allowed<br/>within limits] --> D
    E -- yes --> G[Session created]
    B -- Google --> H[Google consent] --> I{Completed?}
    I -- cancelled --> A
    I -- yes --> G
    G --> J{Profile exists?}
    J -- no --> K[Create profile role = learner]
    J -- yes --> L[Load profile]
    K --> M[Home]
    L --> M
```
Same verified email through both methods should reach one account — verify the provider's linking (OD-13).

### 6.2 Start an interview
```mermaid
sequenceDiagram
    participant L as Learner
    participant B as Backend
    participant D as Database
    L->>B: Start interview (topic or Mixed)
    B->>D: Read settings, learner's interviews today, unfinished interview
    alt daily limit reached or AI kill switch on
        B-->>L: Explain and offer next step
    else allowed
        B->>D: Pick approved questions (avoid recent, apply question mode)
        B->>D: Create session with settings snapshot, question plan, version 1, attempt number
        B-->>L: Session id and first question
    end
```

### 6.3 Answer and feedback
See AI_BEHAVIOUR_EVALUATION.md section 4.1 (grounding sequence) and section 5 (guardrails flow).

### 6.4 Saving and the two-device conflict (DEC-026)
```mermaid
sequenceDiagram
    participant A as Laptop
    participant P as Phone
    participant B as Backend
    A->>B: Load interview (version 7)
    P->>B: Load interview (version 7)
    P->>B: Save answer based on version 7
    B-->>P: OK, now version 8
    A->>B: Save answer based on version 7
    B-->>A: 409 Conflict (server has version 8)
    A->>B: Reload latest
    B-->>A: Version 8
    Note over A: Shows "continued on another device",<br/>keeps its unsent draft visible
```

### 6.5 Resume on another device
```mermaid
flowchart TD
    A[Learner signs in on device B] --> B[Home asks backend for unfinished interview]
    B --> C{Unfinished and not expired?}
    C -- no --> D[Show start new]
    C -- yes --> E[Show Continue card]
    E --> F[Load latest server state:<br/>question plan, position, answers, feedback]
    F --> G[Continue at the next unanswered question]
```

### 6.6 Interview states
```mermaid
stateDiagram-v2
    [*] --> in_progress: start
    in_progress --> in_progress: answer saved / follow-up added
    in_progress --> completed: last answer has feedback
    in_progress --> expired: no activity past retention
    completed --> expired: retention period ends
    expired --> [*]: cleanup deletes detail
```
Attempt states inside an interview: asked → answered → feedback_ready, or failed (retry keeps the answer).

### 6.7 Voice answer with recovery
```mermaid
flowchart TD
    A[Learner chooses Speak] --> B{STT supported and<br/>microphone allowed?}
    B -- permission denied --> C[Explain how to allow, Retry]
    B -- not supported --> D{Approved alternative<br/>enabled and in limits?}
    D -- no --> T[Explain, switch to typing,<br/>progress kept]
    D -- yes --> E
    B -- yes --> E[Record]
    E --> F{Transcript ok?}
    F -- error --> G{Retries left?}
    G -- yes --> E
    G -- no --> D
    F -- yes --> H[Learner edits transcript]
    H --> I[Submit as text answer]
    I --> J{AI ok?}
    J -- no --> K[Keep transcript, Retry submit<br/>no re-recording]
    J -- yes --> L[Feedback shown as text]
    L --> M{TTS ok?}
    M -- no --> N[Text stays, Retry playback]
    M -- yes --> O[Riya reads feedback aloud]
```

### 6.8 Admin setting change
```mermaid
flowchart TD
    A[Admin edits a setting] --> B{Signed in as admin?<br/>checked on backend}
    B -- no --> X[403 Forbidden]
    B -- yes --> C{Value within bounds?}
    C -- no --> Y[Reject with clear error, nothing saved]
    C -- yes --> D{Shortens a retention period?}
    D -- yes --> E[Show how many items will be deleted,<br/>require confirmation]
    D -- no --> F
    E --> F[Save setting + audit row<br/>old value, new value, who, when]
    F --> G[New interviews use it;<br/>running interviews keep their snapshot]
```

### 6.9 AI provider failure and the kill switch
```mermaid
flowchart TD
    A[AI request] --> B{Kill switch on?}
    B -- yes --> X[AI temporarily unavailable,<br/>progress kept, history works]
    B -- no --> C[Call approved provider]
    C --> D{Result}
    D -- ok --> E[Continue]
    D -- quota or outage --> F{Another approved free provider<br/>enabled and in limits?}
    F -- yes --> G[Use it, log it]
    F -- no --> X
    D -- timeout --> H{Outcome unknown?}
    H -- yes --> I[Retry with same idempotency key]
```
Never route to a paid provider automatically.

### 6.10 Content import and retention
See QUESTION_BANK_GOVERNANCE.md section 5 (import flow) and DATABASE_DESIGN.md section 8 (cleanup flow).

### 6.11 Learner navigation in R1
```mermaid
flowchart LR
    S[Sign in] --> H[Home]
    H --> ST[Interview start]
    H --> IS[Interview session<br/>continue]
    ST --> IS
    IS --> HI[History]
    H --> HI
    HI --> IS
    H --> AC[Account]
    AC --> PR[Privacy notice]
```

## 7. Environments and secrets
- Local (owner's Windows laptop): frontend dev server; later local backend with test keys in a `.env` file that is never committed.
- Preview and production: created only after D15 approval; secrets stored in the platform's secret settings, never in code or Git.
- `.gitignore` from the first commit: `.env`, `.env.*`, `node_modules/`, build folders.

## 8. Open items
- Final stack after D15 (OD-10), AI provider (OD-11), email (OD-12), identity linking (OD-13), speech (OD-14).
- Free scheduled job availability; database inactivity pause and keep-alive plan.
- API contracts (D12) and backend specification (D10).

---
**Change note (v0.2, 2026-10-17):** Step D described as the stakeholder demo with a parallel prompt-and-test-case track (DEC-078); R3 label updated; prompts and evals row updated for the AI quality workspace (DEC-071).

**Change note (v0.1, 2026-10-16):** First draft with decided vs proposed parts, system context, components, repository layout, delivery and release roadmaps, and flow diagrams for sign-in, start, saving and conflict, resume, interview states, voice recovery, admin settings, provider failure and R1 navigation.

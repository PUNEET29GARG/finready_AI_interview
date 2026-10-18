# Frontend Specification (D09)
## AI Banking & Finance Interview Practice Platform

**Status:** Draft v0.4 — mockups approved (DEC-056); build-ready for R1 screens  
**Last updated:** 2026-10-17  
**Decisions:** DEC-037 (UI first, mock data), DEC-038 (React + Vite + Tailwind), DEC-039 (laptop-first), DEC-040 (mockups before code), DEC-041 (brand), DEC-042 (FinReady, proposed), DEC-043 (visual direction), DEC-044–046, DEC-048, DEC-050–056, DEC-062, DEC-067, DEC-069  
**Visual sources, in order of authority:**
1. `FinReady UI Mockup` PDF (last updated) supplied by the owner — the visual truth.
2. `design/mockups/*.dc.html` — the mockup source files: exact colours, sizes, spacing, copy, icon paths and the Riya SVG.
3. This document — tokens, behaviour, states, release rules and copy corrections.
If the PDF and the HTML differ, the PDF wins; record the difference in the changelog.

## 1. Approach
- Step A: screen map and user flows — done.
- Step B: visual mockups — approved 2026-10-16.
- Step C: local Windows setup (Node.js, VS Code, Git, GitHub) — next.
- Step D: build R1 screens with mock data through one data layer, matching the mockups exactly at 1440 px width; the backend later replaces the mock layer without screen changes.
- Step E: mockups for screens that have none (sign-in, landing, privacy notice, admin screens including content management and import preview, empty and error states), approved by the owner before they are coded (DEC-040).

## 2. Visual system (from the approved mockups)

### 2.1 Colour tokens
| Token | Hex | Use |
|---|---|---|
| `ink` | #141414 | Primary text, dark sidebar, dark hero cards, primary text on orange |
| `ink-2` | #5C5852 | Secondary text |
| `ink-3` | #6B665F | Muted text, labels, table headers |
| `ink-body` | #3A3733 | Body text in feedback lists |
| `canvas` | #F6F5F2 | Page background |
| `card` | #FFFFFF | Cards |
| `line` | #E7E4DE | Card border (1 px) |
| `line-input` | #E4E0D9 | Input and secondary-button border (1.5 px) |
| `line-soft` | #F0EDE8 | Row dividers, neutral tint, chip background |
| `field` | #FBFAF8 | Input and list-item background |
| `segment` | #F0EDE8 / #ECE9E3 | Segmented-control track (Interview / History) |
| `orange` | #FF6A00 | Primary buttons, active nav, progress, avatar ring |
| `orange-tint` | #FFF1E6 | Orange tint backgrounds, selected topic card |
| `orange-text` | #B34700 | "To make it stronger" heading |
| `orange-deep` | #8A3600 | Orange text on tint, chips |
| `orange-light` | #FFB27A / #FF8A3D | Orange text on dark backgrounds |
| `blue` | #3355D6 | Goal ring, secondary accents |
| `blue-text` | #2440A8 | Links, completed chips |
| `blue-deep` | #1A2F7A | Link hover, follow-up text |
| `blue-tint` | #EAF0FF | Blue tint backgrounds, avatar initials |
| `red` | #C80000 | Accent (badge, flame inner) |
| `danger` | #A61B1B | Delete text and borders |
| `danger-line` | #F2C4C4 | Delete-account card border |
| `red-tint` | #FDECEC | Red tint backgrounds |
| `success` | #1F6B45 | "All progress saved", "Active", "What went well" |
| `nav-text` | #D9D5CE | Sidebar link text |
| `nav-muted` | #A8A39B | Sidebar tagline, dark-card muted text |
| `dark-muted` | #BDB8B0 | Muted text on the dark hero |
| `dark-line` | #2B2B2B / #2E2E2E / #3A3A3A | Lines and borders on dark surfaces |
| `dark-raised` | #1E1E1E / #222222 / #232323 | Raised elements on dark surfaces |

White text on #FF6A00 fails contrast; orange buttons always use `ink` text.

### 2.2 Type, shape and icons
- Font: Plus Jakarta Sans 400, 500, 600, 700, 800 (Google Fonts), fallback system-ui.
- Sizes used: page title 30/800 (interview title 24/800); section title 19/700; hero title 24/800; body 14–15; labels 12–13/600–700; question text 24/700, line-height 1.4.
- Letter spacing −0.02em on page titles and the FinReady wordmark.
- Radius: cards 20 px (hero 24 px, topic cards 18 px), buttons 12–14 px, inputs 12–14 px, chips and pills 999 px, small labels 6 px.
- Spacing: main padding 32 px 40 px 48 px (interview 28 px top); grid gaps 20 px; card padding 24 px (hero 28 px, Riya card 32 px).
- Icons: 20 px outline icons, stroke 1.8, round caps and joins (Tabler-style paths copied from the mockup HTML); no emoji.
- Avatar: "Riya", original static SVG illustration (in `design/mockups/Main.dc.html` and `Interview.dc.html`), 72 px with 3 px orange ring on Home, 220 px with 5 px orange ring on the interview screen.

### 2.3 Layout
- Sidebar: 248 px, background `ink`, padding 28 px 20 px; light-on-dark logo (`assets/brand/logo-full-reversed.png`) 92 px wide, then "FinReady" 22/800 white and "Finance interview practice" 12 px `nav-muted`; nav links 15 px with 20 px icons, padding 12 px 14 px, radius 12 px; active link background `orange`, text `ink`, weight 700; "Sign out" button at the bottom.
- Content: fills the rest, `canvas` background, flex column with 22 px gaps.
- Laptop-first (1440 px reference); below about 900 px the sidebar stacks above the content and multi-column grids collapse to one column; touch targets at least 44 px.

### 2.4 Suggested Tailwind setup
Put the tokens in `tailwind.config` under `theme.extend.colors` with the names in 2.1, `fontFamily.sans = ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif']`, and radius values `card: 20px`, `hero: 24px`. Arbitrary values (for example `p-[28px]`) are fine where the mockup uses an exact number. Verify the Tailwind version and its configuration method when setting up (the config format differs between major versions).

## 3. Screens

| ID | Screen | Release | Mockup board | Notes |
|---|---|---|---|---|
| P1 | Landing page | R1 | none — Step E | Product intro, sign-in call to action |
| P2 | Sign in | R1 | none — Step E | Email one-time code or Google; code sent, wrong/expired code, Google cancelled |
| P3 | Privacy notice | R1 | none — Step E | What is saved and for how long (DEC-053 text) |
| L1 | Home | R1 lean / later full | Main | See 3.1 |
| L2 | Interview practice — start | R1 | InterviewSetup | See 3.2 |
| L3 | Interview session | R1 | Interview | See 3.3 |
| L4 | History | R1 | History | See 3.4 |
| L5 | Performance | Later (scoring ON) | Performance | Hidden while scoring is OFF |
| L6 | Clear My Doubt | Later | Doubt | Chat list, chat, study notes |
| L7 | Question bank | Later | QuestionBank | PDF, topics, study notes list |
| L8 | My Prep Book | Later | MyBook | Chapters, notes, download |
| L9 | Account | R1 | Account | See 3.5 |
| A1 | Admin settings and feature switches | R1 | none — Step E | Bounds, scoring switch, retention, guardrail and content settings |
| A2 | Admin providers and kill switch | R1 | none — Step E | Only pre-integrated providers |
| A3 | Admin audit log | R1 | none — Step E | Read-only list |
| A6 | Admin topics and parts | R1 | none — Step E | List, create, edit, order, draft/live, split into parts (labels and titles free text), preferred part size, preview as learner |
| A7 | Admin questions | R1 | none — Step E | Filters by topic, part and status (incl. Retired), edit (AI-drafted key points marked), approve, retire, restore, move between parts |
| A8 | Admin import | R1 | none — Step E | Upload, preview (new/changed/unchanged/errors, part assignments and notes), approve or review, confirm; Export current content |
| A9 | Admin flagged messages | R1 | none — Step E | Review messages flagged as abuse or injection (text, category, time, learner), lift a block; each view is logged; text removed after the retention period |
| A10 | Admin AI quality workspace | Later | none | Prompt versions, import/export sheets, run, grade, compare, approve, activate, approved examples |
| A11 | Admin knowledge library | Later | none | Passages and ready answers, approve or retire, usage |
| A4–A5 | Admin insights, shared items | Later | none | Aggregates only; logged reads |

Sidebar order: Home, Interview practice, Clear My Doubt, History, Performance, Question bank, My Prep Book, Account. Items whose feature switch is off are hidden (FR-171). In R1 the learner sidebar shows Home, Interview practice, History, Account.

### 3.1 L1 Home (board "Main")
- Header: "Good evening, Aarav" (30/800; greeting by local time) and "Ready for today's practice?"; right side: streak pill (later release) and account pill (initials circle `blue-tint`/`blue-text` + full name) linking to Account.
- Dark hero card (`ink`, radius 24, padding 28, two equal columns, gap 28):
  - Left: Riya 72 px; "Unfinished interview" orange chip; "Riya saved your place 2 hours ago"; title "Mutual funds mock interview"; "Question 3 of 5 · started on your phone"; 5-segment progress bar (done `orange`, current #7A4A2A, future #333333); "Continue interview →" orange button.
  - Right (left border `dark-line`): "Start a new interview", "Pick a topic and Riya takes it from there."; topic chips (first two topics from the personalised order, "Mixed topics" with orange border, "All topics" text link); "Choose a topic and start →" outlined button.
  - When there is no unfinished interview, the left column invites the first interview instead (Step E state).
- Progress strip (later release, `feature_motivation`): 4 numbers, weekly-goal ring with −/+ (1–14), two badges.
- Recent interviews card (span 2 of 3 columns): topic, date, status chip; "View all history".
- Quick doubt card (later release, `feature_doubt`).
- R1 shows: header (without streak), hero, recent interviews.

### 3.2 L2 Interview practice — start (board "InterviewSetup")
- Header "Interview practice" and "Pick a topic. Riya asks the questions and gives you feedback after every answer."
- Unfinished banner (dark, radius 16): "Unfinished" chip, "Mutual funds · question 3 of 5", "Continue →".
- Grid of 3 columns: topic list spans 2, summary aside spans 1.
- Topic cards: radiogroup, 2 columns, gap 14; each card has a 46 px tile with initials (tile colour from the topic), name 16/700, description 13 px, meta line 12/700 ("Practised 1 time", "In progress", "New for you"); selected card `orange-tint` background with 2 px `orange` border, else white with 2 px `line`.
- Topics come from data (FR-192): any number; personalised order (FR-193); topic with parts shows each part as its own card under the topic name, e.g. "Mutual funds · 1.1" plus the part title when the admin gave one (labels are free text; no fixed "Basics/Advanced" wording, DEC-076); past the threshold show the first topics, "See all topics" and search.
- Aside "Your interview": selected topic name 22/800; list "5 main questions", "Up to 1 follow-up per question", "Feedback after every answer", "Answer by speaking or typing" (the first line shows the number of approved questions of the topic or part, up to the maximum of 10; other numbers from settings; Mixed uses the global default of 5); "Quick voice check" box with "Test microphone" and "Test speaker" and "No microphone? You can still type every answer."; "Start interview →"; "2 of 3 interviews left today".
- States: limit reached (button disabled with explanation), AI unavailable, a topic or part with no approved questions is hidden from learners.
- Mock topic data (from the mockup): FS Financial statements (orange tint), EQ Equities and capital markets (blue), MF Mutual funds (orange), AP AIF and PMS (red), CV Company valuation (blue), TX Taxation (neutral), MX Mixed topics (dark tile, orange text).

### 3.3 L3 Interview session (board "Interview")
- Header: 44 px back button, "Mutual funds mock interview" 24/800, "Question 3 of 5 · you can leave any time, progress is saved"; save-status pill on the right ("All progress saved" in `success`; states: Saving…, Saved, Not saved — retry).
- Step progress: 5 columns, 6 px bars with labels "Q1 · done", "Q2 · done + follow-up", "Q3 · now", "Q4", "Q5".
- Grid of 3: left column spans 2 with two cards; feedback aside spans 1.
- Riya card (dark, padding 32, gap 32, side by side): 220 px Riya, status pill with a 6-bar orange waveform and "Riya is asking", caption "Riya · your AI interviewer"; "Question 3" in `orange-light`; question 24/700; "Play question again" button and "The question is also read aloud."
- Answer card: "Your answer" with Speak/Type segmented control; in Speak mode an orange-tint box with 52 px record button, "Recording stopped · 0:42", "Check the text below and fix anything the microphone misheard."; textarea label "Transcript (you can edit it)" or "Type your answer"; status line "Microphone and playback are working. You can switch to typing at any time."; "Start over" and "Submit answer →".
- Feedback aside: "Feedback · question 2" + "AI-generated" label; topic title; "What went well" (`success`) list; "To make it stronger" (`orange-text`) list; a short "How you answered" note (one or two sentences, `ink-soft`, no score, DEC-073) — NOT in the approved mockup: placement and style need the owner's approval before it is built; blue-tint box "Follow-up you answered" with the follow-up; "See all feedback so far". No score anywhere on this screen (FR-027).
- States: recording, processing, transcript, playback, voice errors (permission denied, no microphone, unsupported), AI retry, conflict message ("This interview was continued on another device. The latest progress has been loaded." with the unsent draft kept visible), off-topic redirect ("please answer the question asked", no strike), refusal for abuse or injection, paused chat after repeated off-topic messages, temporary block message, fixed reply for blank or "I don't know" answers, limit reached, interview complete.

### 3.4 L4 History (board "History")
- Header "Interview history" + retention line (corrected copy, 3.7); filter segmented control All / Completed / In progress.
- Grid of 5: list spans 3, selected-interview aside spans 2.
- Table columns 2.2fr 1.2fr 1.2fr 1.5fr 1.3fr: Topic (with "2 of 5 answered"), Started, Status chip (In progress orange tint, Completed blue tint), Available until, Actions (Resume/Open link and a red delete icon button with label "Delete … interview"); selected row `orange-tint`.
- Aside: "Completed · 12 Oct 2026", topic, "AI-generated feedback" label, numbered questions each with one feedback line and "+ 1 follow-up" in blue; "Open full review" dark button. Add "Compare last 2 tries" when a topic has two attempts (FR-144 behaviour; layout in Step E).
- Available-until dates follow the 90-day full-detail rule.

### 3.5 L9 Account (board "Account")
- Header "Account", "Your profile, preferences and data."; 2-column grid of 4 cards.
- Profile: 64 px initials circle, name, email, "Display name" input, "Sign-in methods" rows (Email one-time code — Active; Google — Connected).
- Preferences: "Default answer mode" select (Speak/Type); "Weekly goal (interviews per week)" number input 1–14 with hint (shown when motivation ships); "Read questions aloud automatically" checkbox with orange accent.
- Your data: three tiles (orange tint, blue tint, neutral) with corrected values (3.7), explanation paragraph, "Read the privacy notice".
- Delete account: border `danger-line`, red title, warning text, outlined red "Delete my account" button opening a confirmation dialog.
- In R1, the "Chats and notes" tile is hidden until Clear My Doubt ships.

### 3.6 Later-release screens
Build them from their boards when their release starts: Performance (average ring, best/weakest topic, biggest improvement, last-5 bar chart, rubric skills, per-topic table with Compare tries and Re-attempt, latest interview breakdown), Clear My Doubt (chat list with "See more chats", chat with listen/rate/share/delete, Create study notes), Question bank (PDF hero, topics covered, peek inside, "Your study notes" with book status), My Prep Book (cover and title, contents with chapter up/down, chapter notes with up/down, move, remove, personal note, not-in-book tray, Download whole book).

### 3.7 Copy corrections over the mockups (DEC-069, wording to confirm — OD-24)
| Screen | Mockup text | Build text |
|---|---|---|
| History header | "Interviews are kept for 1 year, then deleted automatically." | "Full interview details are kept for 90 days, and your last 2 tries of each topic stay for comparison. Your progress summary is kept for 1 year." |
| History "Available until" | 1 year after the date | 90 days after completion (or last activity) |
| Account "Your data" | Interviews — 1 year | Interview details — 90 days; Progress summary — 1 year |
Numbers come from settings, not hard-coded text.

## 4. Shared components
Sidebar; page header; account pill; streak pill (later); save-status pill; step progress; Riya avatar (two sizes) with speaking indicator; voice control (mic, recording, transcript, playback); segmented control; topic card and topic chip; summary aside; feedback panel; status chip; "AI-generated" label; error banner with retry; empty state; confirmation dialog; table row; progress strip, goal ring, badge (later).

## 5. Routes (proposed)
`/` landing, `/sign-in`, `/privacy`, `/home`, `/interview` (start), `/interview/:id` (session), `/history`, `/history/:id`, `/account`; later `/doubt`, `/doubt/:id`, `/performance`, `/question-bank`, `/book`; admin `/admin/settings`, `/admin/providers`, `/admin/audit`, `/admin/topics`, `/admin/questions`, `/admin/import`. Admin routes are also protected on the server; hiding them is not security.

## 6. Data layer rule
Every screen reads and writes through one data module (for example `src/data/api.js`) with functions such as `getHome()`, `listTopics()`, `startInterview(topicId)`, `getInterview(id)`, `submitAnswer(id, answer, idempotencyKey)`, `listHistory(filter)`, `deleteInterview(id)`, `getAccount()`, `updatePreferences()`, `getFeatureFlags()`. In Step D it returns mock data copied from the mockups (Aarav Kapoor, the 7 topics, the mutual funds interview at question 3, the history rows); later the same functions call the real API. Screens never call providers directly. Mock functions should also simulate states (saving, save failed, conflict, AI error, limit reached) so every state can be shown.

## 7. Feature flags in the frontend
`getFeatureFlags()` returns the switches from `app_settings`. The sidebar, Home sections and routes for Clear My Doubt, Study Notes, Question bank page, Performance, My Prep Book and motivation render only when their flag is on (FR-170–171). In R1 they are off.

## 8. Visual QA checklist (before each screen is called done)
- Side-by-side with the PDF page at 1440 px wide: layout, spacing, colours, font sizes and weights, radius, copy.
- Text contrast at least 4.5:1; focus visible; keyboard order sensible; icon-only buttons labelled.
- Works at 1280, 1024 and 390 px widths without horizontal scrolling.
- All states from section 3 can be shown with mock data.
- Screenshot saved in the pull request for the owner's review.

## 9. Suggested project structure (frontend)
`apps/web/` with `src/pages/` (one file per screen), `src/components/`, `src/data/` (api module + mock data), `src/assets/` (logos, Riya SVG), `src/styles/`. Final structure is set in Step D.

---
**Change note (v0.4, 2026-10-17):** Parts shown as cards under the topic with free-text labels; start-page question count from the topic or part (DEC-076); "How you answered" note proposed in the feedback aside (needs approval); additional guardrail states (DEC-073, DEC-074, DEC-083).

**Change note (v0.3, 2026-10-16):** Build-ready detail for R1 screens from the mockup sources: full colour token table, type, spacing, layout, screen-by-screen content and states, admin content screens (A6–A8), copy corrections for retention (DEC-069), routes, data-layer functions, feature flags, visual QA checklist, authority order PDF → HTML sources → this spec.

**Change note (v0.2, 2026-10-16):** Aligned to the approved mockups; releases per screen.

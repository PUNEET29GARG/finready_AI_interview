# Question Bank & Content Governance (D27)
## AI Banking & Finance Interview Practice Platform

**Status:** Draft v0.2 — template columns awaiting owner approval  
**Last updated:** 2026-10-17  
**Decisions:** DEC-013, DEC-057, DEC-059, DEC-060, DEC-061, DEC-062, DEC-063, DEC-076, DEC-084; OD-15 (OD-21 resolved)  
**Requirements:** FR-180–197, FR-061, FR-232–234, FR-236  
**Template file:** `templates/FinReady_content_import_template_DRAFT.xlsx`

## 1. Purpose
Explain how interview content (topics, parts, questions, expert answers, key points, follow-up hints) is prepared, imported, reviewed, changed and retired, so that learners only ever see reviewed content and every change is traceable. The professional term for this kind of system is a content management system (CMS); ours is a small one inside the admin panel.

## 2. Roles
| Role | Does | App access |
|---|---|---|
| Owner | Supplies finance decks, approves content rules, final say on quality | Admin |
| Finance content expert | Prepares the spreadsheet (questions, expert answers, key points, hints); reviews exported sheets, including AI-drafted key points and later prompt proposals and graded outputs | None needed |
| Administrator | Imports, reviews the preview (including part assignments), approves or sends to review, edits, retires, publishes; exports current content for the expert; later also grades prompt outputs and approves prompt versions | Admin |
| AI (via the backend) | Drafts key points when blank (DEC-061); later may draft questions from decks for human review | None |

## 3. Content model
- Topic → optional parts → questions. A topic can be split into parts of about 5 questions; each part is its own interview (DEC-063, DEC-076).
- Example: topic "Mutual funds" with 12 questions is split into parts 1.1 (5 questions), 1.2 (5) and 1.3 (2). Labels and titles are free text chosen by the admin; there is no fixed wording such as "Basics". An interview on a part asks all its approved questions, up to a maximum of 10.
- "Mixed topics" is not content; the backend mixes approved questions across live topics.
- R1 topics (from the mockups, final list depends on decks): Financial statements (FS), Equities and capital markets (EQ), Mutual funds (MF), AIF and PMS (AP), Company valuation (CV), Taxation (TX), plus Mixed (MX).

```mermaid
flowchart LR
    G[Topic: Mutual funds<br/>split into parts] --> P1[Part 1.1<br/>MF-001 to MF-005]
    G --> P2[Part 1.2<br/>MF-006 to MF-010]
    G --> P3[Part 1.3<br/>MF-011, MF-012]
    T[Topic: Taxation<br/>no parts] --> Q3[TX-001 ...]
```

### 3.1 How parts are assigned (DEC-076)
- A part has a label (free text, for example 1.1), an optional title, and a preferred size (admin setting, default 5). A part may hold 1 to 10 questions.
- In the Questions tab, a blank `part_label` means automatic. Questions are placed in sheet order: into the last part until it holds the preferred size, then into a new part with the next label (1.3 becomes 1.4). A filled `part_label` always wins.
- Worked example: parts hold 5, 5 and 2 questions. Importing 4 questions with a blank part puts 3 into 1.3 (now 5) and 1 into a new 1.4.
- The preview shows every assignment and every new part; the admin can change any row before confirming. Existing questions are never moved automatically, retired questions do not count toward size, and question IDs never change when parts change.
- Preview notes (never blocking): a part with fewer than 3 questions ("short part") and a part with more than 10 ("only 10 will be asked, preferring ones the learner has not seen").
- Topics that are not split behave the same way: all approved questions up to the maximum of 10.

```mermaid
flowchart TD
    A[New question row] --> B{part_label filled?}
    B -- yes --> C[Use that part<br/>create it if new]
    B -- no --> D{Topic split into parts?}
    D -- no --> E[Belongs to the topic itself]
    D -- yes --> F{Last part below<br/>preferred size?}
    F -- yes --> G[Add to last part]
    F -- no --> H[Create next part label<br/>and add to it]
    C --> I[Shown in preview;<br/>admin can override]
    G --> I
    H --> I
    E --> I
```


## 4. Import template (DRAFT — columns awaiting approval)

### 4.1 Topics tab
| Column | Required | Allowed values / rule | Example |
|---|---|---|---|
| `topic_slug` | Yes | lowercase letters, digits, hyphens; unique; never changed once used | `mutual-funds` |
| `topic_name` | Yes | ≤ 60 characters | Mutual funds |
| `description` | Yes | ≤ 120 characters, shown on the topic card | Fund types, NAV, expense ratio, SIPs. |
| `tile_initials` | Yes | 2 letters | MF |
| `tile_colour` | Yes | orange, blue, red, neutral, dark | orange |
| `status` | Yes | draft, live | live |
| `display_order` | No | Whole number; blank = automatic | |
| `split_into_parts` | No | yes or no (default no). When yes, learners pick a part instead of the topic | yes |

### 4.1a Parts tab (optional)
| Column | Required | Allowed values / rule | Example |
|---|---|---|---|
| `topic_slug` | Yes | Must exist in the Topics tab or the app, and be split into parts | mutual-funds |
| `part_label` | Yes | Free text, unique within the topic | 1.1 |
| `part_title` | No | ≤ 40 characters, free text | Fund types and NAV |
| `status` | No | draft, live (default live) | live |

Parts created automatically by an import appear in the preview without a title; the admin can name them in the admin screens or add them to this tab later.

### 4.2 Questions tab
| Column | Required | Allowed values / rule | Example |
|---|---|---|---|
| `question_id` | Yes | Unique, never reused or changed; prefix by topic | MF-001 |
| `topic_slug` | Yes | Must exist in the Topics tab or in the app | mutual-funds |
| `part_label` | No | Blank = automatic when the topic is split into parts (section 3.1); otherwise the part's label | 1.2 |
| `question_text` | Yes | ≤ 500 characters; one clear question | What is an expense ratio…? |
| `expert_answer` | Yes for approval | Guideline 80–250 words; ≤ 3,000 characters | The expense ratio is… |
| `key_points` | No | 3–6 short points separated by a vertical bar; blank → AI drafts once | Annual fee as a % of assets \| … |
| `difficulty` | Yes | basic, intermediate, advanced | basic |
| `followup_hints` | No | ≤ 500 characters; what a good follow-up could probe | Ask how direct and regular plans differ |
| `status` | Yes | draft, in_review, approved, retired (default in_review) | in_review |
| `include_in_pdf` | Yes | yes, no | yes |
| `source_reference` | No (proposed) | Deck and slide; never shown to learners | Deck 3, slide 12 |
| `review_by` | No (proposed) | Date for time-sensitive content (tax rates, regulations) | 2027-03-31 |

### 4.3 Validation rules
- Required columns present; unknown columns reported as a warning and ignored.
- Allowed values only; lengths within limits; dates valid.
- Duplicate `question_id` or `topic_slug` within the file is an error.
- A question whose `topic_slug` is unknown is an error.
- A `part_label` on a topic that is not split into parts is an error; a blank `part_label` on such a topic is ignored.
- A `part_label` that is not in the Parts tab or the app creates a new part (shown in the preview).
- `approved` without an `expert_answer` is an error.
- Rows with errors are listed with row number and reason; the admin fixes the file or skips those rows.

## 5. Import workflow

```mermaid
flowchart TD
    A[Expert fills the template] --> B[Admin uploads in Admin > Import]
    B --> C[Backend validates every row]
    C --> D[Preview: new, changed with fields highlighted,<br/>unchanged, errors, part assignments and notes]
    D --> E{Admin decision per row or all}
    E -- approve --> F[Status approved]
    E -- review --> G[Status in_review]
    E -- skip --> H[Row ignored]
    F --> I[Admin confirms import]
    G --> I
    I --> J[Save all in one transaction<br/>match by question_id]
    J --> K{Save ok?}
    K -- no --> L[Roll back everything, show retry]
    K -- yes --> M[Audit log + import batch counts]
    M --> N[AI drafts missing key points once<br/>marked AI-drafted]
    N --> O[Approved questions in live topics<br/>reach learners]
```
- Questions not in the sheet are never touched (FR-187).
- Re-importing the same file changes nothing ("unchanged" rows).
- Admins can export current content (topics, parts, questions with expert answers and key points) to this format, so the expert can see AI-drafted key points and edit offline (proposed, DEC-084).

## 6. Status meanings
```mermaid
stateDiagram-v2
    [*] --> draft
    draft --> in_review
    in_review --> approved
    in_review --> draft
    approved --> in_review
    approved --> retired
    retired --> approved: restore
```
| Status | Learners see it? | In PDF? | Notes |
|---|---|---|---|
| draft | No | No | Being written |
| in_review | No | No | Waiting for an admin check |
| approved | Yes, in live topics | If `include_in_pdf` | Needs an expert answer |
| retired | Only in their past interviews within retention | No | Never deleted; admin "Retired" filter; can be restored |

## 7. Editing rules (DEC-059)
- Editing a question's text, expert answer or key points replaces them everywhere, including learners' past interviews still within retention.
- The audit log keeps who changed what, with old and new values.
- If the meaning of a question changes, retire it and add a new question with a new ID — otherwise old feedback would no longer match the question shown.

## 8. Writing guidelines for experts
- One idea per question; interview-style wording.
- Expert answer: what a strong candidate would say, plain English, Indian context where relevant (SEBI, RBI, Indian tax), 80–250 words.
- Key points: the 3–6 things an interviewer listens for; these drive the feedback.
- Follow-up hints: what to probe next (a "why", an example, a trade-off).
- Mark time-sensitive facts with `review_by` (tax slabs, limits, regulations change).
- Do not copy third-party copyrighted text; summarise in your own words.
- No personal investment advice.

## 9. Using the owner's decks (OD-15)
1. Owner shares decks (upload or a folder on the laptop).
2. The assistant reads them and drafts questions, expert answers, key points and hints into the template, with `source_reference` for each row and status `in_review`. Nothing is claimed as reviewed until the owner or expert checks it.
3. The expert reviews and corrects the sheet.
4. Admin imports and approves.
Decks have not been supplied yet.

## 10. The 50-question PDF (later release)
- Built from approved questions with `include_in_pdf` = yes, balanced across topics (about 7 per R1 topic plus extras).
- An admin publishes a PDF version; downloads reuse it; the version and date are shown.
- Retired questions drop out at the next published version.

## 11. Open items
- Approve the template columns (Topics, Parts and Questions tabs; `questions_per_interview` and the group and part columns on Topics were replaced by `split_into_parts`, the Parts tab and `part_label` on Questions), including the proposed `source_reference` and `review_by`.
- (Resolved 2026-10-17) Question selection and parts: DEC-076.
- (Resolved 2026-10-17) AI-drafted key points approved: DEC-061.
- Decks and the final R1 topic list; number of questions per topic (suggested at least 10 per topic so re-attempts get fresh questions).

---
**Change note (v0.2, 2026-10-17):** Parts redesigned (DEC-076): Parts tab, `split_into_parts`, `part_label` on Questions, automatic assignment with preview and notes, flowchart; `questions_per_interview` removed; export (DEC-084); roles updated; template file rebuilt.

**Change note (v0.1, 2026-10-16):** First draft: roles, content model, template columns with rules, validation, import workflow, status lifecycle, edit-replace rule, writing guidelines, deck process, PDF selection; draft template file added.

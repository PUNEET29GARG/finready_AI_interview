# Mockup source files — FinReady UI Mockups

These are the source files of the approved mockups (DEC-056), exported from the "FinReady UI Mockups" design canvas on 2026-10-16. They are reference material for building the frontend, not application code.

## Authority
1. The owner's "FinReady UI Mockup" PDF (last updated) is the visual truth.
2. These HTML files give the exact values behind it: colours, font sizes and weights, spacing, radius, copy text, icon SVG paths and the Riya avatar SVG.
3. `docs/FRONTEND_SPEC.md` adds tokens, states, release rules and copy corrections (section 3.7).

## How to read them
- Each `*.dc.html` file is one screen (board). The layout is plain HTML with inline styles inside an `<x-dc>` element.
- `{{name}}` placeholders, `<sc-for>` loops and `<sc-if>` blocks are filled by the small script at the bottom of each file (`class Component extends DCLogic`). That script holds the mock data shown in the mockup (topics, history rows, weekly goal logic).
- The files load `./support.js`, which belongs to the design canvas and is not included, so they will not render correctly when opened directly in a browser. Read them in VS Code as source, and use the PDF to see them.
- Image paths starting with `/_blob/` point to canvas uploads. Use the files in `assets/brand/` instead:

| Canvas path | Use this file |
|---|---|
| `/_blob/4b7885aa28c1bead5ecd885362a951dd` | `assets/brand/logo-full-reversed.png` (light-on-dark logo, sidebar) |
| `/_blob/affc28dcae6b1e2896152a50b1e1f65f` | `assets/brand/logo-full.png` (full logo, light backgrounds) |
| `/_blob/f77e870c1a9e3820840293b2d1882790` | `assets/brand/logo-mark.png` (logo mark) |

## Boards
| File | Screen | Release |
|---|---|---|
| `Main.dc.html` | Home | R1 (lean) / later (motivation, quick doubt) |
| `InterviewSetup.dc.html` | Interview practice — start | R1 |
| `Interview.dc.html` | Interview session | R1 |
| `History.dc.html` | History | R1 |
| `Account.dc.html` | Account | R1 |
| `Doubt.dc.html` | Clear My Doubt | Later |
| `QuestionBank.dc.html` | Question bank | Later |
| `MyBook.dc.html` | My Prep Book | Later |
| `Performance.dc.html` | Performance | Later (scoring ON) |
| `canvas.json` | Board positions and titles | — |

## Known differences to apply when building
- Retention text on History and Account follows DEC-053 (see FRONTEND_SPEC 3.7).
- Mock names and numbers (Aarav Kapoor, "6 day streak", dates in 2026) are sample data.

# FinReady API (back end)

A Cloudflare Worker with no runtime libraries. Talks to Supabase (database + sign-in) and, later, an AI.

Folders
- src/            the Worker code (routes in handlers.js)
- supabase/migrations/   SQL you run once in the Supabase SQL editor
- content/questions.json starter questions (NEED EXPERT REVIEW)
- evals/ and scripts/    fake-answer checks for the AI feedback
- tests/                 offline tests with a pretend database (npm test)

Commands (run inside this folder)
- npm install
- npm test                 offline tests, no keys needed
- npm run dev              local API at http://localhost:8787
- npm run eval             check AI plumbing with the built-in mock
- npm run eval -- --real   check the real AI (needs a key in .dev.vars)
- npm run deploy           publish to Cloudflare

Secrets: never in Git. Local: .dev.vars. Online: `npx wrangler secret put NAME`.

Endpoints (all need "Authorization: Bearer <Supabase sign-in token>" except health)
GET /api/health, GET /api/health/deep
GET /api/home, GET /api/topics
POST /api/interviews {topicId}; GET /api/interviews/:id; DELETE /api/interviews/:id
POST /api/interviews/:id/answers {answer, idempotencyKey}
GET /api/history?filter=all|completed|in_progress; GET /api/history/:id
GET/PATCH/DELETE /api/account

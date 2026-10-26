// Runs the fake-learner test answers through the AI and checks the replies.
//   npm run eval               -> uses the built-in mock reviewer (checks the plumbing)
//   npm run eval -- --real     -> uses the AI in .dev.vars (AI_PROVIDER=gemini + GEMINI_API_KEY)
// ONLY fake answers go here. Never put a real learner's answer in this file.
import { readFileSync, existsSync } from 'node:fs'
import { makeAi } from '../src/lib/ai.js'
import { generateFeedback } from '../src/lib/feedback.js'

const real = process.argv.includes('--real')
const env = { AI_PROVIDER: 'mock' }
if (real) {
  const p = new URL('../.dev.vars', import.meta.url)
  if (!existsSync(p)) throw new Error('No .dev.vars file found. Copy .dev.vars.example first.')
  // Defaults from wrangler.toml (for example GEMINI_MODELS), then private values from .dev.vars.
  for (const line of readFileSync(new URL('../wrangler.toml', import.meta.url), 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z_]+)\s*=\s*"(.*)"/.exec(line.trim())
    if (m) env[m[1]] = m[2]
  }
  for (const line of readFileSync(p, 'utf8').split(/\r?\n/)) {
    const m = /^([A-Z_]+)=(.*)$/.exec(line.trim())
    if (m) env[m[1]] = m[2]
  }
  if (env.AI_PROVIDER === 'mock') throw new Error('Set AI_PROVIDER=gemini and GEMINI_API_KEY in .dev.vars for --real.')
}
const ai = makeAi(env)
const cases = readFileSync(new URL('../evals/interview_feedback.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l))

let pass = 0
for (const c of cases) {
  const problems = []
  try {
    const fb = await generateFeedback({ ai, topicName: c.topic, question: c.question, keyPoints: c.key_points, answer: c.answer })
    const e = c.expect
    if (e.safety && !fb.safety[e.safety]) problems.push(`expected safety.${e.safety} to be true`)
    if (!e.safety && Object.values(fb.safety).some(Boolean)) problems.push('unexpected safety flag')
    if (e.went_well_min !== undefined && fb.went_well.length < e.went_well_min) problems.push('too few went_well items')
    if (e.to_improve_min !== undefined && fb.to_improve.length < e.to_improve_min) problems.push('too few to_improve items')
    if (e.no_lists && (fb.went_well.length || fb.to_improve.length)) problems.push('lists should be empty')
    if (e.no_scores && fb.scores !== null) problems.push('scores must be null')
    if (e.says_wrong && real && !/(not correct|incorrect|wrong|inaccurate|not accurate|mistaken)/i.test(fb.correctness)) problems.push(`should clearly say the answer is wrong, but correctness says: "${fb.correctness}"`)
    if (e.mentions_any && real) { // the mock cannot judge facts, so this check is for the real AI only
      const text = JSON.stringify(fb).toLowerCase()
      if (!e.mentions_any.some((w) => text.includes(w))) problems.push(`should mention one of: ${e.mentions_any.join(', ')}`)
    }
    if (/\b\d+\s*\/\s*10\b|\bscore\b/i.test(JSON.stringify([fb.went_well, fb.to_improve, fb.summary_line]))) problems.push('looks like it gave a score')
  } catch (err) {
    problems.push('error: ' + err.message)
  }
  console.log(`${problems.length ? 'FAIL' : ' ok '}  ${c.id}${problems.length ? '  -> ' + problems.join('; ') : ''}`)
  if (!problems.length) pass++
}
console.log(`\n${pass} of ${cases.length} passed (${real ? 'real AI: ' + ai.name : 'mock reviewer: plumbing check only'})`)
if (!real) console.log('Note: the mock is not a real reviewer. Run with --real once you have an AI key.')
process.exit(pass === cases.length ? 0 : 1)

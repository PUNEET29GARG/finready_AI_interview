// Prints exactly what we send to the AI for one sample answer. Nothing is sent anywhere.
//   npm run show-request
import { readFileSync } from 'node:fs'
import { SYSTEM_PROMPT } from '../src/prompts/feedback_v3.js'
import { buildUserMessage } from '../src/lib/feedback.js'

const data = JSON.parse(readFileSync(new URL('../content/questions.json', import.meta.url), 'utf8'))
const q = data.mf[0]
console.log('=== PART 1: fixed instruction (same for every answer) ===\n')
console.log(SYSTEM_PROMPT)
console.log('\n=== PART 2: message built for this answer ===\n')
console.log(buildUserMessage({ topicName: 'Mutual funds', question: q.q, keyPoints: q.kp, answer: 'There is no diff btw them.' }))
console.log('\n=== Settings: temperature 0.3, JSON reply, max 2048 tokens. Not sent: name, email, user id, other answers. ===')

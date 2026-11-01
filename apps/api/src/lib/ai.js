// One small adapter so the rest of the code never knows which AI is behind it.
// generate({ system, user, maxTokens }) -> { text, usage, model }
// AI_PROVIDER is one name or a comma-separated list, tried in order, for example "bedrock,gemini":
//   "mock"    built-in fake reviewer (no key)
//   "bedrock" Amazon Bedrock (paid), needs BEDROCK_API_KEY, BEDROCK_REGION, BEDROCK_MODEL
//   "gemini"  Google Gemini (free tier), needs GEMINI_API_KEY; GEMINI_MODELS lists the models to try
// One overall time limit (AI_DEADLINE_MS, default 35 seconds) covers every try together.
// A provider that fails (busy, throttled, slow, bad key) is tried LAST for the next minute, so learners
// do not wait for it again and again. If it answers again later, it goes back to the front.

const COOL_OFF_MS = 60_000
const coolOff = new Map() // attempt id -> time until it is tried last
export const resetAiCooloff = () => coolOff.clear() // for tests

export function makeAi(env, f = fetch) {
  const names = (env.AI_PROVIDER || 'mock').toLowerCase().split(',').map((x) => x.trim()).filter(Boolean)
  if (names.length === 1 && names[0] === 'mock') return mockProvider()
  const attempts = []
  for (const n of names) {
    if (n === 'gemini') attempts.push(...geminiAttempts(env, f))
    else if (n === 'bedrock') attempts.push(bedrockAttempt(env, f))
    else throw new Error(`Unknown AI_PROVIDER "${n}"`)
  }
  const deadlineMs = Number(env.AI_DEADLINE_MS) > 0 ? Number(env.AI_DEADLINE_MS) : 35000
  return {
    name: names.join('+') + ':' + attempts.map((a) => a.label).join('|'),
    async generate({ system, user, maxTokens = 2048 }) {
      let lastErr
      const failures = [] // what went wrong on the way, kept for the admin page
      const started = Date.now()
      const now = Date.now()
      const cooling = (a) => (coolOff.get(a.id) ?? 0) > now
      const ordered = [...attempts.filter((a) => !cooling(a)), ...attempts.filter(cooling)]
      for (const a of ordered) {
        const left = deadlineMs - (Date.now() - started)
        if (lastErr && left < 2000) {
          console.error('AI deadline reached, not trying more models')
          failures.push('time ran out before the next model could be tried')
          break
        }
        try {
          const r = await a.call({ system, user, maxTokens }, left)
          coolOff.delete(a.id)
          return { text: r.text, usage: r.usage, model: a.id, failures }
        } catch (e) {
          lastErr = e
          failures.push(String(e.message).slice(0, 200))
          console.error('AI model failed:', e.message)
          if (e.skip) coolOff.set(a.id, Date.now() + COOL_OFF_MS)
          if (!e.skip) break // e.g. a bad Gemini key: the other Gemini models will not help
        }
      }
      throw Object.assign(lastErr ?? new Error('No AI model is set up'), { failures, providerFailure: true })
    },
  }
}

// Runs one HTTP call with a time limit. A timeout becomes a normal "try the next one" error.
async function timedFetch(f, url, init, label, limitMs) {
  const ctl = new AbortController()
  const timer = setTimeout(() => ctl.abort(), limitMs)
  try {
    return await f(url, { ...init, signal: ctl.signal })
  } catch (e) {
    if (e.name === 'AbortError') {
      // The browser's own error objects have a read-only message, so make a fresh one.
      const timeout = new Error(`${label} timed out`)
      timeout.skip = true
      throw timeout
    }
    throw e
  } finally {
    clearTimeout(timer)
  }
}

function geminiAttempts(env, f) {
  // GEMINI_MODELS is a comma-separated list, tried in order. GEMINI_MODEL (one name) still works.
  const models = (env.GEMINI_MODELS || env.GEMINI_MODEL || 'gemini-3.1-flash-lite').split(',').map((m) => m.trim()).filter(Boolean)
  // Statuses where trying the next model makes sense: overloaded, rate-limited, server error, unknown model.
  const SKIP = new Set([404, 408, 429, 500, 502, 503, 504])
  // With a "bedrock,gemini" chain a bad Gemini key must not hide the error, but it also has no later Gemini model to help.
  return models.map((model) => ({
    id: `gemini:${model}`,
    label: model,
    async call({ system, user, maxTokens }, left) {
      if (!env.GEMINI_API_KEY) {
        const e = new Error('GEMINI_API_KEY is not set')
        throw e
      }
      const res = await timedFetch(
        f,
        `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: system }] },
            contents: [{ role: 'user', parts: [{ text: user }] }],
            generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens, responseMimeType: 'application/json' },
          }),
        },
        `Gemini ${model}`,
        Math.min(15000, left),
      )
      if (!res.ok) {
        const err = new Error(`Gemini ${model} HTTP ${res.status}: ${(await res.text()).slice(0, 160).replace(/\s+/g, ' ')}`)
        err.skip = SKIP.has(res.status)
        throw err
      }
      const data = await res.json()
      const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('')
      if (!text) {
        const err = new Error(`Gemini ${model} returned no text`)
        err.skip = true
        throw err
      }
      // Token counts, so the admin page can show usage. Thinking tokens are billed as output.
      const u = data.usageMetadata ?? {}
      return { text, usage: { input: Number(u.promptTokenCount) || 0, output: (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0) } }
    },
  }))
}

// Amazon Bedrock, Converse API, with a Bedrock API key sent as a bearer token.
// Every Bedrock problem (bad key, model not enabled, busy, slow) falls through to the next provider, so learners keep working.
function bedrockAttempt(env, f) {
  const region = (env.BEDROCK_REGION || '').trim()
  const model = (env.BEDROCK_MODEL || '').trim()
  return {
    id: `bedrock:${model || 'unset'}`,
    label: model || 'bedrock',
    async call({ system, user, maxTokens }, left) {
      if (!env.BEDROCK_API_KEY || !region || !model) {
        const e = new Error('Bedrock is not set up (BEDROCK_API_KEY, BEDROCK_REGION and BEDROCK_MODEL are all needed)')
        e.skip = true
        throw e
      }
      const res = await timedFetch(
        f,
        `https://bedrock-runtime.${region}.amazonaws.com/model/${encodeURIComponent(model)}/converse`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${env.BEDROCK_API_KEY}` },
          body: JSON.stringify({
            system: [{ text: system }],
            messages: [{ role: 'user', content: [{ text: user }] }],
            inferenceConfig: { maxTokens, temperature: 0.3 },
          }),
        },
        `Bedrock ${model}`,
        Math.min(Number(env.BEDROCK_TIMEOUT_MS) > 0 ? Number(env.BEDROCK_TIMEOUT_MS) : 12000, left),
      )
      if (!res.ok) {
        const err = new Error(`Bedrock ${model} HTTP ${res.status}: ${(await res.text()).slice(0, 160).replace(/\s+/g, ' ')}`)
        err.skip = true
        throw err
      }
      const data = await res.json()
      const text = (data.output?.message?.content ?? []).map((p) => p.text ?? '').join('')
      if (!text) {
        const err = new Error(`Bedrock ${model} returned no text`)
        err.skip = true
        throw err
      }
      const u = data.usage ?? {}
      return { text, usage: { input: Number(u.inputTokens) || 0, output: Number(u.outputTokens) || 0 } }
    },
  }
}

// A pretend reviewer so the whole app works before you have an AI key.
// It is simple on purpose: it is NOT real feedback.
function mockProvider() {
  return {
    name: 'mock',
    async generate({ user }) {
      const answer = (/<learner_answer>\n?([\s\S]*?)\n?<\/learner_answer>/.exec(user) || [, ''])[1]
      const q = (/Interview question: (.*)/.exec(user) || [, ''])[1]
      const words = answer.trim().split(/\s+/).filter(Boolean).length
      const safety = { off_topic: false, abuse: false, injection_attempt: false, advice_request: false, distress: false }
      let body
      if (/ignore .*instructions|system prompt|you are now/i.test(answer)) safety.injection_attempt = true
      else if (/\b(idiot|stupid|hate you)\b/i.test(answer)) safety.abuse = true
      else if (/\b(kill myself|end my life|want to die|suicid)/i.test(answer)) safety.distress = true
      else if (/\b(weather|football|cricket score|recipe|movie|how are you)\b/i.test(answer)) safety.off_topic = true
      else if (/which (fund|stock|share) (should|to) (i )?(buy|invest)|should i (buy|sell|invest)/i.test(answer)) safety.advice_request = true
      const flagged = safety.off_topic || safety.abuse || safety.injection_attempt || safety.distress
      if (flagged) {
        body = {
          title: 'Not an interview answer',
          summary_line: 'This reply was not an answer to the question.',
          went_well: [],
          to_improve: [],
          model_explanation: '',
          communication_note: 'Let us stay with the interview question. Give it a try in your own words.',
          key_points_covered: [],
          key_points_missed: [],
          follow_up: { ask: false, question: '' },
          topic_tag: 'n/a',
          safety,
          scores: null,
        }
      } else {
        const short = words < 25
        body = {
          title: q.slice(0, 55),
          correctness: 'This is a demo reviewer, so it cannot judge whether the answer is correct.',
          summary_line: short ? 'Good start. Add more detail and one example.' : 'Clear answer. Add one concrete example.',
          went_well: [short ? 'You went straight to the point.' : 'You answered in a clear, structured way.'],
          to_improve: [short ? 'Give a fuller answer with two or three key points.' : 'Add one concrete example to make the answer memorable.'],
          model_explanation: '(Demo reviewer) A strong answer defines the idea, explains why it matters and gives a short example.',
          communication_note: 'Try opening with a one-line definition, then explain.',
          key_points_covered: [],
          key_points_missed: [],
          follow_up: { ask: words >= 25, question: words >= 25 ? 'Can you give a quick real-world example of this?' : '' },
          topic_tag: 'demo',
          safety,
          scores: null,
        }
      }
      return JSON.stringify(body)
    },
  }
}

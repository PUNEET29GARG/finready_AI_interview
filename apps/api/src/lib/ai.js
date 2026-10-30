// One small adapter so the rest of the code never knows which AI is behind it.
// generate({ system, user, maxTokens }) -> text
// Providers: "mock" (built in, no key) and "gemini".

export function makeAi(env, f = fetch) {
  const provider = (env.AI_PROVIDER || 'mock').toLowerCase()
  if (provider === 'mock') return mockProvider()
  if (provider === 'gemini') return geminiProvider(env, f)
  throw new Error(`Unknown AI_PROVIDER "${env.AI_PROVIDER}"`)
}

function geminiProvider(env, f) {
  // GEMINI_MODELS is a comma-separated list, tried in order. GEMINI_MODEL (one name) still works.
  const models = (env.GEMINI_MODELS || env.GEMINI_MODEL || 'gemini-3.1-flash-lite').split(',').map((m) => m.trim()).filter(Boolean)
  // Statuses where trying the next model makes sense: overloaded, rate-limited, server error, unknown model.
  const SKIP = new Set([404, 408, 429, 500, 502, 503, 504])
  // One overall time limit for all the models together (default 25 seconds), so a learner never waits 3 x 15 seconds.
  const deadlineMs = Number(env.AI_DEADLINE_MS) > 0 ? Number(env.AI_DEADLINE_MS) : 25000

  async function callModel(model, { system, user, maxTokens }, limitMs = 15000) {
    const ctl = new AbortController()
    const timer = setTimeout(() => ctl.abort(), Math.min(15000, limitMs))
    try {
      const res = await f(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'x-goog-api-key': env.GEMINI_API_KEY },
        signal: ctl.signal,
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: system }] },
          contents: [{ role: 'user', parts: [{ text: user }] }],
          generationConfig: { temperature: 0.3, maxOutputTokens: maxTokens, responseMimeType: 'application/json' },
        }),
      })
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
      const usage = { input: Number(u.promptTokenCount) || 0, output: (Number(u.candidatesTokenCount) || 0) + (Number(u.thoughtsTokenCount) || 0) }
      return { text, usage }
    } catch (e) {
      if (e.name === 'AbortError') {
        // The browser's own error objects have a read-only message, so make a fresh one.
        const timeout = new Error(`Gemini ${model} timed out`)
        timeout.skip = true
        throw timeout
      }
      throw e
    } finally {
      clearTimeout(timer)
    }
  }

  return {
    name: `gemini:${models.join('|')}`,
    async generate({ system, user, maxTokens = 2048 }) {
      if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set')
      let lastErr
      const started = Date.now()
      for (const model of models) {
        const left = deadlineMs - (Date.now() - started)
        if (lastErr && left < 2000) {
          console.error('AI deadline reached, not trying more models')
          break
        }
        try {
          const r = await callModel(model, { system, user, maxTokens }, left)
          return { text: r.text, usage: r.usage, model: `gemini:${model}` }
        } catch (e) {
          lastErr = e
          console.error('AI model failed:', e.message)
          if (!e.skip) break // e.g. a bad API key: other models will not help
        }
      }
      throw lastErr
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

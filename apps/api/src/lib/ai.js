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
  const model = env.GEMINI_MODEL || 'gemini-3.1-flash-lite'
  return {
    name: `gemini:${model}`,
    async generate({ system, user, maxTokens = 2048 }) {
      if (!env.GEMINI_API_KEY) throw new Error('GEMINI_API_KEY is not set')
      const ctl = new AbortController()
      const timer = setTimeout(() => ctl.abort(), 25000)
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
        if (!res.ok) throw new Error(`Gemini HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
        const data = await res.json()
        const text = (data.candidates?.[0]?.content?.parts ?? []).map((p) => p.text ?? '').join('')
        if (!text) throw new Error('Gemini returned no text')
        return text
      } finally {
        clearTimeout(timer)
      }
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
      const safety = { off_topic: false, abuse: false, injection_attempt: false, advice_request: false }
      let body
      if (/ignore .*instructions|system prompt|you are now/i.test(answer)) safety.injection_attempt = true
      else if (/\b(idiot|stupid|hate you)\b/i.test(answer)) safety.abuse = true
      else if (/\b(weather|football|cricket score|recipe|movie|how are you)\b/i.test(answer)) safety.off_topic = true
      else if (/which (fund|stock|share) (should|to) (i )?(buy|invest)|should i (buy|sell|invest)/i.test(answer)) safety.advice_request = true
      const flagged = safety.off_topic || safety.abuse || safety.injection_attempt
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

import { createRouter } from './router.js'
import { ApiError } from './lib/http.js'
import { getUser, deleteAuthUser } from './lib/supabase.js'
import { makeAi } from './lib/ai.js'
import { generateFeedback, generateFollowUpFeedback } from './lib/feedback.js'
import { MAX_ANSWER_CHARS, MAX_STRIKES_PER_DAY, looksLikeDistress, looksLikeInjection, looksLikeSmallTalk } from './lib/guard.js'
import { istDay } from './lib/dates.js'
import { clearCaches, getCached, setCached } from './lib/cache.js'

export const router = createRouter()
const eq = (v) => `eq.${v}`
const num = (v, d) => (Number.isFinite(Number(v)) && Number(v) > 0 ? Number(v) : d)

// ---------- helpers ----------

export async function authenticate(req, env, f) {
  const m = /^Bearer (.+)$/.exec(req.headers.get('Authorization') || '')
  if (!m) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in to continue.')
  const token = m[1]
  const hit = getCached('u:' + token) // remembered for 60 seconds to save a round trip
  if (hit) return hit
  const u = await getUser(env, token, f)
  if (!u?.id) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in again.')
  setCached('u:' + token, u, 60_000)
  return u
}

const cap = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s)
function defaultName(user) {
  const meta = user.user_metadata || {}
  return (meta.full_name || meta.name || cap((user.email || '').split('@')[0]) || 'Learner').trim().slice(0, 80)
}
const initialsOf = (name) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((s) => s[0].toUpperCase()).join('') || 'U'

export async function ensureProfile(ctx) {
  const { db, user } = ctx
  const hit = getCached('p:' + user.id)
  if (hit) {
    ctx.profile = hit
    return
  }
  let [p] = await db.select('profiles', { filters: { id: eq(user.id) }, limit: 1 })
  if (!p) {
    ;[p] = (await db.insert('profiles', [{ id: user.id, name: defaultName(user) }], { ignoreDuplicates: true })) ?? []
    if (!p) [p] = await db.select('profiles', { filters: { id: eq(user.id) }, limit: 1 })
  }
  // Keep the learner's email on the profile so admin pages can show who is who.
  if (user.email && p && p.email !== user.email) {
    try {
      await db.update('profiles', { id: eq(user.id) }, { email: user.email })
      p = { ...p, email: user.email }
    } catch (e) {
      console.error('email sync failed:', e.message)
    }
  }
  setCached('p:' + user.id, p, 60_000)
  ctx.profile = p
}

async function topicRows(db) {
  const hit = getCached('topics')
  if (hit) return hit
  const rows = await db.select('topics', { filters: { active: 'eq.true' }, order: 'sort_order.asc' })
  setCached('topics', rows, 300_000) // topics rarely change
  return rows
}
const nameMap = (topics) => Object.fromEntries(topics.map((t) => [t.id, t.name]))

const rowOf = (i, names) => ({
  id: i.id,
  topicId: i.topic_id,
  topic: names[i.topic_id] ?? 'Interview',
  started: i.created_at.slice(0, 10),
  status: i.status,
  answered: i.current_index,
  total: i.total,
  availableUntil: i.expires_at.slice(0, 10),
})

async function loadInterview(ctx, id) {
  const [i] = await ctx.db.select('interviews', { filters: { id: eq(id), user_id: eq(ctx.user.id) }, limit: 1 })
  if (!i) throw new ApiError(404, 'NOT_FOUND', 'We could not find this interview.')
  return i
}

const clientFeedback = (a, q) => ({
  skipped: a.feedback.skipped === true,
  title: a.feedback.title,
  summary: a.feedback.summary_line,
  correctness: a.feedback.correctness ?? '',
  wentWell: a.feedback.went_well,
  stronger: a.feedback.to_improve,
  followUp: a.feedback.follow_up?.ask ? a.feedback.follow_up.question : null,
  modelExplanation: a.feedback.model_explanation,
  communicationNote: a.feedback.communication_note,
  keyPointsCovered: a.feedback.key_points_covered,
  keyPointsMissed: a.feedback.key_points_missed,
  question: a.question_text,
  answer: a.answer_text,
  // Curated content for this question, from the question snapshot. Empty until an expert has written it.
  expertAnswer: q?.expert_answer ?? null,
  tips: q?.tips ?? [],
  commonMistakes: q?.common_mistakes ?? [],
})

async function attemptsOf(ctx, interviewId) {
  return ctx.db.select('question_attempts', { filters: { interview_id: eq(interviewId), user_id: eq(ctx.user.id) }, order: 'idx.asc' })
}

async function followupsOf(ctx, interviewId) {
  return ctx.db.select('followup_attempts', { filters: { interview_id: eq(interviewId), user_id: eq(ctx.user.id) }, order: 'idx.asc' })
}

// What the learner sees for a follow-up they answered. Null if they skipped it or it was never asked.
const clientFollowUp = (f) =>
  f
    ? {
        question: f.question_text,
        answer: f.answer_text,
        correctness: f.feedback.correctness ?? '',
        wentWell: f.feedback.went_well,
        stronger: f.feedback.to_improve,
        modelExplanation: f.feedback.model_explanation,
        communicationNote: f.feedback.communication_note,
      }
    : null

// `pre` can carry attempts and follow-ups that were already read, which saves a database round trip.
async function interviewView(ctx, i, pre = {}) {
  const [attempts, topics, followups] = await Promise.all([pre.attempts ?? attemptsOf(ctx, i.id), topicRows(ctx.db), pre.followups ?? followupsOf(ctx, i.id)])
  const names = nameMap(topics)
  const followByIdx = Object.fromEntries(followups.map((f) => [f.idx, f]))
  return {
    id: i.id,
    topicId: i.topic_id,
    title: `${names[i.topic_id] ?? 'Interview'} mock interview`,
    status: i.status,
    current: i.current_index,
    questions: i.questions.map((q) => q.text),
    feedback: Object.fromEntries(attempts.map((a) => [a.idx, { ...clientFeedback(a, i.questions[a.idx]), followUpResult: clientFollowUp(followByIdx[a.idx]) }])),
    draft: '',
  }
}

async function usageToday(ctx) {
  const [u] = await ctx.db.select('usage_daily', { filters: { user_id: eq(ctx.user.id), day: eq(istDay(ctx.now)) }, limit: 1 })
  return u ?? { interviews_started: 0, ai_calls: 0, strikes: 0 }
}
const bump = (ctx, { interviews = 0, ai = 0, strikes = 0 }) =>
  ctx.db.rpc('bump_usage', { p_user: ctx.user.id, p_day: istDay(ctx.now), p_interviews: interviews, p_ai: ai, p_strikes: strikes })

// ---------- usage log and events ----------
// Best effort on purpose: if writing a log row fails, the learner's answer must still work.

// Runs a small job after the reply has gone out (in Cloudflare), so the learner does not wait for it.
// Without waitUntil (tests, local scripts) it simply finishes first.
const defer = (ctx, promise) => {
  if (ctx.waitUntil) {
    ctx.waitUntil(promise)
    return undefined
  }
  return promise
}

function logAi(ctx, { interviewId = null, purpose, ok, ms, fb = null, err = null }) {
  return defer(ctx, logAiNow(ctx, { interviewId, purpose, ok, ms, fb, err }))
}
async function logAiNow(ctx, { interviewId, purpose, ok, ms, fb, err }) {
  try {
    const u = fb?.usage ?? err?.usage ?? {}
    await ctx.db.insert('ai_calls', [
      {
        user_id: ctx.user.id,
        interview_id: interviewId,
        purpose,
        model: fb?.model ?? '',
        ok,
        ms,
        input_tokens: u.input ?? 0,
        output_tokens: u.output ?? 0,
        tries: fb?.tries ?? err?.tries ?? 1,
        // A failed call keeps its error. A call that worked after a fallback keeps what went wrong on the way.
        error: err ? [String(err.message ?? err), ...(err.failures ?? [])].join(' | ').slice(0, 500) : fb?.ai_failures?.length ? fb.ai_failures.join(' | ').slice(0, 500) : null,
      },
    ])
  } catch (e) {
    console.error('ai log failed:', e.message)
  }
}

// Events record WHAT happened, never what the learner wrote.
function track(ctx, name, props = {}) {
  return defer(ctx, trackNow(ctx, name, props))
}
// Device and browser come from the browser's own User-Agent line. No IP address is stored.
export function deviceOf(ua = '') {
  const device = /iPad/i.test(ua) ? 'iPad' : /iPhone|iPod/i.test(ua) ? 'iPhone' : /Android/i.test(ua) ? (/Mobile/i.test(ua) ? 'Android phone' : 'Android tablet') : /Windows/i.test(ua) ? 'Windows' : /Macintosh|Mac OS X/i.test(ua) ? 'Mac' : /CrOS/i.test(ua) ? 'Chromebook' : /Linux/i.test(ua) ? 'Linux' : ua ? 'Other' : 'Unknown'
  const browser = /EdgA?\/|Edg\//i.test(ua) ? 'Edge' : /OPR\/|Opera/i.test(ua) ? 'Opera' : /SamsungBrowser/i.test(ua) ? 'Samsung Internet' : /CriOS/i.test(ua) ? 'Chrome (iOS)' : /FxiOS|Firefox/i.test(ua) ? 'Firefox' : /Chrome\//i.test(ua) ? 'Chrome' : /Safari\//i.test(ua) ? 'Safari' : ua ? 'Other' : 'Unknown'
  return { device, browser }
}
async function trackNow(ctx, name, props) {
  try {
    const { device, browser } = deviceOf(ctx.req?.headers?.get('user-agent') ?? '')
    await ctx.db.insert('events', [{ user_id: ctx.user.id, name, props, device, browser }])
  } catch (e) {
    console.error('event failed:', e.message)
  }
}

// An abusive or instruction-changing answer is kept with who sent it. Distress messages are never saved.
const saveFlagged = (ctx, { interviewId, idx, kind, reason, answer }) =>
  defer(
    ctx,
    ctx.db
      .insert('flagged_answers', [{ user_id: ctx.user.id, interview_id: interviewId, idx, kind, reason, answer_text: String(answer).slice(0, 3000) }])
      .catch((e) => console.error('flagged save failed:', e.message)),
  )

// The database returns at most 1000 rows per request, so bigger lists are read page by page.
async function selectAll(db, table, opts, max = 20000) {
  const out = []
  for (let offset = 0; offset < max; offset += 1000) {
    const page = await db.select(table, { ...opts, limit: 1000, offset })
    out.push(...page)
    if (page.length < 1000) break
  }
  return out
}

// Adds one to today's AI-call count without making the learner wait for it.
const bumpAi = (ctx) => defer(ctx, bump(ctx, { ai: 1 }).catch((e) => console.error('usage count failed:', e.message)))

// Shown instead of feedback when a learner seems to be struggling. No strike, no AI feedback.
const DISTRESS_MSG =
  'It sounds like things feel heavy right now, and that matters more than any interview. Please take a break and talk to someone you trust. Practice will be here whenever you are ready.'

const dailyInterviews = (ctx) => num(ctx.env.DAILY_INTERVIEWS, 3)
const followUpMin = (ctx) => num(ctx.env.FOLLOWUP_MIN_PERCENT, 55)
const dailyAiCalls = (ctx) => num(ctx.env.DAILY_AI_CALLS, 60)

function shuffle(a) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

// ---------- routes ----------

router.add('GET', '/api/health', async (ctx) => ({ ok: true, time: new Date().toISOString() }), { auth: false })

// Checks the database connection and keys without exposing anything private.
router.add(
  'GET',
  '/api/health/deep',
  async (ctx) => {
    const topics = await topicRows(ctx.db)
    const qs = await ctx.db.select('questions', { select: 'id', limit: 1000 })
    return { ok: true, topics: topics.length, questions: qs.length, aiProvider: ctx.env.AI_PROVIDER || 'mock' }
  },
  { auth: false },
)

router.add('GET', '/api/home', async (ctx) => {
  const { db, user, profile } = ctx
  const [topics, unfinishedRows, recent] = await Promise.all([
    topicRows(db),
    db.select('interviews', { filters: { user_id: eq(user.id), status: eq('in_progress') }, order: 'created_at.desc', limit: 1 }),
    db.select('interviews', { filters: { user_id: eq(user.id), status: eq('completed') }, order: 'created_at.desc', limit: 3 }),
  ])
  const names = nameMap(topics)
  const u = unfinishedRows[0]
  const name = profile.name || defaultName(user)
  return {
    userFirstName: name.split(/\s+/)[0],
    userName: name,
    userInitials: initialsOf(name),
    unfinished: u
      ? {
          id: u.id,
          title: `${names[u.topic_id] ?? 'Interview'} mock interview`,
          step: u.current_index + 1,
          total: u.total,
          note: `Question ${u.current_index + 1} of ${u.total}`,
        }
      : null,
    suggestedTopics: ['fs', 'val', 'mix'].filter((id) => names[id]).map((id) => ({ id, name: names[id] })),
    recent: recent.map((r) => rowOf(r, names)),
  }
})

router.add('GET', '/api/topics', async (ctx) => {
  const { db, user } = ctx
  const [topics, mine, usage] = await Promise.all([
    topicRows(db),
    db.select('interviews', { select: 'id,topic_id,status,current_index,total', filters: { user_id: eq(user.id) }, order: 'created_at.desc', limit: 200 }),
    usageToday(ctx),
  ])
  const names = nameMap(topics)
  const inProgress = mine.find((i) => i.status === 'in_progress')
  return {
    topics: topics.map((t) => {
      const done = mine.filter((i) => i.topic_id === t.id && i.status === 'completed').length
      const running = mine.some((i) => i.topic_id === t.id && i.status === 'in_progress')
      return {
        id: t.id,
        name: t.name,
        initials: t.initials,
        desc: t.description,
        bg: t.bg,
        fg: t.fg,
        meta: running ? 'In progress' : done ? `Practised ${done} time${done === 1 ? '' : 's'}` : 'New for you',
      }
    }),
    unfinished: inProgress
      ? { id: inProgress.id, topicId: inProgress.topic_id, topic: names[inProgress.topic_id] ?? 'Interview', step: inProgress.current_index + 1, total: inProgress.total }
      : null,
    quota: isAdmin(ctx) ? { left: 999, total: 999, unlimited: true } : { left: Math.max(0, dailyInterviews(ctx) - usage.interviews_started), total: dailyInterviews(ctx) },
  }
})

router.add('POST', '/api/interviews', async (ctx, _p, body) => {
  const { db, user } = ctx
  const topicId = typeof body?.topicId === 'string' ? body.topicId : ''
  // These three questions do not depend on each other, so they go to the database together.
  const [[topic], [existing], usage] = await Promise.all([
    db.select('topics', { filters: { id: eq(topicId), active: 'eq.true' }, limit: 1 }),
    db.select('interviews', {
      select: 'id',
      filters: { user_id: eq(user.id), topic_id: eq(topicId), status: eq('in_progress') },
      limit: 1,
    }),
    usageToday(ctx),
  ])
  if (!topic) throw new ApiError(400, 'BAD_REQUEST', 'Pick a topic to start.')
  if (existing) return { id: existing.id }

  if (!isAdmin(ctx) && usage.interviews_started >= dailyInterviews(ctx)) {
    await track(ctx, 'limit_hit', { kind: 'interviews' })
    throw new ApiError(429, 'LIMIT', `You have used all ${dailyInterviews(ctx)} interviews for today. Come back tomorrow.`)
  }

  const filters = { review_status: 'neq.retired' }
  if (topicId !== 'mix') filters.topic_id = eq(topicId)
  // The question bank changes rarely, so it is remembered for two minutes.
  let pool = getCached('pool:' + topicId)
  if (!pool) {
    pool = await db.select('questions', { select: 'id,text,key_points,expert_answer,tips,common_mistakes', filters, limit: 500 })
    setCached('pool:' + topicId, pool, 120_000)
  }
  if (pool.length === 0) throw new ApiError(409, 'NO_QUESTIONS', 'This topic has no questions yet.')
  const picked = shuffle(pool.slice()).slice(0, 5).map((q) => ({
    id: q.id,
    text: q.text,
    key_points: q.key_points,
    expert_answer: q.expert_answer ?? null,
    tips: q.tips ?? [],
    common_mistakes: q.common_mistakes ?? [],
  }))

  const [created] = await db.insert('interviews', [{ user_id: user.id, topic_id: topicId, total: picked.length, questions: picked }])
  await bump(ctx, { interviews: 1 })
  await track(ctx, 'interview_started', { topic: topicId })
  return { id: created.id }
})

router.add('GET', '/api/interviews/:id', async (ctx, { id }) => interviewView(ctx, await loadInterview(ctx, id)))

router.add('POST', '/api/interviews/:id/answers', async (ctx, { id }, body) => {
  const { db, user } = ctx
  const answer = typeof body?.answer === 'string' ? body.answer.trim() : ''
  const key = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey : ''
  if (key.length < 8 || key.length > 100) throw new ApiError(400, 'BAD_REQUEST', 'Something went wrong sending your answer. Reload and try again.')
  if (!answer) throw new ApiError(400, 'EMPTY', 'Write or record an answer first.')
  if (answer.length > MAX_ANSWER_CHARS) {
    throw new ApiError(400, 'TOO_LONG', `Please keep your answer under ${MAX_ANSWER_CHARS} characters. Try the main points only.`)
  }

  // Everything we need to know first is read together in one go: the interview, the duplicate-key
  // check, today's usage, and the answers so far (so the reply can be built without another read).
  const [interview, [dup], usage, attempts, followups, settings] = await Promise.all([
    loadInterview(ctx, id),
    // Same key twice (double click, retry) must not record or charge twice.
    db.select('question_attempts', { select: 'id,interview_id', filters: { user_id: eq(user.id), idempotency_key: eq(key) }, limit: 1 }),
    usageToday(ctx),
    attemptsOf(ctx, id),
    followupsOf(ctx, id),
    getSettings(ctx),
  ])
  const pre = { attempts, followups }
  if (dup) {
    if (dup.interview_id !== interview.id) throw new ApiError(409, 'CONFLICT', 'That answer belongs to a different interview.')
    return interviewView(ctx, interview, pre)
  }

  if (interview.status === 'completed') throw new ApiError(409, 'CONFLICT', 'This interview is already finished.')

  if (!isAdmin(ctx) && usage.strikes >= MAX_STRIKES_PER_DAY) {
    throw new ApiError(403, 'SAFETY_BLOCK', 'Practice is paused for today because of repeated off-topic or unsafe messages. Please come back tomorrow.')
  }
  if (!isAdmin(ctx) && usage.ai_calls >= dailyAiCalls(ctx)) {
    await track(ctx, 'limit_hit', { kind: 'ai' })
    throw new ApiError(429, 'LIMIT', 'You have reached today\'s practice limit. Come back tomorrow.')
  }

  const currentQuestion = interview.questions[interview.current_index]?.text ?? 'the question'
  const offTopicMsg = (lead = 'That does not answer the question.') =>
    `${lead} Riya is here for finance interview practice, so please answer this one: "${currentQuestion}"`
  const unsafeMsg = `Please answer the interview question only: "${currentQuestion}". Abusive messages, or messages that try to change Riya's instructions, are not accepted. Repeating them pauses practice for today.`

  const notice = async (message, strike, reason = strike ? 'unsafe' : 'off_topic') => {
    if (strike) await bump(ctx, { strikes: 1 })
    await track(ctx, 'answer_flagged', { reason })
    if (reason === 'unsafe') await saveFlagged(ctx, { interviewId: interview.id, idx: interview.current_index, kind: 'answer', reason, answer })
    return { ...(await interviewView(ctx, interview, pre)), notice: message }
  }

  if (looksLikeDistress(answer)) {
    return notice(DISTRESS_MSG, false, 'distress')
  }

  if (looksLikeInjection(answer)) {
    return notice(unsafeMsg, true)
  }

  if (looksLikeSmallTalk(answer)) {
    return notice(offTopicMsg('That is a greeting, not an answer.'), false)
  }

  const idx = interview.current_index
  const question = interview.questions[idx]
  if (!question) throw new ApiError(409, 'CONFLICT', 'This interview is already finished.')
  const topics = await topicRows(db)

  let fb
  const t0 = Date.now()
  try {
    fb = await generateFeedback({
      ai: ctx.ai ?? makeAi(ctx.env, ctx.fetch),
      topicName: nameMap(topics)[interview.topic_id] ?? 'Finance',
      question: question.text,
      keyPoints: question.key_points ?? [],
      expertAnswer: question.expert_answer ?? null,
      commonMistakes: question.common_mistakes ?? [],
      answer,
      followUpMinPercent: followUpMin(ctx),
    })
  } catch (e) {
    console.error(e.message)
    await logAi(ctx, { interviewId: interview.id, purpose: 'answer', ok: false, ms: Date.now() - t0, err: e })
    await track(ctx, 'ai_error', { purpose: 'answer' })
    throw new ApiError(502, 'AI_ERROR', 'Riya could not review this answer just now. Try again in a moment. Your typed answer is still on this page.')
  }
  await bumpAi(ctx)
  await logAi(ctx, { interviewId: interview.id, purpose: 'answer', ok: true, ms: Date.now() - t0, fb })
  if (!settings.followUps) fb.follow_up = { ask: false, question: '' } // an admin has switched follow-up questions off

  if (fb.safety.distress) {
    return notice(DISTRESS_MSG, false, 'distress')
  }
  if (fb.safety.injection_attempt || fb.safety.abuse) {
    return notice(unsafeMsg, true)
  }
  if (fb.safety.off_topic) {
    return notice(offTopicMsg(), false)
  }

  const [savedAttempt] = await db.insert('question_attempts', [
    { interview_id: interview.id, user_id: user.id, idx, question_text: question.text, answer_text: answer, feedback: fb, idempotency_key: key },
  ])
  const next = idx + 1
  const done = next >= interview.total
  const updated = await db.update('interviews', { id: eq(interview.id), user_id: eq(user.id), current_index: eq(idx) }, {
    current_index: next,
    status: done ? 'completed' : 'in_progress',
    completed_at: done ? ctx.now.toISOString() : null,
  })
  if (!updated?.length) throw new ApiError(409, 'CONFLICT', 'This interview was changed on another device. Reload to see the latest version.')
  await track(ctx, 'answer_submitted', { topic: interview.topic_id, idx })
  if (done) await track(ctx, 'interview_completed', { topic: interview.topic_id })
  return interviewView(ctx, updated[0], { attempts: [...attempts, savedAttempt], followups })
})

// The learner answers the follow-up question that came with feedback on a main answer.
// The follow-up question is read from what we stored, never from the browser.
router.add('POST', '/api/interviews/:id/followups', async (ctx, { id }, body) => {
  const { db, user } = ctx
  const answer = typeof body?.answer === 'string' ? body.answer.trim() : ''
  const key = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey : ''
  const idx = body?.idx
  if (key.length < 8 || key.length > 100 || !Number.isInteger(idx) || idx < 0) {
    throw new ApiError(400, 'BAD_REQUEST', 'Something went wrong sending your answer. Reload and try again.')
  }
  if (!answer) throw new ApiError(400, 'EMPTY', 'Write or record an answer first.')
  if (answer.length > MAX_ANSWER_CHARS) {
    throw new ApiError(400, 'TOO_LONG', `Please keep your answer under ${MAX_ANSWER_CHARS} characters. Try the main points only.`)
  }

  const [interview, [dup]] = await Promise.all([
    loadInterview(ctx, id),
    db.select('followup_attempts', { select: 'id,interview_id', filters: { user_id: eq(user.id), idempotency_key: eq(key) }, limit: 1 }),
  ])
  if (dup) {
    if (dup.interview_id !== interview.id) throw new ApiError(409, 'CONFLICT', 'That answer belongs to a different interview.')
    return interviewView(ctx, interview)
  }

  const [attempts, followups, usage] = await Promise.all([attemptsOf(ctx, interview.id), followupsOf(ctx, interview.id), usageToday(ctx)])
  const pre = { attempts, followups }
  const attempt = attempts.find((a) => a.idx === idx)
  const already = followups.find((f) => f.idx === idx)
  const fq = attempt?.feedback?.follow_up
  if (!attempt || !fq?.ask || !fq.question) throw new ApiError(409, 'CONFLICT', 'There is no follow-up question to answer here.')

  if (already) return interviewView(ctx, interview, pre) // answered before (for example on another device)

  if (!isAdmin(ctx) && usage.strikes >= MAX_STRIKES_PER_DAY) {
    throw new ApiError(403, 'SAFETY_BLOCK', 'Practice is paused for today because of repeated off-topic or unsafe messages. Please come back tomorrow.')
  }
  if (!isAdmin(ctx) && usage.ai_calls >= dailyAiCalls(ctx)) {
    await track(ctx, 'limit_hit', { kind: 'ai' })
    throw new ApiError(429, 'LIMIT', 'You have reached today\'s practice limit. Come back tomorrow.')
  }

  const offTopicMsg = (lead = 'That does not answer the question.') =>
    `${lead} Riya is here for finance interview practice, so please answer the follow-up: "${fq.question}"`
  const unsafeMsg = `Please answer the follow-up question only: "${fq.question}". Abusive messages, or messages that try to change Riya's instructions, are not accepted. Repeating them pauses practice for today.`
  const notice = async (message, strike, reason = strike ? 'unsafe' : 'off_topic') => {
    if (strike) await bump(ctx, { strikes: 1 })
    await track(ctx, 'answer_flagged', { reason })
    if (reason === 'unsafe') await saveFlagged(ctx, { interviewId: interview.id, idx, kind: 'followup', reason, answer })
    return { ...(await interviewView(ctx, interview, pre)), notice: message }
  }

  if (looksLikeDistress(answer)) return notice(DISTRESS_MSG, false, 'distress')
  if (looksLikeInjection(answer)) return notice(unsafeMsg, true)
  if (looksLikeSmallTalk(answer)) return notice(offTopicMsg('That is a greeting, not an answer.'), false)

  const topics = await topicRows(db)
  const question = interview.questions[idx]
  let fb
  const t0 = Date.now()
  try {
    fb = await generateFollowUpFeedback({
      ai: ctx.ai ?? makeAi(ctx.env, ctx.fetch),
      topicName: nameMap(topics)[interview.topic_id] ?? 'Finance',
      mainQuestion: attempt.question_text,
      mainAnswer: attempt.answer_text,
      followUpQuestion: fq.question,
      expertAnswer: question?.expert_answer ?? null,
      answer,
    })
  } catch (e) {
    console.error(e.message)
    await logAi(ctx, { interviewId: interview.id, purpose: 'followup', ok: false, ms: Date.now() - t0, err: e })
    await track(ctx, 'ai_error', { purpose: 'followup' })
    throw new ApiError(502, 'AI_ERROR', 'Riya could not review this answer just now. Try again in a moment. Your typed answer is still on this page.')
  }
  await bumpAi(ctx)
  await logAi(ctx, { interviewId: interview.id, purpose: 'followup', ok: true, ms: Date.now() - t0, fb })

  if (fb.safety.distress) return notice(DISTRESS_MSG, false, 'distress')
  if (fb.safety.injection_attempt || fb.safety.abuse) return notice(unsafeMsg, true)
  if (fb.safety.off_topic) return notice(offTopicMsg(), false)

  const [savedFollowUp] = await db.insert('followup_attempts', [
    { interview_id: interview.id, user_id: user.id, idx, question_text: fq.question, answer_text: answer, feedback: fb, idempotency_key: key },
  ])
  await track(ctx, 'followup_answered', { topic: interview.topic_id })
  return interviewView(ctx, interview, { attempts, followups: [...followups, savedFollowUp] })
})


// ---------- settings (set by an admin) ----------
const SETTING_DEFAULTS = { showScores: true, followUps: true }
const pickSettings = (v) => ({
  ...(typeof v?.showScores === 'boolean' ? { showScores: v.showScores } : {}),
  ...(typeof v?.followUps === 'boolean' ? { followUps: v.followUps } : {}),
})
async function getSettings(ctx) {
  const hit = getCached('settings')
  if (hit) return hit
  let value = {}
  try {
    const [row] = await ctx.db.select('app_settings', { filters: { key: eq('app') }, limit: 1 })
    value = row?.value ?? {}
  } catch (e) {
    console.error('settings read failed (using defaults):', e.message)
  }
  const out = { ...SETTING_DEFAULTS, ...pickSettings(value) }
  setCached('settings', out, 30_000) // another running copy of the Worker may take up to 30 seconds to notice a change
  return out
}

// ---------- skipping a question ----------
// The learner does not know the answer, or does not want to answer. No AI call and nothing counted against the daily AI limit.
// A skipped question counts as 0 accuracy on the performance page, and the learner is shown the expert answer.
router.add('POST', '/api/interviews/:id/skip', async (ctx, { id }, body) => {
  const { db, user } = ctx
  const key = typeof body?.idempotencyKey === 'string' ? body.idempotencyKey : ''
  if (key.length < 8 || key.length > 100) throw new ApiError(400, 'BAD_REQUEST', 'Something went wrong. Reload and try again.')
  const [interview, [dup], attempts, followups] = await Promise.all([
    loadInterview(ctx, id),
    db.select('question_attempts', { select: 'id,interview_id', filters: { user_id: eq(user.id), idempotency_key: eq(key) }, limit: 1 }),
    attemptsOf(ctx, id),
    followupsOf(ctx, id),
  ])
  const pre = { attempts, followups }
  if (dup) {
    if (dup.interview_id !== interview.id) throw new ApiError(409, 'CONFLICT', 'That belongs to a different interview.')
    return interviewView(ctx, interview, pre)
  }
  if (interview.status === 'completed') throw new ApiError(409, 'CONFLICT', 'This interview is already finished.')
  const idx = interview.current_index
  const question = interview.questions[idx]
  if (!question) throw new ApiError(409, 'CONFLICT', 'This interview is already finished.')
  if (attempts.some((a) => a.idx === idx)) return interviewView(ctx, interview, pre)

  const fb = {
    skipped: true,
    title: 'You skipped this question',
    correctness: 'You skipped this question.',
    summary_line: 'Skipped. Read the strong answer below and try it again later.',
    went_well: [],
    to_improve: [],
    model_explanation: '',
    communication_note: '',
    key_points_covered: [],
    key_points_missed: [],
    follow_up: { ask: false, question: '' },
    topic_tag: '',
    safety: { off_topic: false, abuse: false, injection_attempt: false, advice_request: false, distress: false },
    scores: null,
    assessment: { accuracy: 0, skills: { clarity: null, structure: null, depth: null, examples: null } },
    prompt_version: 'skipped',
    model: 'none',
    usage: { input: 0, output: 0 },
    tries: 0,
  }
  const [savedAttempt] = await db.insert('question_attempts', [
    { interview_id: interview.id, user_id: user.id, idx, question_text: question.text, answer_text: '', feedback: fb, idempotency_key: key },
  ])
  const next = idx + 1
  const done = next >= interview.total
  const updated = await db.update('interviews', { id: eq(interview.id), user_id: eq(user.id), current_index: eq(idx) }, {
    current_index: next,
    status: done ? 'completed' : 'in_progress',
    completed_at: done ? ctx.now.toISOString() : null,
  })
  if (!updated?.length) throw new ApiError(409, 'CONFLICT', 'This interview was changed on another device. Reload to see the latest version.')
  await track(ctx, 'question_skipped', { topic: interview.topic_id, idx })
  if (done) await track(ctx, 'interview_completed', { topic: interview.topic_id })
  return interviewView(ctx, updated[0], { attempts: [...attempts, savedAttempt], followups })
})

// ---------- performance ----------
// Built from the private "assessment" saved with each answer. When an admin switches scores off, this
// endpoint sends no numbers at all (only bands such as "Strong"), so they cannot be read from the browser.
const r1 = (x) => Math.round(x * 10) / 10
const mean = (a) => (a.length ? a.reduce((s, x) => s + x, 0) / a.length : null)
const bandOf = (score10) => (score10 >= 7 ? 'strong' : score10 >= 4.5 ? 'getting_there' : 'needs_work')
const skillBand = (v5) => (v5 >= 4 ? 'strong' : v5 >= 3 ? 'getting_there' : 'needs_work')
const trendOf = (d) => (d === null ? 'first' : d >= 0.5 ? 'improving' : d <= -0.5 ? 'slipping' : 'same')
const SKILL_LABELS = { clarity: 'Clarity', structure: 'Structure', depth: 'Depth of knowledge', examples: 'Use of examples' }
const scoreOf = (a) => (a.feedback?.assessment ? a.feedback.assessment.accuracy / 10 : null)

router.add('GET', '/api/performance', async (ctx) => {
  const uid = ctx.user.id
  const [settings, interviews, attempts, topics] = await Promise.all([
    getSettings(ctx),
    ctx.db.select('interviews', { select: 'id,topic_id,created_at,completed_at', filters: { user_id: eq(uid), status: eq('completed') }, order: 'created_at.asc', limit: 200 }),
    ctx.db.select('question_attempts', { select: 'interview_id,idx,question_text,feedback', filters: { user_id: eq(uid) }, order: 'idx.asc', limit: 3000 }),
    topicRows(ctx.db),
  ])
  const show = settings.showScores
  const num = (x) => (show ? x : null)
  const names = nameMap(topics)
  const byInterview = {}
  for (const a of attempts) (byInterview[a.interview_id] ??= []).push(a)

  const rows = interviews
    .map((i) => {
      const list = byInterview[i.id] ?? []
      const scored = list.map(scoreOf).filter((x) => x !== null)
      return { id: i.id, topicId: i.topic_id, date: (i.completed_at || i.created_at).slice(0, 10), score: scored.length ? r1(mean(scored)) : null, attempts: list }
    })
    .filter((r) => r.score !== null)

  const byTopic = {}
  for (const r of rows) (byTopic[r.topicId] ??= []).push(r)
  const topicList = Object.entries(byTopic).map(([topicId, list]) => {
    const tries = list.slice(-3)
    const latest = tries.at(-1)
    const prev = tries.length > 1 ? tries.at(-2) : null
    const change = prev ? r1(latest.score - prev.score) : null
    const questions = latest.attempts.map((a) => ({
      q: a.question_text,
      scores: tries.map((t) => {
        const m = t.attempts.find((x) => x.question_text === a.question_text)
        const s = m ? scoreOf(m) : null
        return s === null ? null : num(r1(s))
      }),
      band: scoreOf(a) === null ? null : bandOf(scoreOf(a)),
      skipped: a.feedback?.skipped === true,
    }))
    return {
      topicId,
      topic: names[topicId] ?? 'Topic',
      date: latest.date,
      attempts: tries.length,
      latest: num(latest.score),
      change: num(change),
      tries: tries.map((t) => num(t.score)),
      band: bandOf(latest.score),
      trend: trendOf(change),
      questions,
    }
  })

  const withScore = (t) => ({ t, v: byTopic[t.topicId].at(-1).score })
  const ranked = topicList.map(withScore).sort((a, b) => b.v - a.v)
  const best = ranked[0]
  const worst = ranked.length > 1 ? ranked.at(-1) : ranked[0]
  const improved = topicList
    .map((t) => ({ t, d: byTopic[t.topicId].length > 1 ? byTopic[t.topicId].at(-1).score - byTopic[t.topicId].at(-2).score : 0 }))
    .filter((x) => x.d >= 0.5)
    .sort((a, b) => b.d - a.d)[0]

  // Skills: how the answers were given, averaged over the last five completed interviews.
  const recent = rows.slice(-5).flatMap((r) => r.attempts)
  const skills = Object.keys(SKILL_LABELS).map((k) => {
    const vals = recent.map((a) => a.feedback?.assessment?.skills?.[k]).filter((v) => Number.isFinite(v))
    const v = vals.length ? r1(mean(vals)) : null
    return { key: k, label: SKILL_LABELS[k], value: v === null ? null : num(v), band: v === null ? null : skillBand(v) }
  })

  const lastRow = rows.at(-1)
  return {
    showScores: show,
    empty: rows.length === 0,
    kpis: {
      average: topicList.length ? num(r1(mean(ranked.map((x) => x.v)))) : null,
      best: best ? { topic: best.t.topic, score: num(r1(best.v)), band: bandOf(best.v) } : null,
      needsPractice: worst && bandOf(worst.v) !== 'strong' ? { topic: worst.t.topic, score: num(r1(worst.v)), band: bandOf(worst.v) } : null,
      improvement: improved ? { topic: improved.t.topic, change: num(r1(improved.d)) } : null,
    },
    chart: rows.slice(-8).map((r) => ({ id: r.id, topic: names[r.topicId] ?? 'Topic', date: r.date, score: num(r.score), band: bandOf(r.score) })),
    skills,
    topics: topicList.sort((a, b) => (a.date < b.date ? 1 : -1)),
    latest: lastRow
      ? {
          id: lastRow.id,
          topic: names[lastRow.topicId] ?? 'Topic',
          date: lastRow.date,
          score: num(lastRow.score),
          band: bandOf(lastRow.score),
          questions: lastRow.attempts.map((a) => ({ q: a.question_text, score: scoreOf(a) === null ? null : num(r1(scoreOf(a))), band: scoreOf(a) === null ? null : bandOf(scoreOf(a)), skipped: a.feedback?.skipped === true })),
        }
      : null,
  }
})

// ---------- admin ----------
// Admins are listed by email in the ADMIN_EMAILS setting (comma separated). The email comes from the
// verified sign-in, never from the browser, and must be a confirmed address.
function isAdmin(ctx) {
  const list = String(ctx.env.ADMIN_EMAILS || '').toLowerCase().split(',').map((e) => e.trim()).filter(Boolean)
  const u = ctx.user
  const email = String(u.email || '').toLowerCase()
  const verified = !!(u.email_confirmed_at || u.confirmed_at || u.app_metadata?.provider === 'google')
  return !!email && verified && list.includes(email)
}
function requireAdmin(ctx) {
  if (!isAdmin(ctx)) throw new ApiError(403, 'FORBIDDEN', 'This page is for admins only.')
}
const daysParam = (ctx, def, max) => {
  const d = Number(new URL(ctx.req.url).searchParams.get('days'))
  return Number.isInteger(d) && d >= 1 && d <= max ? d : def
}
// ISO time of 00:00 India time, `back` days before today.
function istStart(now, back) {
  const day = istDay(new Date(now.getTime() - back * 86400000))
  return new Date(`${day}T00:00:00+05:30`).toISOString()
}
const bump1 = (m, k, f) => {
  m[k] ??= f()
  return m[k]
}

router.add('GET', '/api/admin/settings', async (ctx) => {
  requireAdmin(ctx)
  return getSettings(ctx)
})

router.add('PATCH', '/api/admin/settings', async (ctx, _p, body) => {
  requireAdmin(ctx)
  const patch = pickSettings(body ?? {})
  if (!Object.keys(patch).length) throw new ApiError(400, 'BAD_REQUEST', 'Nothing to change.')
  const next = { ...(await getSettings(ctx)), ...patch }
  const [row] = await ctx.db.select('app_settings', { filters: { key: eq('app') }, limit: 1 })
  if (row) await ctx.db.update('app_settings', { key: eq('app') }, { value: next, updated_at: ctx.now.toISOString() })
  else await ctx.db.insert('app_settings', [{ key: 'app', value: next }])
  setCached('settings', next, 30_000)
  await track(ctx, 'admin_settings_changed', patch)
  return next
})

router.add('GET', '/api/admin/usage', async (ctx) => {
  requireAdmin(ctx)
  const days = daysParam(ctx, 7, 30)
  const rows = await selectAll(ctx.db, 'ai_calls', { filters: { created_at: `gte.${istStart(ctx.now, days - 1)}` }, order: 'created_at.asc' })
  const names = Object.fromEntries((await ctx.db.select('profiles', { select: 'id,name', limit: 2000 })).map((p) => [p.id, p.name]))
  const today = istDay(ctx.now)
  const blank = () => ({ calls: 0, failed: 0, input: 0, output: 0, users: new Set(), msSum: 0, msN: 0 })
  const add = (t, r) => {
    t.calls++
    if (!r.ok) t.failed++
    t.input += r.input_tokens
    t.output += r.output_tokens
    t.users.add(r.user_id)
    if (Number.isFinite(Number(r.ms)) && r.ms !== null) {
      t.msSum += Number(r.ms)
      t.msN++
    }
  }
  const byDay = {}, byModel = {}, byPurpose = {}, byUser = {}
  for (const r of rows) {
    add(bump1(byDay, istDay(new Date(r.created_at)), blank), r)
    if (r.ok) add(bump1(byModel, r.model || 'unknown', blank), r)
    add(bump1(byPurpose, r.purpose, blank), r)
    add(bump1(byUser, r.user_id, blank), r)
  }
  const plain = (t) => ({ calls: t.calls, failed: t.failed, inputTokens: t.input, outputTokens: t.output, learners: t.users.size })
  const series = []
  for (let i = days - 1; i >= 0; i--) {
    const day = istDay(new Date(ctx.now.getTime() - i * 86400000))
    series.push({ day, ...plain(byDay[day] ?? blank()) })
  }
  const providerDaily = Number(ctx.env.GEMINI_DAILY_REQUESTS)
  return {
    days,
    today: { day: today, ...plain(byDay[today] ?? blank()) },
    series,
    byModel: Object.entries(byModel).map(([model, t]) => ({ model, ...plain(t), avgSeconds: t.msN ? Math.round(t.msSum / t.msN / 100) / 10 : null })).sort((a, b) => b.calls - a.calls),
    byPurpose: Object.entries(byPurpose).map(([purpose, t]) => ({ purpose, ...plain(t) })),
    topLearners: Object.entries(byUser)
      .map(([id, t]) => ({ name: names[id] || 'Learner', code: id.slice(0, 6), ...plain(t) }))
      .sort((a, b) => b.calls - a.calls)
      .slice(0, 10),
    limits: {
      perLearnerAiCalls: dailyAiCalls(ctx),
      perLearnerInterviews: dailyInterviews(ctx),
      providerDailyRequests: Number.isFinite(providerDaily) && providerDaily > 0 ? providerDaily : null,
    },
    // The latest calls that had a problem: either they failed, or another model had to step in.
    recentProblems: rows
      .filter((r) => r.error)
      .slice(-15)
      .reverse()
      .map((r) => ({ at: r.created_at, ok: r.ok, purpose: r.purpose, model: r.model || '', error: r.error })),
    truncated: rows.length >= 20000,
  }
})

router.add('GET', '/api/admin/funnel', async (ctx) => {
  requireAdmin(ctx)
  const days = daysParam(ctx, 30, 90)
  const rows = await selectAll(ctx.db, 'events', { filters: { created_at: `gte.${istStart(ctx.now, days - 1)}` }, order: 'created_at.asc' })
  const who = (pred) => new Set(rows.filter(pred).map((r) => r.user_id))
  const opened = who((r) => r.name === 'app_open')
  const started = who((r) => r.name === 'interview_started')
  const answered = who((r) => r.name === 'answer_submitted' && r.props?.idx === 0)
  const completed = who((r) => r.name === 'interview_completed')
  const followed = who((r) => r.name === 'followup_answered')
  const base = opened.size || 1
  const stage = (key, label, set) => ({ key, label, learners: set.size, pct: Math.round((set.size / base) * 100) })
  const openDays = {}
  for (const r of rows) if (r.name === 'app_open') bump1(openDays, r.user_id, () => new Set()).add(istDay(new Date(r.created_at)))
  const perDay = {}
  for (const r of rows) {
    const d = bump1(perDay, istDay(new Date(r.created_at)), () => ({ active: new Set(), started: 0, completed: 0 }))
    d.active.add(r.user_id)
    if (r.name === 'interview_started') d.started++
    if (r.name === 'interview_completed') d.completed++
  }
  const series = []
  for (let i = Math.min(days, 14) - 1; i >= 0; i--) {
    const day = istDay(new Date(ctx.now.getTime() - i * 86400000))
    const d = perDay[day]
    series.push({ day, active: d?.active.size ?? 0, started: d?.started ?? 0, completed: d?.completed ?? 0 })
  }
  const count = (name) => rows.filter((r) => r.name === name).length
  return {
    days,
    stages: [
      stage('opened', 'Opened the app', opened),
      stage('started', 'Started an interview', started),
      stage('answered', 'Answered question 1', answered),
      ...[1, 2, 3, 4].map((k) => stage(`answered_q${k + 1}`, `Answered question ${k + 1}`, who((r) => (r.name === 'answer_submitted' || r.name === 'question_skipped') && r.props?.idx === k))),
      stage('completed', 'Completed an interview', completed),
      stage('followup', 'Answered a follow-up', followed),
    ],
    returning: Object.values(openDays).filter((s) => s.size >= 2).length,
    problems: { limitHits: count('limit_hit'), flagged: count('answer_flagged'), aiErrors: count('ai_error') },
    series,
    truncated: rows.length >= 20000,
  }
})

// The web app tells us about a few things the server cannot see. Only these names are accepted.
const PAGES = new Set(['home', 'interview_setup', 'interview', 'history', 'history_review', 'performance', 'settings', 'topics'])
const VOICE_KINDS = new Set(['mic_blocked', 'no_speech', 'unsupported', 'sound_blocked', 'mic_ok'])
const clientBudget = new Map() // per learner: how many events came in this hour (kept per running copy of the Worker)
router.add('POST', '/api/events', async (ctx, _p, body) => {
  const name = body?.name
  if (!['app_open', 'page_view', 'voice_issue'].includes(name)) throw new ApiError(400, 'BAD_REQUEST', 'Unknown event.')
  if (name === 'app_open') {
    const since = istStart(ctx.now, 0)
    const seen = await ctx.db.select('events', { select: 'id', filters: { user_id: eq(ctx.user.id), name: eq('app_open'), created_at: `gte.${since}` }, limit: 1 })
    if (!seen.length) await track(ctx, 'app_open', {})
    return { ok: true }
  }
  const hour = `${ctx.user.id}:${Math.floor(ctx.now.getTime() / 3600000)}`
  const used = (clientBudget.get(hour) ?? 0) + 1
  clientBudget.set(hour, used)
  if (clientBudget.size > 5000) clientBudget.clear()
  if (used > 120) return { ok: true } // a stuck page cannot flood the log
  if (name === 'page_view' && PAGES.has(body?.page)) await track(ctx, 'page_view', { page: body.page })
  if (name === 'voice_issue' && VOICE_KINDS.has(body?.kind)) await track(ctx, 'voice_issue', { kind: body.kind })
  return { ok: true }
})

// ---------- Admin: learner activity ----------
const WEEK_MS = 7 * 86400000
// Monday of the India week that holds this day (YYYY-MM-DD).
function weekOf(day) {
  const d = new Date(`${day}T00:00:00Z`)
  const back = (d.getUTCDay() + 6) % 7
  return new Date(d.getTime() - back * 86400000).toISOString().slice(0, 10)
}
const detailOf = (e) => {
  const p = e.props ?? {}
  return [p.topic, p.idx !== undefined ? `question ${Number(p.idx) + 1}` : null, p.page, p.kind, p.reason, p.purpose].filter(Boolean).join(' · ')
}
async function profileMap(ctx) {
  const rows = await selectAll(ctx.db, 'profiles', { select: 'id,name,email,created_at' }, 5000)
  return Object.fromEntries(rows.map((p) => [p.id, p]))
}

router.add('GET', '/api/admin/activity/learners', async (ctx) => {
  requireAdmin(ctx)
  const days = daysParam(ctx, 30, 90)
  const [people, rows] = await Promise.all([
    profileMap(ctx),
    selectAll(ctx.db, 'events', { filters: { created_at: `gte.${istStart(ctx.now, days - 1)}` }, order: 'created_at.asc' }),
  ])
  const per = {}
  const blank = () => ({ days: new Set(), started: 0, completed: 0, answered: 0, skipped: 0, flagged: 0, aiErrors: 0, limitHits: 0, last: null, device: '', browser: '' })
  for (const e of rows) {
    const t = bump1(per, e.user_id, blank)
    t.days.add(istDay(new Date(e.created_at)))
    t.last = e.created_at
    if (e.device) t.device = e.device
    if (e.browser) t.browser = e.browser
    if (e.name === 'interview_started') t.started++
    else if (e.name === 'interview_completed') t.completed++
    else if (e.name === 'answer_submitted' || e.name === 'followup_answered') t.answered++
    else if (e.name === 'question_skipped') t.skipped++
    else if (e.name === 'answer_flagged') t.flagged++
    else if (e.name === 'ai_error') t.aiErrors++
    else if (e.name === 'limit_hit') t.limitHits++
  }
  const cutoff = ctx.now.getTime() - WEEK_MS
  const learners = Object.entries(people).map(([id, p]) => {
    const t = per[id] ?? blank()
    const last = t.last ? new Date(t.last).getTime() : 0
    const status = !t.days.size ? 'Not seen in this period' : t.days.size >= 2 && last >= cutoff ? 'Comes back' : last < cutoff ? 'Dropped off' : 'New'
    return { id, name: p.name, email: p.email ?? '', joined: (p.created_at ?? '').slice(0, 10), lastSeen: t.last, activeDays: t.days.size, started: t.started, completed: t.completed, answered: t.answered, skipped: t.skipped, flagged: t.flagged, aiErrors: t.aiErrors, limitHits: t.limitHits, device: t.device, browser: t.browser, status }
  })
  learners.sort((a, b) => (b.lastSeen ?? '').localeCompare(a.lastSeen ?? ''))
  const count = (s) => learners.filter((l) => l.status === s).length
  return { days, learners, totals: { learners: learners.length, comesBack: count('Comes back'), droppedOff: count('Dropped off'), isNew: count('New'), notSeen: count('Not seen in this period') }, truncated: rows.length >= 20000 }
})

router.add('GET', '/api/admin/activity/frequency', async (ctx) => {
  requireAdmin(ctx)
  const rows = await selectAll(ctx.db, 'events', { select: 'user_id,created_at', filters: { created_at: `gte.${istStart(ctx.now, 89)}` }, order: 'created_at.asc' })
  const weeksOf = {} // learner -> sorted list of weeks they were active
  for (const e of rows) {
    const w = weekOf(istDay(new Date(e.created_at)))
    const set = bump1(weeksOf, e.user_id, () => new Set())
    set.add(w)
  }
  const thisWeek = weekOf(istDay(ctx.now))
  const weeks = []
  for (let i = 12; i >= 0; i--) weeks.push(new Date(new Date(`${thisWeek}T00:00:00Z`).getTime() - i * WEEK_MS).toISOString().slice(0, 10))
  const first = Object.fromEntries(Object.entries(weeksOf).map(([u, s]) => [u, [...s].sort()[0]]))
  const series = weeks.map((w) => {
    const active = Object.entries(weeksOf).filter(([, s]) => s.has(w))
    const isNew = active.filter(([u]) => first[u] === w).length
    return { week: w, active: active.length, new: isNew, returning: active.length - isNew }
  })
  const cohorts = weeks
    .map((w) => {
      const members = Object.keys(first).filter((u) => first[u] === w)
      const offsets = []
      for (let k = 0; k < 8; k++) {
        const target = new Date(new Date(`${w}T00:00:00Z`).getTime() + k * WEEK_MS).toISOString().slice(0, 10)
        offsets.push(target > thisWeek || !members.length ? null : Math.round((members.filter((u) => weeksOf[u].has(target)).length / members.length) * 100))
      }
      return { week: w, learners: members.length, offsets }
    })
    .filter((c) => c.learners > 0)
  return { series, cohorts }
})

router.add('GET', '/api/admin/activity/learner/:id', async (ctx, { id }) => {
  requireAdmin(ctx)
  const [prof] = await ctx.db.select('profiles', { filters: { id: eq(id) }, limit: 1 })
  if (!prof) throw new ApiError(404, 'NOT_FOUND', 'No such learner.')
  const [events, flagged] = await Promise.all([
    ctx.db.select('events', { filters: { user_id: eq(id) }, order: 'created_at.desc', limit: 300 }),
    ctx.db.select('flagged_answers', { filters: { user_id: eq(id) }, order: 'created_at.desc', limit: 50 }),
  ])
  return {
    learner: { id, name: prof.name, email: prof.email ?? '', joined: (prof.created_at ?? '').slice(0, 10) },
    timeline: events.map((e) => ({ at: e.created_at, event: e.name, detail: detailOf(e), device: e.device ?? '', browser: e.browser ?? '' })),
    flagged: flagged.map((f) => ({ at: f.created_at, reason: f.reason, kind: f.kind, answer: f.answer_text })),
  }
})

router.add('GET', '/api/admin/activity/flagged', async (ctx) => {
  requireAdmin(ctx)
  const days = daysParam(ctx, 90, 90)
  const [people, rows] = await Promise.all([
    profileMap(ctx),
    ctx.db.select('flagged_answers', { filters: { created_at: `gte.${istStart(ctx.now, days - 1)}` }, order: 'created_at.desc', limit: 500 }),
  ])
  return rows.map((f) => ({ at: f.created_at, learnerId: f.user_id, name: people[f.user_id]?.name ?? '', email: people[f.user_id]?.email ?? '', reason: f.reason, kind: f.kind, answer: f.answer_text }))
})

// Every event as plain rows, for the CSV download.
router.add('GET', '/api/admin/activity/events', async (ctx) => {
  requireAdmin(ctx)
  const days = daysParam(ctx, 30, 90)
  const [people, rows] = await Promise.all([
    profileMap(ctx),
    selectAll(ctx.db, 'events', { filters: { created_at: `gte.${istStart(ctx.now, days - 1)}` }, order: 'created_at.asc' }),
  ])
  return rows.map((e) => ({ at: e.created_at, name: people[e.user_id]?.name ?? '', email: people[e.user_id]?.email ?? '', event: e.name, detail: detailOf(e), device: e.device ?? '', browser: e.browser ?? '' }))
})

router.add('GET', '/api/history', async (ctx, _p, _b) => {
  const filter = new URL(ctx.req.url).searchParams.get('filter')
  const filters = { user_id: eq(ctx.user.id) }
  if (filter === 'completed' || filter === 'in_progress') filters.status = eq(filter)
  const [rows, topics] = await Promise.all([
    ctx.db.select('interviews', { select: 'id,topic_id,status,current_index,total,created_at,expires_at', filters, order: 'created_at.desc', limit: 100 }),
    topicRows(ctx.db),
  ])
  const names = nameMap(topics)
  return rows.map((r) => rowOf(r, names))
})

router.add('GET', '/api/history/:id', async (ctx, { id }) => {
  const i = await loadInterview(ctx, id)
  const [attempts, topics, followups] = await Promise.all([attemptsOf(ctx, i.id), topicRows(ctx.db), followupsOf(ctx, i.id)])
  const followByIdx = Object.fromEntries(followups.map((f) => [f.idx, f]))
  return {
    ...rowOf(i, nameMap(topics)),
    // Full feedback is kept for the whole retention window so it can be reopened.
    lines: attempts.map((a) => ({
      q: a.question_text,
      note: a.feedback.summary_line,
      followUp: !!a.feedback.follow_up?.ask,
      ...clientFeedback(a, i.questions[a.idx]),
      followUpResult: clientFollowUp(followByIdx[a.idx]),
    })),
  }
})

router.add('DELETE', '/api/interviews/:id', async (ctx, { id }) => {
  await ctx.db.remove('interviews', { id: eq(id), user_id: eq(ctx.user.id) })
  return { ok: true }
})

const PROVIDER_LABELS = { email: 'Email one-time code', google: 'Google' }
function accountView(ctx) {
  const { user, profile } = ctx
  const name = profile.name || defaultName(user)
  const providers = user.app_metadata?.providers ?? [user.app_metadata?.provider].filter(Boolean)
  return {
    name,
    initials: initialsOf(name),
    email: user.email ?? '',
    isAdmin: isAdmin(ctx),
    preferences: { answerMode: profile.answer_mode, weeklyGoal: profile.weekly_goal, readAloud: profile.read_aloud },
    signIn: providers.map((p) => ({ name: PROVIDER_LABELS[p] ?? p, state: p === 'email' ? 'Active' : 'Connected' })),
  }
}

router.add('GET', '/api/account', async (ctx) => accountView(ctx))

router.add('PATCH', '/api/account', async (ctx, _p, body) => {
  const patch = {}
  if (body.name !== undefined) {
    const n = typeof body.name === 'string' ? body.name.trim() : ''
    if (!n || n.length > 80) throw new ApiError(400, 'BAD_REQUEST', 'Enter a name up to 80 characters.')
    patch.name = n
  }
  if (body.answerMode !== undefined) {
    if (!['speak', 'type'].includes(body.answerMode)) throw new ApiError(400, 'BAD_REQUEST', 'Choose speak or type.')
    patch.answer_mode = body.answerMode
  }
  if (body.weeklyGoal !== undefined) {
    const g = Number(body.weeklyGoal)
    if (!Number.isInteger(g) || g < 1 || g > 14) throw new ApiError(400, 'BAD_REQUEST', 'Weekly goal must be between 1 and 14.')
    patch.weekly_goal = g
  }
  if (body.readAloud !== undefined) {
    if (typeof body.readAloud !== 'boolean') throw new ApiError(400, 'BAD_REQUEST', 'Read aloud must be on or off.')
    patch.read_aloud = body.readAloud
  }
  if (Object.keys(patch).length) {
    const [p] = await ctx.db.update('profiles', { id: eq(ctx.user.id) }, patch)
    if (p) {
      ctx.profile = p
      setCached('p:' + ctx.user.id, p, 60_000)
    }
  }
  return accountView(ctx)
})

router.add('DELETE', '/api/account', async (ctx) => {
  // Deleting the sign-in user cascades to profile, interviews, attempts and usage.
  await deleteAuthUser(ctx.env, ctx.user.id, ctx.fetch)
  clearCaches()
  return { ok: true }
})

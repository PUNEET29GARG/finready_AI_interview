import { createRouter } from './router.js'
import { ApiError } from './lib/http.js'
import { getUser, deleteAuthUser } from './lib/supabase.js'
import { makeAi } from './lib/ai.js'
import { generateFeedback, generateFollowUpFeedback } from './lib/feedback.js'
import { MAX_ANSWER_CHARS, MAX_STRIKES_PER_DAY, looksLikeInjection, looksLikeSmallTalk } from './lib/guard.js'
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
  const hit = getCached('u:' + token) // remembered for 30 seconds to save a round trip
  if (hit) return hit
  const u = await getUser(env, token, f)
  if (!u?.id) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in again.')
  setCached('u:' + token, u, 30_000)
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

async function interviewView(ctx, i) {
  const [attempts, topics, followups] = await Promise.all([attemptsOf(ctx, i.id), topicRows(ctx.db), followupsOf(ctx, i.id)])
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

const dailyInterviews = (ctx) => num(ctx.env.DAILY_INTERVIEWS, 3)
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
    quota: { left: Math.max(0, dailyInterviews(ctx) - usage.interviews_started), total: dailyInterviews(ctx) },
  }
})

router.add('POST', '/api/interviews', async (ctx, _p, body) => {
  const { db, user } = ctx
  const topicId = typeof body?.topicId === 'string' ? body.topicId : ''
  const [topic] = await db.select('topics', { filters: { id: eq(topicId), active: 'eq.true' }, limit: 1 })
  if (!topic) throw new ApiError(400, 'BAD_REQUEST', 'Pick a topic to start.')

  const [existing] = await db.select('interviews', {
    select: 'id',
    filters: { user_id: eq(user.id), topic_id: eq(topicId), status: eq('in_progress') },
    limit: 1,
  })
  if (existing) return { id: existing.id }

  const usage = await usageToday(ctx)
  if (usage.interviews_started >= dailyInterviews(ctx)) {
    throw new ApiError(429, 'LIMIT', `You have used all ${dailyInterviews(ctx)} interviews for today. Come back tomorrow.`)
  }

  const filters = { review_status: 'neq.retired' }
  if (topicId !== 'mix') filters.topic_id = eq(topicId)
  const pool = await db.select('questions', { select: 'id,text,key_points,expert_answer,tips,common_mistakes', filters, limit: 500 })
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

  const interview = await loadInterview(ctx, id)

  // Same key twice (double click, retry) must not record or charge twice.
  const [dup] = await db.select('question_attempts', { select: 'id,interview_id', filters: { user_id: eq(user.id), idempotency_key: eq(key) }, limit: 1 })
  if (dup) {
    if (dup.interview_id !== interview.id) throw new ApiError(409, 'CONFLICT', 'That answer belongs to a different interview.')
    return interviewView(ctx, interview)
  }

  if (interview.status === 'completed') throw new ApiError(409, 'CONFLICT', 'This interview is already finished.')

  const usage = await usageToday(ctx)
  if (usage.strikes >= MAX_STRIKES_PER_DAY) {
    throw new ApiError(403, 'SAFETY_BLOCK', 'Practice is paused for today because of repeated off-topic or unsafe messages. Please come back tomorrow.')
  }
  if (usage.ai_calls >= dailyAiCalls(ctx)) {
    throw new ApiError(429, 'LIMIT', 'You have reached today\'s practice limit. Come back tomorrow.')
  }

  const currentQuestion = interview.questions[interview.current_index]?.text ?? 'the question'
  const offTopicMsg = (lead = 'That does not answer the question.') =>
    `${lead} Riya is here for finance interview practice, so please answer this one: "${currentQuestion}"`
  const unsafeMsg = `Please answer the interview question only: "${currentQuestion}". Abusive messages, or messages that try to change Riya's instructions, are not accepted. Repeating them pauses practice for today.`

  const notice = async (message, strike) => {
    if (strike) await bump(ctx, { strikes: 1 })
    return { ...(await interviewView(ctx, interview)), notice: message }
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
  try {
    fb = await generateFeedback({
      ai: ctx.ai ?? makeAi(ctx.env, ctx.fetch),
      topicName: nameMap(topics)[interview.topic_id] ?? 'Finance',
      question: question.text,
      keyPoints: question.key_points ?? [],
      expertAnswer: question.expert_answer ?? null,
      commonMistakes: question.common_mistakes ?? [],
      answer,
    })
  } catch (e) {
    console.error(e.message)
    throw new ApiError(502, 'AI_ERROR', 'Riya could not review this answer just now. Try again in a moment. Your typed answer is still on this page.')
  }
  await bump(ctx, { ai: 1 })

  if (fb.safety.injection_attempt || fb.safety.abuse) {
    return notice(unsafeMsg, true)
  }
  if (fb.safety.off_topic) {
    return notice(offTopicMsg(), false)
  }

  await db.insert('question_attempts', [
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
  return interviewView(ctx, updated[0])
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

  const interview = await loadInterview(ctx, id)

  const [dup] = await db.select('followup_attempts', { select: 'id,interview_id', filters: { user_id: eq(user.id), idempotency_key: eq(key) }, limit: 1 })
  if (dup) {
    if (dup.interview_id !== interview.id) throw new ApiError(409, 'CONFLICT', 'That answer belongs to a different interview.')
    return interviewView(ctx, interview)
  }

  const [attempt] = await db.select('question_attempts', { filters: { interview_id: eq(interview.id), user_id: eq(user.id), idx: eq(idx) }, limit: 1 })
  const fq = attempt?.feedback?.follow_up
  if (!attempt || !fq?.ask || !fq.question) throw new ApiError(409, 'CONFLICT', 'There is no follow-up question to answer here.')

  const [already] = await db.select('followup_attempts', { select: 'id', filters: { interview_id: eq(interview.id), idx: eq(idx) }, limit: 1 })
  if (already) return interviewView(ctx, interview) // answered before (for example on another device)

  const usage = await usageToday(ctx)
  if (usage.strikes >= MAX_STRIKES_PER_DAY) {
    throw new ApiError(403, 'SAFETY_BLOCK', 'Practice is paused for today because of repeated off-topic or unsafe messages. Please come back tomorrow.')
  }
  if (usage.ai_calls >= dailyAiCalls(ctx)) {
    throw new ApiError(429, 'LIMIT', 'You have reached today\'s practice limit. Come back tomorrow.')
  }

  const offTopicMsg = (lead = 'That does not answer the question.') =>
    `${lead} Riya is here for finance interview practice, so please answer the follow-up: "${fq.question}"`
  const unsafeMsg = `Please answer the follow-up question only: "${fq.question}". Abusive messages, or messages that try to change Riya's instructions, are not accepted. Repeating them pauses practice for today.`
  const notice = async (message, strike) => {
    if (strike) await bump(ctx, { strikes: 1 })
    return { ...(await interviewView(ctx, interview)), notice: message }
  }

  if (looksLikeInjection(answer)) return notice(unsafeMsg, true)
  if (looksLikeSmallTalk(answer)) return notice(offTopicMsg('That is a greeting, not an answer.'), false)

  const topics = await topicRows(db)
  const question = interview.questions[idx]
  let fb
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
    throw new ApiError(502, 'AI_ERROR', 'Riya could not review this answer just now. Try again in a moment. Your typed answer is still on this page.')
  }
  await bump(ctx, { ai: 1 })

  if (fb.safety.injection_attempt || fb.safety.abuse) return notice(unsafeMsg, true)
  if (fb.safety.off_topic) return notice(offTopicMsg(), false)

  await db.insert('followup_attempts', [
    { interview_id: interview.id, user_id: user.id, idx, question_text: fq.question, answer_text: answer, feedback: fb, idempotency_key: key },
  ])
  return interviewView(ctx, interview)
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

// A small pretend Supabase (PostgREST + Auth) used only by tests.
import { readFileSync } from 'node:fs'

export function makeFake() {
  const seed = JSON.parse(readFileSync(new URL('../content/questions.json', import.meta.url), 'utf8'))
  const T = {
    profiles: [],
    topics: ['fs', 'eq', 'mf', 'aif', 'val', 'tax', 'mix'].map((id, n) => ({ id, name: id.toUpperCase() + ' name', initials: id.toUpperCase(), description: 'd', bg: '#fff', fg: '#000', sort_order: n, active: true })),
    questions: [],
    interviews: [],
    question_attempts: [],
    followup_attempts: [],
    ai_calls: [],
    events: [],
    usage_daily: [],
    app_settings: [],
    flagged_answers: [],
    activity_rollup: [],
  }
  for (const [topic, list] of Object.entries(seed)) {
    if (topic.startsWith('_')) continue
    for (const { q, kp, expert, tips, mistakes } of list) T.questions.push({ id: crypto.randomUUID(), topic_id: topic, text: q, key_points: kp, expert_answer: expert ?? null, tips: tips ?? [], common_mistakes: mistakes ?? [], review_status: 'needs_review' })
  }
  const users = {
    'tok-alice': { id: 'u-alice', email: 'alice@example.com', email_confirmed_at: '2026-01-01T00:00:00Z', user_metadata: { full_name: 'Alice Rao' }, app_metadata: { providers: ['email', 'google'] } },
    'tok-bob': { id: 'u-bob', email: 'bob@example.com', user_metadata: {}, app_metadata: { providers: ['email'] } },
  }
  const deletedUsers = []
  const log = []

  const defaults = {
    interviews: () => ({ id: crypto.randomUUID(), status: 'in_progress', current_index: 0, created_at: new Date().toISOString(), completed_at: null, expires_at: new Date(Date.now() + 90 * 864e5).toISOString() }),
    question_attempts: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
    followup_attempts: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
    ai_calls: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
    events: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
    flagged_answers: () => ({ id: crypto.randomUUID(), created_at: new Date().toISOString() }),
    profiles: () => ({ answer_mode: 'speak', weekly_goal: 5, read_aloud: true, created_at: new Date().toISOString() }),
  }
  const unique = { question_attempts: [['interview_id', 'idx'], ['user_id', 'idempotency_key']], followup_attempts: [['interview_id', 'idx'], ['user_id', 'idempotency_key']], profiles: [['id']] }

  function matches(row, params) {
    for (const [k, v] of params) {
      if (['select', 'order', 'limit'].includes(k)) continue
      const [op, ...rest] = v.split('.')
      const val = rest.join('.')
      const cell = String(row[k])
      if (op === 'eq' && cell !== val) return false
      if (op === 'neq' && cell === val) return false
      if (op === 'gte' && !(cell >= val)) return false
    }
    return true
  }
  const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json' } })

  async function fake(url, init = {}) {
    const u = new URL(url)
    const method = init.method || 'GET'
    const body = init.body ? JSON.parse(init.body) : undefined
    log.push(`${method} ${u.pathname}${u.search}`)
    const hdr = init.headers || {}
    if (u.pathname === '/auth/v1/user') {
      const tok = (hdr.Authorization || '').replace('Bearer ', '')
      return users[tok] ? json(users[tok]) : json({ msg: 'bad jwt' }, 401)
    }
    const adm = /^\/auth\/v1\/admin\/users\/(.+)$/.exec(u.pathname)
    if (adm && method === 'DELETE') {
      deletedUsers.push(adm[1])
      for (const t of ['profiles', 'interviews', 'question_attempts', 'followup_attempts', 'ai_calls', 'events', 'usage_daily', 'flagged_answers', 'activity_rollup']) T[t] = T[t].filter((r) => (r.user_id ?? r.id) !== adm[1])
      return json({})
    }
    if (!hdr.apikey) return json({ message: 'no apikey' }, 401)
    if (u.pathname === '/rest/v1/rpc/bump_usage') {
      let row = T.usage_daily.find((r) => r.user_id === body.p_user && r.day === body.p_day)
      if (!row) T.usage_daily.push((row = { user_id: body.p_user, day: body.p_day, interviews_started: 0, ai_calls: 0, strikes: 0 }))
      row.interviews_started += body.p_interviews
      row.ai_calls += body.p_ai
      row.strikes += body.p_strikes
      return json(row)
    }
    const m = /^\/rest\/v1\/([a-z_]+)$/.exec(u.pathname)
    if (!m || !T[m[1]]) return json({ message: 'unknown ' + u.pathname }, 404)
    const table = m[1]
    const params = [...u.searchParams.entries()]
    if (method === 'GET') {
      let rows = T[table].filter((r) => matches(r, params))
      const order = u.searchParams.get('order')
      if (order) {
        const [col, dir] = order.split('.')
        rows = rows.slice().sort((a, b) => (a[col] > b[col] ? 1 : a[col] < b[col] ? -1 : 0) * (dir === 'desc' ? -1 : 1))
      }
      const limit = Number(u.searchParams.get('limit') || 0)
      const offset = Number(u.searchParams.get('offset') || 0)
      if (limit) rows = rows.slice(offset, offset + limit)
      else if (offset) rows = rows.slice(offset)
      return json(structuredClone(rows))
    }
    if (method === 'POST') {
      const out = []
      for (const r of body) {
        const row = { ...(defaults[table]?.() ?? {}), ...r }
        const clash = (unique[table] || []).some((cols) => T[table].some((x) => cols.every((c) => x[c] === row[c])))
        if (clash) {
          if ((init.headers.Prefer || '').includes('ignore-duplicates')) continue
          return json({ code: '23505', message: 'duplicate key' }, 409)
        }
        T[table].push(row)
        out.push(row)
      }
      return json(structuredClone(out), 201)
    }
    if (method === 'PATCH') {
      const rows = T[table].filter((r) => matches(r, params))
      rows.forEach((r) => Object.assign(r, body))
      return json(structuredClone(rows))
    }
    if (method === 'DELETE') {
      const gone = T[table].filter((r) => matches(r, params))
      T[table] = T[table].filter((r) => !gone.includes(r))
      if (table === 'interviews') {
        T.question_attempts = T.question_attempts.filter((a) => !gone.some((g) => g.id === a.interview_id))
        T.followup_attempts = T.followup_attempts.filter((a) => !gone.some((g) => g.id === a.interview_id))
      }
      return json(gone)
    }
    return json({ message: 'unsupported' }, 400)
  }
  return { fetch: fake, T, deletedUsers, log }
}

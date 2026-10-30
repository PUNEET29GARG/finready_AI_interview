import { router, authenticate, ensureProfile } from './handlers.js'
import { ApiError, corsHeaders, json, readJson } from './lib/http.js'
import { makeDb } from './lib/supabase.js'

// deps lets tests swap in a fake fetch, AI, clock.
export async function handle(req, env, deps = {}) {
  const cors = corsHeaders(req, env)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  // One line per request in the API window: how long it took and how many database calls it made
  // before replying. Set LOG_TIMING=0 to silence it.
  const t0 = Date.now()
  let dbCalls = 0
  const raw = deps.fetch ?? fetch
  const f = (url, init) => {
    const u = String(url)
    if (u.includes('/rest/v1/') || u.includes('/auth/v1/')) dbCalls++
    return raw(url, init)
  }
  const note = (status) => {
    if (env.LOG_TIMING !== '0') console.log(`[api] ${req.method} ${new URL(req.url).pathname} ${status} ${Date.now() - t0}ms db=${dbCalls}`)
  }
  try {
    const url = new URL(req.url)
    const m = router.match(req.method, url.pathname)
    if (!m) throw new ApiError(404, 'NOT_FOUND', 'Not found.')
    const ctx = { env, req, fetch: f, db: makeDb(env, f), ai: deps.ai ?? null, now: deps.now ? deps.now() : new Date(), waitUntil: deps.waitUntil ?? null }
    if (m.route.auth) {
      ctx.user = await authenticate(req, env, f)
      await ensureProfile(ctx)
    }
    const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readJson(req) : undefined
    const out = json(await m.route.handler(ctx, m.params, body), 200, cors)
    note(200)
    return out
  } catch (e) {
    if (e instanceof ApiError) {
      note(e.status)
      return json({ error: { code: e.code, message: e.message } }, e.status, cors)
    }
    console.error('Unhandled error:', e?.stack || e)
    note(500)
    return json({ error: { code: 'INTERNAL', message: 'Something went wrong on our side. Try again.' } }, 500, cors)
  }
}

export async function runRetention(env, f = fetch) {
  const result = await makeDb(env, f).rpc('run_retention')
  console.log('retention done', JSON.stringify(result))
  return result
}

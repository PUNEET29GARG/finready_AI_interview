import { router, authenticate, ensureProfile } from './handlers.js'
import { ApiError, corsHeaders, json, readJson } from './lib/http.js'
import { makeDb } from './lib/supabase.js'

// deps lets tests swap in a fake fetch, AI, clock.
export async function handle(req, env, deps = {}) {
  const cors = corsHeaders(req, env)
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors })
  try {
    const url = new URL(req.url)
    const m = router.match(req.method, url.pathname)
    if (!m) throw new ApiError(404, 'NOT_FOUND', 'Not found.')
    const f = deps.fetch ?? fetch
    const ctx = { env, req, fetch: f, db: makeDb(env, f), ai: deps.ai ?? null, now: deps.now ? deps.now() : new Date() }
    if (m.route.auth) {
      ctx.user = await authenticate(req, env, f)
      await ensureProfile(ctx)
    }
    const body = ['POST', 'PATCH', 'PUT'].includes(req.method) ? await readJson(req) : undefined
    return json(await m.route.handler(ctx, m.params, body), 200, cors)
  } catch (e) {
    if (e instanceof ApiError) return json({ error: { code: e.code, message: e.message } }, e.status, cors)
    console.error('Unhandled error:', e?.stack || e)
    return json({ error: { code: 'INTERNAL', message: 'Something went wrong on our side. Try again.' } }, 500, cors)
  }
}

export async function runRetention(env, f = fetch) {
  const result = await makeDb(env, f).rpc('run_retention')
  console.log('retention done', JSON.stringify(result))
  return result
}

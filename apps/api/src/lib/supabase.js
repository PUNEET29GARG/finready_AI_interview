import { ApiError } from './http.js'

// New-style secret keys (sb_secret_...) are not JWTs, so they go in the
// "apikey" header only. Old-style keys (JWTs) also go in Authorization.
function keyHeaders(env) {
  const k = env.SUPABASE_SECRET_KEY
  const h = { apikey: k }
  if (!k.startsWith('sb_')) h.Authorization = `Bearer ${k}`
  return h
}

export function makeDb(env, f = fetch) {
  if (!env.SUPABASE_URL || !env.SUPABASE_SECRET_KEY) {
    throw new ApiError(500, 'NOT_CONFIGURED', 'The server is missing its database settings.')
  }
  const root = env.SUPABASE_URL.replace(/\/$/, '')

  async function call(method, path, { query, body, prefer } = {}) {
    const res = await f(`${root}/rest/v1/${path}${query ? '?' + query : ''}`, {
      method,
      headers: { ...keyHeaders(env), 'Content-Type': 'application/json', ...(prefer ? { Prefer: prefer } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    })
    const text = await res.text()
    if (!res.ok) {
      let code = ''
      try {
        code = JSON.parse(text).code
      } catch {}
      console.error('DB error', method, path, res.status, text.slice(0, 300))
      if (code === '23505') throw new ApiError(409, 'CONFLICT', 'That was already saved.')
      throw new ApiError(500, 'DB_ERROR', 'We could not reach the database. Try again in a moment.')
    }
    return text ? JSON.parse(text) : null
  }

  const qs = ({ select, filters = {}, order, limit, offset } = {}) => {
    const p = new URLSearchParams()
    if (select) p.set('select', select)
    for (const [k, v] of Object.entries(filters)) p.set(k, v)
    if (order) p.set('order', order)
    if (limit) p.set('limit', String(limit))
    if (offset) p.set('offset', String(offset))
    return p.toString()
  }

  return {
    select: (table, opts) => call('GET', table, { query: qs(opts) }),
    insert: (table, rows, { ignoreDuplicates = false } = {}) =>
      call('POST', table, {
        body: rows,
        prefer: ignoreDuplicates ? 'return=representation,resolution=ignore-duplicates' : 'return=representation',
      }),
    update: (table, filters, patch) => call('PATCH', table, { query: qs({ filters }), body: patch, prefer: 'return=representation' }),
    remove: (table, filters) => call('DELETE', table, { query: qs({ filters }), prefer: 'return=representation' }),
    rpc: (fn, args = {}) => call('POST', `rpc/${fn}`, { body: args }),
  }
}

// Asks Supabase Auth who owns this sign-in token.
export async function getUser(env, jwt, f = fetch) {
  const res = await f(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/user`, {
    headers: { apikey: env.SUPABASE_SECRET_KEY, Authorization: `Bearer ${jwt}` },
  })
  if (!res.ok) throw new ApiError(401, 'UNAUTHORIZED', 'Please sign in again.')
  return res.json()
}

export async function deleteAuthUser(env, id, f = fetch) {
  const res = await f(`${env.SUPABASE_URL.replace(/\/$/, '')}/auth/v1/admin/users/${id}`, {
    method: 'DELETE',
    headers: keyHeaders(env),
  })
  if (!res.ok) {
    console.error('Auth delete failed', res.status, (await res.text()).slice(0, 300))
    throw new ApiError(500, 'DELETE_FAILED', 'We could not delete the account. Try again.')
  }
}

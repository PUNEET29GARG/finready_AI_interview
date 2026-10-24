export class ApiError extends Error {
  constructor(status, code, message) {
    super(message)
    this.status = status
    this.code = code
  }
}

export function corsHeaders(req, env) {
  const allowed = (env.ALLOWED_ORIGINS || '').split(',').map((s) => s.trim()).filter(Boolean)
  const origin = req.headers.get('Origin')
  const h = { Vary: 'Origin' }
  if (origin && allowed.includes(origin)) {
    h['Access-Control-Allow-Origin'] = origin
    h['Access-Control-Allow-Methods'] = 'GET,POST,PATCH,DELETE,OPTIONS'
    h['Access-Control-Allow-Headers'] = 'Authorization,Content-Type'
    h['Access-Control-Max-Age'] = '86400'
  }
  return h
}

export function json(data, status = 200, extra = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...extra },
  })
}

export async function readJson(req) {
  const len = Number(req.headers.get('Content-Length') || 0)
  if (len > 20000) throw new ApiError(413, 'TOO_LARGE', 'That request is too large.')
  const text = await req.text()
  if (text.length > 20000) throw new ApiError(413, 'TOO_LARGE', 'That request is too large.')
  if (!text) return {}
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError(400, 'BAD_JSON', 'The request was not valid JSON.')
  }
}

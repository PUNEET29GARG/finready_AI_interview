// The real data layer: talks to our Worker API. Same function names as mockApi.js.
import { apiUrl, supabase } from '../lib/supabase.js'

async function request(method, path, body) {
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  let res
  try {
    res = await fetch(apiUrl + path, {
      method,
      headers: { ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(body ? { 'Content-Type': 'application/json' } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    })
  } catch {
    throw Object.assign(new Error('We could not reach the server. Check your connection and try again.'), { code: 'NETWORK' })
  }
  let payload = null
  try {
    payload = await res.json()
  } catch {}
  if (!res.ok) {
    if (res.status === 401) await supabase.auth.signOut({ scope: 'local' })
    const e = payload?.error
    throw Object.assign(new Error(e?.message || 'Something went wrong. Try again.'), { code: e?.code || 'ERROR' })
  }
  return payload
}

export const getHome = () => request('GET', '/api/home')
export const listTopics = () => request('GET', '/api/topics')
export const startInterview = (topicId) => request('POST', '/api/interviews', { topicId })
export const getInterview = (id) => request('GET', `/api/interviews/${id}`)
export const submitAnswer = (id, answer, idempotencyKey) => request('POST', `/api/interviews/${id}/answers`, { answer, idempotencyKey })
export const submitFollowUp = (id, idx, answer, idempotencyKey) => request('POST', `/api/interviews/${id}/followups`, { idx, answer, idempotencyKey })
export const getPerformance = () => request('GET', '/api/performance')
export const skipQuestion = (id, idempotencyKey) => request('POST', `/api/interviews/${id}/skip`, { idempotencyKey })
export const getAdminSettings = () => request('GET', '/api/admin/settings')
export const updateAdminSettings = (patch) => request('PATCH', '/api/admin/settings', patch)
export const getAdminUsage = (days = 7) => request('GET', `/api/admin/usage?days=${days}`)
export const getAdminFunnel = (days = 30) => request('GET', `/api/admin/funnel?days=${days}`)
// Tells the server a learner opened the app. Never shown to the learner and never allowed to fail loudly.
export const trackAppOpen = () => request('POST', '/api/events', { name: 'app_open' }).catch(() => {})
export const getActivityLearners = (days = 30) => request('GET', `/api/admin/activity/learners?days=${days}`)
export const getActivityFrequency = () => request('GET', '/api/admin/activity/frequency')
export const getActivityLearner = (id) => request('GET', `/api/admin/activity/learner/${encodeURIComponent(id)}`)
export const getActivityFlagged = (days = 90) => request('GET', `/api/admin/activity/flagged?days=${days}`)
export const getActivityEvents = (days = 30) => request('GET', `/api/admin/activity/events?days=${days}`)
// Small facts only the browser can see (which screen is open, a microphone problem). Never allowed to fail loudly.
export const trackEvent = (name, extra = {}) => request('POST', '/api/events', { name, ...extra }).catch(() => {})
export const listHistory = (filter = 'all') => request('GET', `/api/history?filter=${encodeURIComponent(filter)}`)
export const getHistoryItem = (id) => request('GET', `/api/history/${id}`)
export const deleteInterview = (id) => request('DELETE', `/api/interviews/${id}`)
export const getAccount = () => request('GET', '/api/account')
export const updatePreferences = (changes) => request('PATCH', '/api/account', changes)
export const deleteAccount = async () => {
  const out = await request('DELETE', '/api/account')
  await supabase.auth.signOut({ scope: 'local' })
  return out
}

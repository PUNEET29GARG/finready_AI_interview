// The data layer. Screens call ONLY these functions.
// With backend settings in .env.local they use the real API (realApi.js);
// without them they use demo data (mockApi.js).
import { hasBackend } from '../lib/supabase.js'
import { FLAGS } from './flags.js'
import * as mock from './mockApi.js'
import * as real from './realApi.js'

const impl = hasBackend ? real : mock

// A short-lived memory of answers to read-only calls, so moving between pages feels instant.
// Anything that changes data (starting, answering, deleting, saving preferences) empties it, and so
// does signing in or out, so a screen never shows old numbers after you act or switch account.
const memory = new Map()
const cached = (key, ms, load) => {
  const hit = memory.get(key)
  if (hit && Date.now() - hit.at < ms) return hit.promise.then((d) => structuredClone(d))
  const promise = load()
  memory.set(key, { at: Date.now(), promise })
  promise.catch(() => memory.delete(key))
  return promise.then((d) => structuredClone(d))
}
export const clearApiCache = () => memory.clear()
const changes = (fn) => async (...a) => {
  try {
    return await fn(...a)
  } finally {
    memory.clear()
  }
}

export const getFeatureFlags = async () => ({ ...FLAGS })
export const getHome = (...a) => cached('home', 20_000, () => impl.getHome(...a))
export const listTopics = (...a) => cached('topics', 30_000, () => impl.listTopics(...a))
export const startInterview = changes((...a) => impl.startInterview(...a))
export const getInterview = (...a) => impl.getInterview(...a) // always fresh: it is the live interview
export const submitAnswer = changes((...a) => impl.submitAnswer(...a))
export const submitFollowUp = changes((...a) => impl.submitFollowUp(...a))
export const getPerformance = (...a) => cached('performance', 20_000, () => impl.getPerformance(...a))
export const skipQuestion = changes((...a) => impl.skipQuestion(...a))
export const getAdminSettings = (...a) => impl.getAdminSettings(...a)
export const updateAdminSettings = changes((...a) => impl.updateAdminSettings(...a))
export const getAdminUsage = (...a) => impl.getAdminUsage(...a)
export const getAdminFunnel = (...a) => impl.getAdminFunnel(...a)
export const getActivityLearners = (...a) => impl.getActivityLearners(...a)
export const getActivityFrequency = (...a) => impl.getActivityFrequency(...a)
export const getActivityLearner = (...a) => impl.getActivityLearner(...a)
export const getActivityFlagged = (...a) => impl.getActivityFlagged(...a)
export const getActivityEvents = (...a) => impl.getActivityEvents(...a)
export const trackEvent = (...a) => impl.trackEvent(...a)
export const trackAppOpen = (...a) => impl.trackAppOpen(...a)
export const listHistory = (...a) => cached('history:' + (a[0] ?? 'all'), 20_000, () => impl.listHistory(...a))
export const getHistoryItem = (...a) => cached('review:' + a[0], 60_000, () => impl.getHistoryItem(...a))
export const deleteInterview = changes((...a) => impl.deleteInterview(...a))
export const getAccount = (...a) => cached('account', 60_000, () => impl.getAccount(...a))
export const updatePreferences = changes((...a) => impl.updatePreferences(...a))
export const deleteAccount = changes((...a) => impl.deleteAccount(...a))

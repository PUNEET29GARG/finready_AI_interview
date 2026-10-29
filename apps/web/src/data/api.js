// The data layer. Screens call ONLY these functions.
// With backend settings in .env.local they use the real API (realApi.js);
// without them they use demo data (mockApi.js).
import { hasBackend } from '../lib/supabase.js'
import { FLAGS } from './flags.js'
import * as mock from './mockApi.js'
import * as real from './realApi.js'

const impl = hasBackend ? real : mock

export const getFeatureFlags = async () => ({ ...FLAGS })
export const getHome = (...a) => impl.getHome(...a)
export const listTopics = (...a) => impl.listTopics(...a)
export const startInterview = (...a) => impl.startInterview(...a)
export const getInterview = (...a) => impl.getInterview(...a)
export const submitAnswer = (...a) => impl.submitAnswer(...a)
export const getAdminUsage = (...a) => impl.getAdminUsage(...a)
export const getAdminFunnel = (...a) => impl.getAdminFunnel(...a)
export const trackAppOpen = (...a) => impl.trackAppOpen(...a)
export const submitFollowUp = (...a) => impl.submitFollowUp(...a)
export const listHistory = (...a) => impl.listHistory(...a)
export const getHistoryItem = (...a) => impl.getHistoryItem(...a)
export const deleteInterview = (...a) => impl.deleteInterview(...a)
export const getAccount = (...a) => impl.getAccount(...a)
export const updatePreferences = (...a) => impl.updatePreferences(...a)
export const deleteAccount = (...a) => impl.deleteAccount(...a)

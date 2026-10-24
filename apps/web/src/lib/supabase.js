import { createClient } from '@supabase/supabase-js'

const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const apiUrl = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')

// True only when all three settings exist in .env.local.
// Without them the app runs on demo data, exactly like before.
export const hasBackend = Boolean(url && key && apiUrl)

export const supabase = hasBackend ? createClient(url, key) : null

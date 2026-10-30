import { createContext, useContext, useEffect, useState } from 'react'
import { hasBackend, supabase } from '../lib/supabase.js'
import { clearApiCache } from '../data/api.js'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  // Demo mode (no backend settings): pretend we are signed in.
  const [session, setSession] = useState(hasBackend ? null : { demo: true })
  const [loading, setLoading] = useState(hasBackend)

  useEffect(() => {
    if (!hasBackend) return
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })
    const { data } = supabase.auth.onAuthStateChange((event, s) => {
      if (event === 'SIGNED_IN' || event === 'SIGNED_OUT') clearApiCache() // never show one person's data to the next
      setSession(s)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  const signOut = async () => {
    clearApiCache()
    if (hasBackend) await supabase.auth.signOut()
    else setSession(null)
  }

  return <AuthContext.Provider value={{ session, loading, signOut }}>{children}</AuthContext.Provider>
}

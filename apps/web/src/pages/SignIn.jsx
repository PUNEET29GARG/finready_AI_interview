import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../auth/AuthProvider.jsx'
import { supabase } from '../lib/supabase.js'
import { ErrorBox, btnOutline, btnPrimary } from '../components/ui.jsx'
import logo from '../assets/logo-full-reversed.png'

const GOOGLE_ENABLED = true
const EMAIL_CODE_ENABLED = false // switch on after an email sender is connected in Supabase
const inputCls = 'w-full rounded-xl border-[1.5px] border-line-input bg-white px-3.5 py-3 text-[15px] text-ink'

export default function SignIn() {
  const { session, loading } = useAuth()
  const [email, setEmail] = useState('')
  const [code, setCode] = useState('')
  const [step, setStep] = useState('email') // email | code
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)

  if (loading) return null
  if (session) return <Navigate to="/home" replace />

  const fail = (e) => setError(new Error(e?.message || 'Something went wrong. Try again.'))

  async function sendCode(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.signInWithOtp({ email: email.trim(), options: { shouldCreateUser: true } })
    setBusy(false)
    if (err) return fail(err)
    setStep('code')
  }

  async function verify(e) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const { error: err } = await supabase.auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'email' })
    setBusy(false)
    if (err) return fail(err) // on success, the session arrives and we redirect
  }

  async function google() {
    setError(null)
    const { error: err } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: window.location.origin + '/home' } })
    if (err) fail(err)
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink p-5">
      <div className="flex w-full max-w-[420px] flex-col gap-5 rounded-3xl bg-white p-8">
        <div className="flex flex-col items-center gap-2 rounded-2xl bg-ink px-4 py-5">
          <img src={logo} alt="FinReady" className="w-[84px]" />
          <span className="text-xl font-extrabold text-white">FinReady</span>
        </div>
        <div>
          <h1 className="m-0 text-2xl font-extrabold">Sign in</h1>
          <p className="mb-0 mt-1.5 text-sm text-ink-2">
            {!EMAIL_CODE_ENABLED ? 'Continue with your Google account.' : step === 'email' ? 'We will email you a one-time code. No password needed.' : `Enter the code we sent to ${email}.`}
          </p>
        </div>

        {!EMAIL_CODE_ENABLED ? (
          <ErrorBox error={error} />
        ) : step === 'email' ? (
          <form onSubmit={sendCode} className="flex flex-col gap-3.5">
            <label htmlFor="email" className="text-[13px] font-semibold text-ink-2">Email address</label>
            <input id="email" type="email" required autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} className={inputCls} />
            <ErrorBox error={error} />
            <button type="submit" disabled={busy || !email.trim()} className={btnPrimary}>{busy ? 'Sending…' : 'Email me a code'}</button>
          </form>
        ) : (
          <form onSubmit={verify} className="flex flex-col gap-3.5">
            <label htmlFor="code" className="text-[13px] font-semibold text-ink-2">One-time code</label>
            <input id="code" inputMode="numeric" autoComplete="one-time-code" required value={code} onChange={(e) => setCode(e.target.value.replace(/\s/g, ''))} className={`${inputCls} tracking-[0.3em]`} />
            <ErrorBox error={error} />
            <button type="submit" disabled={busy || code.length < 6} className={btnPrimary}>{busy ? 'Checking…' : 'Sign in'}</button>
            <button type="button" onClick={() => { setStep('email'); setCode(''); setError(null) }} className={btnOutline}>Use a different email</button>
          </form>
        )}

        {GOOGLE_ENABLED && (
          <button type="button" onClick={google} className={EMAIL_CODE_ENABLED ? btnOutline : btnPrimary}>Continue with Google</button>
        )}
      </div>
    </div>
  )
}

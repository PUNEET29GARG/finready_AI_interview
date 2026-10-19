import { useEffect, useState } from 'react'

// Small shared pieces used by several screens.

export function formatDate(iso) {
  return new Date(iso + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// Loads data when the screen opens. Returns { data, error, loading, reload }.
export function useLoad(fn, deps = []) {
  const [state, setState] = useState({ data: null, error: null, loading: true })
  const [tick, setTick] = useState(0)
  useEffect(() => {
    let live = true
    setState((s) => ({ ...s, loading: true, error: null }))
    fn()
      .then((data) => live && setState({ data, error: null, loading: false }))
      .catch((error) => live && setState({ data: null, error, loading: false }))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick])
  return { ...state, reload: () => setTick((t) => t + 1) }
}

export function PageHeader({ title, subtitle, children }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.02em]">{title}</h1>
        {subtitle && <p className="mb-0 mt-1.5 text-[15px] text-ink-2">{subtitle}</p>}
      </div>
      {children}
    </header>
  )
}

export function Card({ className = '', children, ...rest }) {
  return (
    <section className={`min-w-0 rounded-[20px] border border-line bg-white p-6 ${className}`} {...rest}>
      {children}
    </section>
  )
}

export function Chip({ tone = 'blue', children }) {
  const tones = {
    blue: 'bg-blue-tint text-blue-text',
    orange: 'bg-orange-tint text-orange-deep',
  }
  return <span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${tones[tone]}`}>{children}</span>
}

export function ErrorBox({ error, onRetry }) {
  if (!error) return null
  return (
    <div role="alert" className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] border border-danger-line bg-red-tint px-4 py-3 text-sm text-danger">
      <span>{error.message}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="rounded-[10px] border border-danger bg-white px-3 py-1.5 text-[13px] font-bold text-danger">
          Try again
        </button>
      )}
    </div>
  )
}

export function Loading({ label = 'Loading…' }) {
  return (
    <p role="status" className="m-0 text-sm text-ink-2">
      {label}
    </p>
  )
}

// Two or three buttons where exactly one is selected (filters, Speak/Type).
export function Segmented({ label, value, options, onChange, bg = 'bg-segment' }) {
  return (
    <div role="group" aria-label={label} className={`flex rounded-xl p-1 ${bg}`}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`inline-flex min-h-9 items-center gap-1.5 rounded-[9px] border-0 px-3.5 py-2 text-sm ${
            value === o.value ? 'bg-white font-bold text-ink' : 'bg-transparent font-semibold text-ink-2'
          }`}
        >
          {o.icon}
          {o.label}
        </button>
      ))}
    </div>
  )
}

export const btnPrimary =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[14px] border-0 bg-orange px-5 py-3.5 text-[15px] font-extrabold text-ink no-underline hover:no-underline disabled:cursor-not-allowed disabled:opacity-60'
export const btnOutline =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-[12px] border-[1.5px] border-line-input bg-white px-[18px] py-3 text-sm font-bold text-ink no-underline hover:no-underline disabled:opacity-60'

// A pop-up that asks "are you sure?" before something is deleted.
export function ConfirmDialog({ title, body, confirmLabel, busy, error, onConfirm, onCancel }) {
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onCancel()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onCancel])
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-5" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="dlg-title"
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[440px] flex-col gap-4 rounded-[20px] bg-white p-6"
      >
        <h2 id="dlg-title" className="m-0 text-xl font-extrabold">
          {title}
        </h2>
        <p className="m-0 text-sm leading-[1.55] text-ink-body">{body}</p>
        <ErrorBox error={error} />
        <div className="flex justify-end gap-2.5">
          <button type="button" onClick={onCancel} className={btnOutline} autoFocus>
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            disabled={busy}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl border-0 bg-danger px-[18px] py-3 text-sm font-bold text-white disabled:opacity-60"
          >
            {busy ? 'Deleting…' : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  )
}

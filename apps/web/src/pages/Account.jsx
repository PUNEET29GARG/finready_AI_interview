import { useEffect, useState } from 'react'
import Icon from '../components/Icon.jsx'
import { Card, ConfirmDialog, ErrorBox, Loading, PageHeader, btnPrimary, useLoad } from '../components/ui.jsx'
import { deleteAccount, getAccount, updatePreferences } from '../data/api.js'

const inputCls = 'rounded-xl border-[1.5px] border-line-input bg-white px-3.5 py-3 text-[15px] text-ink'
const labelCls = 'text-[13px] font-semibold text-ink-2'

export default function Account() {
  const { data, error, loading, reload } = useLoad(getAccount)
  const [form, setForm] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [busy, setBusy] = useState(false)
  const [delError, setDelError] = useState(null)
  const [deleted, setDeleted] = useState(false)

  useEffect(() => {
    if (data) setForm({ name: data.name, ...data.preferences })
  }, [data])

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  if (!form) return <Loading />

  if (deleted) {
    return (
      <Card className="max-w-[520px]">
        <h1 className="m-0 text-2xl font-extrabold">Your account is deleted</h1>
        <p className="text-sm leading-[1.55] text-ink-body">This is a demo, so nothing was really removed. Refresh the page to start again.</p>
      </Card>
    )
  }

  const set = (k) => (e) => {
    setSaved(false)
    setForm({ ...form, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value })
  }
  const goalOk = Number(form.weeklyGoal) >= 1 && Number(form.weeklyGoal) <= 14
  const nameOk = form.name.trim().length > 0

  async function save() {
    setSaving(true)
    setSaveError(null)
    try {
      await updatePreferences({ name: form.name.trim(), answerMode: form.answerMode, weeklyGoal: Number(form.weeklyGoal), readAloud: form.readAloud })
      setSaved(true)
    } catch (e) {
      setSaveError(e)
    } finally {
      setSaving(false)
    }
  }

  async function doDelete() {
    setBusy(true)
    setDelError(null)
    try {
      await deleteAccount()
      setDeleted(true)
    } catch (e) {
      setDelError(e)
      setBusy(false)
    }
  }

  return (
    <>
      <PageHeader title="Account" subtitle="Your profile, preferences and data." />

      <div className="grid items-start gap-5 min-[900px]:grid-cols-2">
        <Card className="flex flex-col gap-[18px]">
          <div className="flex items-center gap-4">
            <span className="flex size-16 flex-none items-center justify-center rounded-full bg-blue-tint text-[22px] font-extrabold text-blue-text">{data.initials}</span>
            <div className="min-w-0">
              <h2 className="m-0 text-xl font-extrabold">{data.name}</h2>
              <p className="mb-0 mt-0.5 break-all text-sm text-ink-2">{data.email}</p>
            </div>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="display-name" className={labelCls}>
              Display name
            </label>
            <input id="display-name" type="text" value={form.name} onChange={set('name')} className={inputCls} aria-invalid={!nameOk} />
            {!nameOk && <span className="text-xs text-danger">Enter a name.</span>}
          </div>
          <div className="flex flex-col gap-2.5">
            <span className={labelCls}>Sign-in methods</span>
            {data.signIn.map((s) => (
              <div key={s.name} className="flex items-center justify-between rounded-xl border border-line-soft bg-field px-3.5 py-3">
                <span className="text-sm font-semibold">{s.name}</span>
                <span className="text-xs font-bold text-success">{s.state}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-4">
          <h2 className="m-0 text-[19px] font-bold">Preferences</h2>
          <div className="flex flex-col gap-2">
            <label htmlFor="answer-mode" className={labelCls}>
              Default answer mode
            </label>
            <select id="answer-mode" value={form.answerMode} onChange={set('answerMode')} className={inputCls}>
              <option value="speak">Speak</option>
              <option value="type">Type</option>
            </select>
          </div>
          <div className="flex flex-col gap-2">
            <label htmlFor="weekly-goal" className={labelCls}>
              Weekly goal (interviews per week)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              <input id="weekly-goal" type="number" min="1" max="14" value={form.weeklyGoal} onChange={set('weeklyGoal')} className={`${inputCls} w-24`} aria-invalid={!goalOk} />
              <span className={`text-[13px] ${goalOk ? 'text-ink-2' : 'text-danger'}`}>Set any number from 1 to 14.</span>
            </div>
          </div>
          <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-line-soft bg-field px-3.5 py-3">
            <span className="text-sm font-semibold">Read questions aloud automatically</span>
            <input type="checkbox" checked={form.readAloud} onChange={set('readAloud')} className="size-[22px] accent-orange" />
          </label>
          <ErrorBox error={saveError} onRetry={save} />
          <div className="flex items-center gap-3">
            <button type="button" onClick={save} disabled={saving || !goalOk || !nameOk} className={btnPrimary}>
              {saving ? 'Saving…' : 'Save changes'}
            </button>
            {saved && (
              <span role="status" className="text-[13px] font-semibold text-success">
                Saved
              </span>
            )}
          </div>
        </Card>

        <Card className="flex flex-col gap-3.5">
          <h2 className="m-0 text-[19px] font-bold">Your data</h2>
          <div className="grid gap-2.5 sm:grid-cols-3">
            <Tile bg="bg-orange-tint" fg="text-orange-deep" label="Interview details" value="90 days" />
            <Tile bg="bg-blue-tint" fg="text-blue-text" label="Progress summary" value="1 year" />
            <Tile bg="bg-line-soft" fg="text-ink-body" label="Voice recordings" value="Never saved" />
          </div>
          <p className="m-0 text-sm leading-[1.55] text-ink-2">
            We keep the text of your answers and feedback for 90 days, and only for your last 2 tries on each topic. After that, only a short progress summary stays, for 1 year. You can delete any interview yourself.
          </p>
          <a href="#privacy" className="text-sm font-bold">
            Read the privacy notice
          </a>
        </Card>

        <section className="flex min-w-0 flex-col gap-3 rounded-[20px] border-[1.5px] border-danger-line bg-white p-6">
          <h2 className="m-0 text-[19px] font-bold text-danger">Delete account</h2>
          <p className="m-0 text-sm leading-[1.55] text-ink-body">This permanently deletes your profile, interviews and progress. It cannot be undone.</p>
          <div>
            <button
              type="button"
              onClick={() => setConfirmDelete(true)}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl border-[1.5px] border-danger bg-white px-[18px] py-3 text-sm font-bold text-danger"
            >
              <Icon name="trash" />
              Delete my account
            </button>
          </div>
        </section>
      </div>

      {confirmDelete && (
        <ConfirmDialog
          title="Delete your account?"
          body="This permanently deletes your profile, interviews and progress. It cannot be undone."
          confirmLabel="Yes, delete my account"
          busy={busy}
          error={delError}
          onConfirm={doDelete}
          onCancel={() => setConfirmDelete(false)}
        />
      )}
    </>
  )
}

function Tile({ bg, fg, label, value }) {
  return (
    <div className={`flex flex-col gap-1 rounded-[14px] p-3.5 ${bg}`}>
      <span className={`text-xs font-bold ${fg}`}>{label}</span>
      <span className="text-lg font-extrabold">{value}</span>
    </div>
  )
}

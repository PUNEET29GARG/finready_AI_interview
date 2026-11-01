import { useMemo, useState } from 'react'
import { Card, ErrorBox, Loading, PageHeader, Segmented, formatDate, useLoad } from '../components/ui.jsx'
import { getActivityEvents, getActivityFlagged, getActivityFrequency, getActivityLearner, getActivityLearners, getAdminFunnel, getAdminSettings, getAdminUsage, updateAdminSettings } from '../data/api.js'
import { downloadCsv } from '../lib/csv.js'

// Internal page for the product owner. The server checks the admin email, so a learner who
// opens this address only sees an error message.
const n = (v) => Number(v || 0).toLocaleString('en-IN')

export default function Admin() {
  const [tab, setTab] = useState('usage')
  const [days, setDays] = useState(7)
  return (
    <>
      <PageHeader title="Admin" subtitle="For the FinReady team only. Learner answers are shown only where the safety check flagged them." />
      <div className="flex flex-wrap items-center gap-3">
        <Segmented
          label="Section"
          value={tab}
          onChange={(v) => {
            setTab(v)
            setDays(v === 'usage' ? 7 : 30)
          }}
          options={[
            { value: 'usage', label: 'AI usage' },
            { value: 'funnel', label: 'Learner funnel' },
            { value: 'activity', label: 'Learner activity' },
            { value: 'settings', label: 'Settings' },
          ]}
        />
        {tab !== 'settings' && (
          <Segmented
            label="Period"
            value={days}
            onChange={setDays}
            options={(tab === 'usage' ? [7, 30] : [7, 30, 90]).map((d) => ({ value: d, label: `Last ${d} days` }))}
          />
        )}
      </div>
      {tab === 'usage' ? <Usage days={days} /> : tab === 'funnel' ? <Funnel days={days} /> : tab === 'activity' ? <Activity days={days} /> : <Settings />}
    </>
  )
}

function Tile({ label, value, sub }) {
  return (
    <div className="flex min-w-[150px] flex-1 flex-col gap-1 rounded-[14px] bg-field px-4 py-3.5">
      <span className="text-xs font-bold text-ink-3">{label}</span>
      <span className="text-[26px] font-extrabold tracking-[-0.02em]">{value}</span>
      {sub && <span className="text-xs text-ink-2">{sub}</span>}
    </div>
  )
}

function Bar({ pct, tone = 'bg-orange' }) {
  return (
    <div className="h-2.5 w-full overflow-hidden rounded-full bg-line-soft">
      <div className={`h-full rounded-full ${tone}`} style={{ width: `${Math.max(0, Math.min(100, pct))}%` }} />
    </div>
  )
}

function Table({ head, rows, empty = 'Nothing yet.' }) {
  if (!rows.length) return <p className="m-0 text-sm text-ink-2">{empty}</p>
  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[480px] border-collapse text-left text-sm">
        <thead>
          <tr>
            {head.map((h, i) => (
              <th key={h} className={`border-b border-line-soft px-2 py-2 text-xs font-bold text-ink-3 ${i ? 'text-right' : ''}`}>
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={i}>
              {r.map((c, j) => (
                <td key={j} className={`border-b border-line-soft px-2 py-2 ${j ? 'text-right tabular-nums' : 'font-semibold'}`}>
                  {c}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function Usage({ days }) {
  const { data: u, error, loading, reload } = useLoad(() => getAdminUsage(days), [days])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const t = u.today
  const lim = u.limits.providerDailyRequests
  const avg = t.calls ? Math.round((t.inputTokens + t.outputTokens) / t.calls) : 0
  const pct = lim ? Math.round((t.calls / lim) * 100) : 0
  return (
    <>
      <Card className="flex flex-col gap-4">
        <h2 className="m-0 text-[19px] font-bold">Today ({formatDate(t.day)}, India time)</h2>
        <div className="flex flex-wrap gap-3">
          <Tile label="AI calls" value={n(t.calls)} sub={`${n(t.failed)} failed`} />
          <Tile label="Learners using AI" value={n(t.learners)} />
          <Tile label="Tokens in" value={n(t.inputTokens)} />
          <Tile label="Tokens out" value={n(t.outputTokens)} sub={`about ${n(avg)} per call in total`} />
        </div>
        {lim ? (
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap justify-between gap-2 text-sm">
              <span className="font-semibold">
                {n(t.calls)} of {n(lim)} requests a day ({pct}%)
              </span>
              <span className="text-ink-2">Limit you entered from AI Studio</span>
            </div>
            <Bar pct={pct} tone={pct >= 90 ? 'bg-danger' : 'bg-orange'} />
          </div>
        ) : (
          <p className="m-0 text-sm text-ink-2">
            Add the daily request limit from AI Studio as GEMINI_DAILY_REQUESTS in the API settings to see a progress bar here.
          </p>
        )}
        <p className="m-0 text-xs leading-[1.5] text-ink-3">
          Our meter counts one call per answer reviewed. Google may count slightly more, because a retry or a switch to the next model is another request. Google counts per project and resets at midnight Pacific time (about 12:30 pm India time until early November, then 1:30 pm), while ours resets at midnight India time. AI Studio shows Google's own figure.
        </p>
        <p className="m-0 text-xs text-ink-3">
          Each learner may use {n(u.limits.perLearnerAiCalls)} AI calls and start {n(u.limits.perLearnerInterviews)} interviews a day.
        </p>
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">By day</h2>
        <Table
          head={['Day', 'Calls', 'Failed', 'Learners', 'Tokens in', 'Tokens out']}
          rows={[...u.series].reverse().map((d) => [formatDate(d.day), n(d.calls), n(d.failed), n(d.learners), n(d.inputTokens), n(d.outputTokens)])}
        />
        {u.truncated && <p className="m-0 text-xs text-danger">Very busy period: only the latest 20,000 calls are counted.</p>}
      </Card>

      <div className="grid gap-5 min-[900px]:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="m-0 text-[19px] font-bold">Which model answered</h2>
          <Table head={['Model', 'Calls', 'Avg seconds', 'Tokens in', 'Tokens out']} rows={u.byModel.map((m) => [m.model, n(m.calls), m.avgSeconds === null || m.avgSeconds === undefined ? '-' : m.avgSeconds.toFixed(1), n(m.inputTokens), n(m.outputTokens)])} />
        </Card>
        <Card className="flex flex-col gap-3">
          <h2 className="m-0 text-[19px] font-bold">Answer or follow-up</h2>
          <Table head={['Kind', 'Calls', 'Failed']} rows={u.byPurpose.map((p) => [p.purpose === 'followup' ? 'Follow-up' : 'Main answer', n(p.calls), n(p.failed)])} />
        </Card>
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Recent AI problems</h2>
        <p className="m-0 text-xs text-muted">Calls that failed, or where another model had to step in. The note says why.</p>
        {(u.recentProblems ?? []).length === 0 ? (
          <p className="m-0 text-sm text-muted">No problems in this period.</p>
        ) : (
          <Table head={['When', 'Result', 'Answered by', 'What happened']} rows={u.recentProblems.map((x) => [new Date(x.at).toLocaleString(), x.ok ? 'Worked after fallback' : 'Failed', x.model || '-', x.error])} />
        )}
      </Card>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Heaviest users</h2>
        <Table
          head={['Learner', 'Calls', 'Tokens in', 'Tokens out']}
          rows={u.topLearners.map((l) => [`${l.name} (${l.code})`, n(l.calls), n(l.inputTokens), n(l.outputTokens)])}
        />
      </Card>
    </>
  )
}

function Switch({ label, hint, checked, onChange, busy }) {
  return (
    <div className="flex items-start justify-between gap-4 rounded-[14px] border border-line-soft bg-white px-4 py-3.5">
      <div className="flex min-w-0 flex-col gap-1">
        <span className="text-[15px] font-bold">{label}</span>
        <span className="text-sm leading-[1.5] text-ink-2">{hint}</span>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={busy}
        onClick={() => onChange(!checked)}
        className={`relative mt-0.5 h-8 w-14 flex-none rounded-full border-0 transition-colors disabled:opacity-60 ${checked ? 'bg-orange' : 'bg-line-input'}`}
      >
        <span className={`absolute top-1 size-6 rounded-full bg-white shadow transition-all ${checked ? 'left-[28px]' : 'left-1'}`} />
        <span className="sr-only">{checked ? 'On' : 'Off'}</span>
      </button>
    </div>
  )
}

function Settings() {
  const { data, error, loading, reload } = useLoad(() => getAdminSettings(), [])
  const [busy, setBusy] = useState(false)
  const [saveError, setSaveError] = useState(null)
  const [value, setValue] = useState(null)
  const s = value ?? data
  async function change(patch) {
    setBusy(true)
    setSaveError(null)
    try {
      setValue(await updateAdminSettings(patch))
    } catch (e) {
      setSaveError(e)
    } finally {
      setBusy(false)
    }
  }
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <Card className="flex max-w-[760px] flex-col gap-4">
      <h2 className="m-0 text-[19px] font-bold">Settings for all learners</h2>
      <Switch
        label="Show scores on the Performance page"
        hint="On: learners see scores out of 10, the average and the change since their last try. Off: they see only levels (Strong, Getting there, Needs work) and trends (Improving, About the same, Slipping), with no numbers."
        checked={s.showScores}
        busy={busy}
        onChange={(v) => change({ showScores: v })}
      />
      <Switch
        label="Ask follow-up questions"
        hint="On: after a good answer, Riya may ask one follow-up question. Off: no follow-up questions are asked at all. Weak or wrong answers never get a follow-up either way."
        checked={s.followUps}
        busy={busy}
        onChange={(v) => change({ followUps: v })}
      />
      <ErrorBox error={saveError} />
      <p className="m-0 text-xs leading-[1.5] text-ink-3">A change takes effect straight away. In rare cases another running copy of the server can take up to 30 seconds to notice it. Both settings are on by default.</p>
    </Card>
  )
}

function Funnel({ days }) {
  const { data: f, error, loading, reload } = useLoad(() => getAdminFunnel(days), [days])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <>
      <Card className="flex flex-col gap-4">
        <h2 className="m-0 text-[19px] font-bold">Funnel, last {f.days} days</h2>
        <p className="m-0 text-sm text-ink-2">Learners at each step. The percentage is out of the learners who opened the app.</p>
        <div className="flex flex-col gap-3.5">
          {f.stages.map((s) => (
            <div key={s.key} className="flex flex-col gap-1.5">
              <div className="flex flex-wrap justify-between gap-2 text-sm">
                <span className="font-semibold">{s.label}</span>
                <span className="tabular-nums text-ink-2">
                  {n(s.learners)} learners · {s.pct}%
                </span>
              </div>
              <Bar pct={s.pct} />
            </div>
          ))}
        </div>
        <div className="flex flex-wrap gap-3">
          <Tile label="Came back on 2 or more days" value={n(f.returning)} sub="learners" />
          <Tile label="Daily limit reached" value={n(f.problems.limitHits)} sub="times" />
          <Tile label="Answers flagged" value={n(f.problems.flagged)} sub="off-topic or unsafe" />
          <Tile label="AI errors" value={n(f.problems.aiErrors)} sub="times" />
        </div>
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Last {f.series.length} days</h2>
        <Table
          head={['Day', 'Active learners', 'Interviews started', 'Interviews completed']}
          rows={[...f.series].reverse().map((d) => [formatDate(d.day), n(d.active), n(d.started), n(d.completed)])}
        />
        {f.truncated && <p className="m-0 text-xs text-danger">Very busy period: only the latest 20,000 events are counted.</p>}
      </Card>
    </>
  )
}

const when = (iso) => (iso ? new Date(iso).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' }) : '-')
const STATUS_TONE = { 'Comes back': 'bg-field text-success', 'Dropped off': 'bg-red-tint text-danger', New: 'bg-blue-tint text-blue-text', 'Not seen in this period': 'bg-line-soft text-ink-2' }

function CsvButton({ label, onClick }) {
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState(null)
  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true)
          setErr(null)
          try {
            await onClick()
          } catch (e) {
            setErr(e)
          } finally {
            setBusy(false)
          }
        }}
        className="rounded-[10px] border border-line-input bg-white px-3 py-2 text-[13px] font-bold text-ink disabled:opacity-60"
      >
        {busy ? 'Preparing…' : label}
      </button>
      {err && <span className="text-xs text-danger">{err.message}</span>}
    </span>
  )
}

function Activity({ days }) {
  const [view, setView] = useState('learners')
  return (
    <>
      <Segmented
        label="Activity view"
        value={view}
        onChange={setView}
        options={[
          { value: 'learners', label: 'Learners' },
          { value: 'frequency', label: 'Who comes back' },
          { value: 'flagged', label: 'Flagged answers' },
        ]}
      />
      {view === 'learners' ? <LearnerActivity days={days} /> : view === 'frequency' ? <Frequency /> : <Flagged days={days} />}
    </>
  )
}

function LearnerActivity({ days }) {
  const { data: d, error, loading, reload } = useLoad(() => getActivityLearners(days), [days])
  const [q, setQ] = useState('')
  const [filter, setFilter] = useState('all')
  const [openId, setOpenId] = useState(null)
  const list = useMemo(() => {
    const t = q.trim().toLowerCase()
    return (d?.learners ?? []).filter((l) => (filter === 'all' || l.status === filter) && (!t || l.email.toLowerCase().includes(t) || l.name.toLowerCase().includes(t)))
  }, [d, q, filter])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const tt = d.totals
  return (
    <>
      <Card className="flex flex-col gap-4">
        <h2 className="m-0 text-[19px] font-bold">Learners, last {d.days} days</h2>
        <div className="flex flex-wrap gap-3">
          <Tile label="Learners" value={n(tt.learners)} sub="signed up" />
          <Tile label="Come back" value={n(tt.comesBack)} sub="2 or more days, seen this week" />
          <Tile label="Dropped off" value={n(tt.droppedOff)} sub="not seen for 7 days" />
          <Tile label="New" value={n(tt.isNew)} sub="one day so far" />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or email"
            aria-label="Search learners"
            className="min-h-11 min-w-[220px] flex-1 rounded-[10px] border border-line-input bg-field px-3 text-sm"
          />
          <select value={filter} onChange={(e) => setFilter(e.target.value)} aria-label="Filter by status" className="min-h-11 rounded-[10px] border border-line-input bg-white px-3 text-sm">
            <option value="all">All learners</option>
            <option value="Comes back">Come back</option>
            <option value="Dropped off">Dropped off</option>
            <option value="New">New</option>
            <option value="Not seen in this period">Not seen in this period</option>
          </select>
          <CsvButton
            label="Download learners (CSV)"
            onClick={() =>
              downloadCsv(`finready-learners-${d.days}d.csv`, ['Name', 'Email', 'Joined', 'Last seen', 'Active days', 'Status', 'Interviews started', 'Interviews completed', 'Answers', 'Skipped', 'Flagged', 'AI errors', 'Limit hits', 'Device', 'Browser'], list.map((l) => [l.name, l.email, l.joined, l.lastSeen ?? '', l.activeDays, l.status, l.started, l.completed, l.answered, l.skipped, l.flagged, l.aiErrors, l.limitHits, l.device, l.browser]))
            }
          />
          <CsvButton
            label="Download every event (CSV)"
            onClick={async () => {
              const rows = await getActivityEvents(d.days)
              downloadCsv(`finready-events-${d.days}d.csv`, ['Time', 'Name', 'Email', 'Event', 'Detail', 'Device', 'Browser'], rows.map((r) => [r.at, r.name, r.email, r.event, r.detail, r.device, r.browser]))
            }}
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[820px] border-collapse text-left text-sm">
            <thead>
              <tr>
                {['Learner', 'Status', 'Last seen', 'Active days', 'Started', 'Completed', 'Answers', 'Skipped', 'Flagged', 'Device'].map((h, i) => (
                  <th key={h} className={`border-b border-line-soft px-2 py-2 text-xs font-bold text-ink-3 ${i > 1 ? 'text-right' : ''}`}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {list.map((l) => (
                <tr key={l.id}>
                  <td className="border-b border-line-soft px-2 py-2">
                    <button type="button" onClick={() => setOpenId(l.id === openId ? null : l.id)} className="border-0 bg-transparent p-0 text-left font-semibold text-ink underline">
                      {l.name || '(no name)'}
                    </button>
                    <div className="text-xs text-ink-2">{l.email || 'email not recorded yet'}</div>
                  </td>
                  <td className="border-b border-line-soft px-2 py-2"><span className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${STATUS_TONE[l.status] ?? ''}`}>{l.status}</span></td>
                  <td className="border-b border-line-soft px-2 py-2 text-right">{when(l.lastSeen)}</td>
                  {[l.activeDays, l.started, l.completed, l.answered, l.skipped, l.flagged].map((v, i) => (
                    <td key={i} className="border-b border-line-soft px-2 py-2 text-right tabular-nums">{n(v)}</td>
                  ))}
                  <td className="border-b border-line-soft px-2 py-2 text-right text-xs">{l.device ? `${l.device} · ${l.browser}` : '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {!list.length && <p className="m-0 mt-2 text-sm text-ink-2">No learners match.</p>}
        </div>
        <p className="m-0 text-xs text-ink-2">An email shows after that learner next opens the app. Detailed activity is kept for 90 days, then only totals remain.</p>
        {d.truncated && <p className="m-0 text-xs text-danger">Very busy period: only the latest 20,000 events are counted.</p>}
      </Card>
      {openId && <Timeline id={openId} onClose={() => setOpenId(null)} />}
    </>
  )
}

function Timeline({ id, onClose }) {
  const { data: t, error, loading, reload } = useLoad(() => getActivityLearner(id), [id])
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-[19px] font-bold">{t ? `${t.learner.name || 'Learner'} · ${t.learner.email || 'no email yet'}` : 'Timeline'}</h2>
        <div className="flex gap-2">
          {t && <CsvButton label="Download timeline (CSV)" onClick={() => downloadCsv(`finready-timeline-${t.learner.id}.csv`, ['Time', 'Event', 'Detail', 'Device', 'Browser'], t.timeline.map((e) => [e.at, e.event, e.detail, e.device, e.browser]))} />}
          <button type="button" onClick={onClose} className="rounded-[10px] border border-line-input bg-white px-3 py-2 text-[13px] font-bold">Close</button>
        </div>
      </div>
      {loading ? <Loading /> : error ? <ErrorBox error={error} onRetry={reload} /> : (
        <>
          <p className="m-0 text-xs text-ink-2">Joined {t.learner.joined}. The latest {t.timeline.length} events, newest first.</p>
          {t.flagged.length > 0 && (
            <div className="flex flex-col gap-2 rounded-[14px] bg-red-tint px-4 py-3 text-sm text-danger">
              <strong>Flagged answers from this learner</strong>
              {t.flagged.map((f, i) => (
                <div key={i}><span className="text-xs">{when(f.at)} · {f.kind}</span><div className="whitespace-pre-wrap">{f.answer}</div></div>
              ))}
            </div>
          )}
          <Table head={['Time', 'Event', 'Detail', 'Device']} rows={t.timeline.map((e) => [when(e.at), e.event.replaceAll('_', ' '), e.detail || '-', e.device ? `${e.device} · ${e.browser}` : '-'])} />
        </>
      )}
    </Card>
  )
}

function Frequency() {
  const { data: f, error, loading, reload } = useLoad(() => getActivityFrequency(), [])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <>
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Active learners each week</h2>
        <p className="m-0 text-sm text-ink-2">New means their first week with activity. Returning means they were also active in an earlier week.</p>
        <Table head={['Week starting (Monday)', 'Active', 'New', 'Returning']} rows={[...f.series].reverse().map((w) => [formatDate(w.week), n(w.active), n(w.new), n(w.returning)])} />
      </Card>
      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Do they come back?</h2>
        <p className="m-0 text-sm text-ink-2">Each row is the learners who first appeared that week. The columns show how many of them were active 1, 2, 3 and more weeks later.</p>
        <Table
          head={['First week', 'Learners', 'Week 0', '+1', '+2', '+3', '+4', '+5', '+6', '+7']}
          rows={f.cohorts.map((c) => [formatDate(c.week), n(c.learners), ...c.offsets.map((v) => (v === null ? '' : `${v}%`))])}
          empty="Not enough activity yet."
        />
      </Card>
    </>
  )
}

function Flagged({ days }) {
  const { data: rows, error, loading, reload } = useLoad(() => getActivityFlagged(days), [days])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  return (
    <Card className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-[19px] font-bold">Flagged answers, last {days} days</h2>
        <CsvButton label="Download (CSV)" onClick={() => downloadCsv(`finready-flagged-${days}d.csv`, ['Time', 'Name', 'Email', 'Reason', 'Where', 'Answer'], rows.map((r) => [r.at, r.name, r.email, r.reason, r.kind, r.answer]))} />
      </div>
      <p className="m-0 text-sm text-ink-2">Abusive answers and attempts to change the AI's instructions, with who sent them. Messages from learners who seem to be struggling are never saved.</p>
      {rows.length === 0 ? <p className="m-0 text-sm text-ink-2">Nothing flagged in this period.</p> : (
        <div className="flex flex-col gap-3">
          {rows.map((r, i) => (
            <div key={i} className="rounded-[14px] border border-line-soft px-4 py-3 text-sm">
              <div className="flex flex-wrap justify-between gap-2"><strong>{r.name || '(no name)'} · {r.email || 'no email'}</strong><span className="text-xs text-ink-2">{when(r.at)} · {r.kind}</span></div>
              <div className="mt-1.5 whitespace-pre-wrap text-ink-body">{r.answer}</div>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

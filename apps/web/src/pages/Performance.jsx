import { Link } from 'react-router-dom'
import { Card, ErrorBox, Loading, PageHeader, btnPrimary, formatDate, useLoad } from '../components/ui.jsx'
import { getPerformance } from '../data/api.js'

// The learner's progress. An admin can switch scores off: then the server sends only bands such as
// "Strong" and trends such as "Improving", and this page shows those instead of numbers.
const BANDS = {
  strong: { label: 'Strong', cls: 'bg-[#e3f3ea] text-success', bar: 'bg-success', h: 100 },
  getting_there: { label: 'Getting there', cls: 'bg-orange-tint text-orange-deep', bar: 'bg-orange', h: 66 },
  needs_work: { label: 'Needs work', cls: 'bg-[#fbe9e9] text-danger', bar: 'bg-danger', h: 33 },
}
const TRENDS = {
  improving: { label: 'Improving', cls: 'bg-[#e3f3ea] text-success' },
  same: { label: 'About the same', cls: 'bg-segment text-ink-2' },
  slipping: { label: 'Slipping', cls: 'bg-[#fbe9e9] text-danger' },
  first: { label: 'First try', cls: 'bg-blue-tint text-blue-text' },
}
const f1 = (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n))
const sign = (n) => (n > 0 ? `+${f1(n)}` : f1(n))

function Pill({ map, k }) {
  const v = map[k]
  if (!v) return null
  return <span className={`inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${v.cls}`}>{v.label}</span>
}

function Kpi({ label, value, sub, tone }) {
  return (
    <div className="flex min-w-[170px] flex-1 flex-col gap-1 rounded-[14px] bg-field px-4 py-3.5">
      <span className="text-xs font-bold text-ink-3">{label}</span>
      <span className={`text-[22px] font-extrabold leading-[1.2] tracking-[-0.02em] ${tone ?? ''}`}>{value}</span>
      {sub && <span className="text-xs text-ink-2">{sub}</span>}
    </div>
  )
}

export default function Performance() {
  const { data: p, error, loading, reload } = useLoad(() => getPerformance(), [])
  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />
  const show = p.showScores

  if (p.empty) {
    return (
      <>
        <PageHeader title="Performance" subtitle="How you are doing across your practice interviews." />
        <Card className="flex max-w-[640px] flex-col gap-3">
          <h2 className="m-0 text-[19px] font-bold">Nothing to show yet</h2>
          <p className="m-0 text-sm leading-[1.55] text-ink-2">Finish one practice interview and your progress will appear here. Each topic is compared over your last three tries.</p>
          <div>
            <Link to="/interview" className={btnPrimary}>Start an interview</Link>
          </div>
        </Card>
      </>
    )
  }

  const k = p.kpis
  return (
    <>
      <PageHeader
        title="Performance"
        subtitle={show ? 'Scores are out of 10, from the AI reviewer. Each topic compares your last three tries.' : 'How you are doing in each topic, based on your last three tries.'}
      />

      <Card className="flex flex-wrap gap-3">
        {show && k.average !== null && <Kpi label="Average score" value={`${f1(k.average)} / 10`} sub="Across your topics, latest try" />}
        {k.best && <Kpi label="Best topic" value={k.best.topic} sub={show ? `${f1(k.best.score)} / 10` : BANDS[k.best.band].label} />}
        {k.needsPractice ? (
          <Kpi label="Needs most practice" value={k.needsPractice.topic} sub={show ? `${f1(k.needsPractice.score)} / 10` : BANDS[k.needsPractice.band].label} tone="text-orange-text" />
        ) : (
          <Kpi label="Needs most practice" value="Nothing urgent" sub="Every topic looks strong" />
        )}
        {k.improvement ? (
          <Kpi label={show ? 'Biggest improvement' : 'Most improved'} value={k.improvement.topic} sub={show ? `${sign(k.improvement.change)} since your previous try` : 'Better than your previous try'} tone="text-success" />
        ) : (
          <Kpi label={show ? 'Biggest improvement' : 'Most improved'} value="Not yet" sub="Try a topic again to see change" />
        )}
      </Card>

      <div className="grid items-start gap-5 min-[900px]:grid-cols-2">
        <Card className="flex flex-col gap-3">
          <h2 className="m-0 text-[19px] font-bold">Your latest interviews</h2>
          <div className="flex items-end gap-2 overflow-x-auto pb-1" style={{ minHeight: 190 }} role="img" aria-label="Bar chart of your latest interviews">
            {p.chart.map((c) => (
              <div key={c.id} className="flex min-w-[52px] flex-1 flex-col items-center justify-end gap-1.5" style={{ height: 190 }} title={`${c.topic}, ${formatDate(c.date)}`}>
                <span className="text-xs font-bold text-ink-2">{show ? f1(c.score) : BANDS[c.band].label.split(' ')[0]}</span>
                <div className={`w-full max-w-[44px] rounded-t-lg ${BANDS[c.band].bar}`} style={{ height: `${Math.max(6, show ? c.score * 10 : BANDS[c.band].h) * 1.15}px` }} />
                <span className="line-clamp-2 text-center text-[11px] leading-tight text-ink-3">{c.topic}</span>
              </div>
            ))}
          </div>
        </Card>

        <Card className="flex flex-col gap-3">
          <h2 className="m-0 text-[19px] font-bold">How you answer</h2>
          <p className="m-0 text-xs text-ink-3">{show ? 'Out of 5, over your last five interviews.' : 'Over your last five interviews.'}</p>
          {p.skills.every((s) => s.band === null) ? (
            <p className="m-0 text-sm text-ink-2">These appear once you have answered a few questions.</p>
          ) : (
            <div className="flex flex-col gap-3.5">
              {p.skills.map((s) => (
                <div key={s.key} className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="font-semibold">{s.label}</span>
                    {s.band ? (show ? <span className="tabular-nums text-ink-2">{f1(s.value)} / 5</span> : <Pill map={BANDS} k={s.band} />) : <span className="text-ink-3">-</span>}
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-line-soft">
                    <div className={`h-full rounded-full ${s.band ? BANDS[s.band].bar : ''}`} style={{ width: `${s.band ? (show ? (s.value / 5) * 100 : BANDS[s.band].h) : 0}%` }} />
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <Card className="flex flex-col gap-3">
        <h2 className="m-0 text-[19px] font-bold">Topic by topic</h2>
        <div className="flex flex-col gap-2.5">
          {p.topics.map((t) => (
            <details key={t.topicId} className="rounded-[14px] border border-line-soft bg-white px-4 py-3">
              <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-2">
                <span className="min-w-[160px] flex-1 text-[15px] font-bold">{t.topic}</span>
                <span className="text-xs text-ink-3">{t.attempts} {t.attempts === 1 ? 'try' : 'tries'}</span>
                {show ? (
                  <>
                    <span className="text-sm font-bold tabular-nums">{f1(t.latest)} / 10</span>
                    {t.change !== null && <span className={`text-sm font-bold tabular-nums ${t.change > 0 ? 'text-success' : t.change < 0 ? 'text-danger' : 'text-ink-3'}`}>{sign(t.change)}</span>}
                    {t.tries.length > 1 && <span className="text-xs tabular-nums text-ink-2">{t.tries.map(f1).join(' → ')}</span>}
                  </>
                ) : (
                  <>
                    <Pill map={BANDS} k={t.band} />
                    <Pill map={TRENDS} k={t.trend} />
                  </>
                )}
                <span className="text-xs font-bold text-blue-text">Questions</span>
              </summary>
              <div className="mt-3 flex flex-col gap-2 border-t border-line-soft pt-3">
                {t.questions.map((q) => (
                  <div key={q.q} className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <span className="min-w-[200px] flex-1 leading-[1.45] text-ink-body">{q.q}</span>
                    {q.skipped && <span className="text-xs font-bold text-ink-3">Skipped</span>}
                    {show ? <span className="tabular-nums text-ink-2">{q.scores.map((s) => (s === null ? '-' : f1(s))).join(' → ')}</span> : q.band && <Pill map={BANDS} k={q.band} />}
                  </div>
                ))}
                <div className="pt-1">
                  <Link to="/interview" className="text-sm font-bold">Practise this topic again</Link>
                </div>
              </div>
            </details>
          ))}
        </div>
      </Card>

      {p.latest && (
        <Card className="flex flex-col gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-[19px] font-bold">Latest interview: {p.latest.topic}</h2>
            <span className="text-sm text-ink-2">{formatDate(p.latest.date)}{show && ` · ${f1(p.latest.score)} / 10`}</span>
          </div>
          <ol className="m-0 flex list-none flex-col gap-2 p-0">
            {p.latest.questions.map((q, i) => (
              <li key={q.q} className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-field px-3.5 py-2.5 text-sm">
                <span className="min-w-[200px] flex-1 leading-[1.45]">{i + 1}. {q.q}</span>
                {q.skipped && <span className="text-xs font-bold text-ink-3">Skipped</span>}
                {show ? <span className="font-bold tabular-nums">{q.score === null ? '-' : `${f1(q.score)} / 10`}</span> : q.band && <Pill map={BANDS} k={q.band} />}
              </li>
            ))}
          </ol>
          <div>
            <Link to={`/history/${p.latest.id}`} className="text-sm font-bold">Open the full feedback</Link>
          </div>
        </Card>
      )}
    </>
  )
}

import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Card, Chip, ErrorBox, Loading, formatDate, useLoad } from '../components/ui.jsx'
import { getHistoryItem } from '../data/api.js'

// Full review of one interview: every question with its feedback.
export default function HistoryReview() {
  const { id } = useParams()
  const { data: d, error, loading, reload } = useLoad(() => getHistoryItem(id), [id])

  if (loading) return <Loading />
  if (error) return <div className="flex flex-col gap-3"><ErrorBox error={error} onRetry={reload} /><Link to="/history">Back to history</Link></div>

  return (
    <>
      <header className="flex items-center gap-3.5">
        <Link to="/history" aria-label="Back to history" className="flex size-11 flex-none items-center justify-center rounded-xl border border-line-input bg-white text-ink">
          <Icon name="back" />
        </Link>
        <div>
          <h1 className="m-0 text-2xl font-extrabold tracking-[-0.01em]">{d.topic}</h1>
          <p className="mb-0 mt-1 text-sm text-ink-2">Started {formatDate(d.started)} · available until {formatDate(d.availableUntil)}</p>
        </div>
      </header>

      <Card className="flex max-w-[820px] flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Chip tone={d.status === 'completed' ? 'blue' : 'orange'}>{d.status === 'completed' ? 'Completed' : 'In progress'}</Chip>
          <span className="rounded-md bg-line-soft px-2 py-[3px] text-[11px] font-bold text-ink-2">AI-generated feedback</span>
        </div>
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {d.lines.map((l, i) => (
            <li key={l.q} className="flex flex-col gap-1 rounded-[14px] border border-line-soft bg-field px-4 py-3.5">
              <span className="text-[15px] font-bold">
                {i + 1}. {l.q}
              </span>
              <span className="text-sm leading-[1.55] text-ink-2">
                {l.note} {l.followUp && <span className="font-bold text-blue-text">+ 1 follow-up</span>}
              </span>
            </li>
          ))}
        </ol>
        {d.status !== 'completed' && (
          <Link to={`/interview/${d.id}`} className="inline-flex min-h-11 items-center justify-center self-start rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white no-underline hover:no-underline">
            Resume interview
          </Link>
        )}
      </Card>
    </>
  )
}

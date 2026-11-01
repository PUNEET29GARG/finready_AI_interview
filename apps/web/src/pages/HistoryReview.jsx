import { Link, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Card, Chip, ErrorBox, Loading, formatDate, useLoad } from '../components/ui.jsx'
import { getHistoryItem } from '../data/api.js'
import { primeSpeech } from '../lib/voice.js'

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
        {d.status !== 'completed' && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-[14px] bg-orange-tint px-4 py-3 text-sm text-orange-deep">
            <span>
              This interview is not finished. You have answered {d.answered} of {d.total} questions. Here is the feedback for the questions you answered.
            </span>
            <Link to={`/interview/${d.id}`} onClick={primeSpeech} className="font-bold">
              Resume interview
            </Link>
          </div>
        )}
        {d.lines.length === 0 && <p className="m-0 text-sm text-ink-2">No questions have been answered yet.</p>}
        <ol className="m-0 flex list-none flex-col gap-3 p-0">
          {d.lines.map((l, i) => (
            <li key={l.q} className="flex flex-col gap-3 rounded-[14px] border border-line-soft bg-field px-4 py-3.5">
              <span className="text-[15px] font-bold">
                {i + 1}. {l.q}
              </span>
              {l.answer && (
                <div className="flex flex-col gap-1 rounded-xl bg-white px-3.5 py-3">
                  <span className="text-xs font-bold text-ink-3">Your answer</span>
                  <p className="m-0 whitespace-pre-wrap text-sm leading-[1.55] text-ink-body">{l.answer}</p>
                </div>
              )}
              {l.correctness && <p className="m-0 text-sm font-bold leading-[1.5] text-ink">{l.correctness}</p>}
              {l.wentWell?.length > 0 && <ReviewList title="What went well" tone="text-success" items={l.wentWell} />}
              {l.stronger?.length > 0 && <ReviewList title="To make it stronger" tone="text-orange-text" items={l.stronger} />}
              {(l.expertAnswer || l.modelExplanation) && (
                <div className="flex flex-col gap-1">
                  <span className="text-sm font-bold text-ink-2">What a strong answer covers</span>
                  <p className="m-0 text-sm leading-[1.55] text-ink-body">{l.expertAnswer || l.modelExplanation}</p>
                </div>
              )}
              {l.communicationNote && <p className="m-0 text-sm leading-[1.55] text-ink-2">{l.communicationNote}</p>}
              {l.followUpResult && (
                <div className="flex flex-col gap-2.5 rounded-xl bg-white px-3.5 py-3">
                  <span className="w-fit rounded-md bg-orange px-2 py-[3px] text-[11px] font-extrabold uppercase tracking-wide text-ink">Follow-up</span>
                  <p className="m-0 text-sm font-bold leading-[1.5]">{l.followUpResult.question}</p>
                  <div className="flex flex-col gap-1">
                    <span className="text-xs font-bold text-ink-3">Your answer</span>
                    <p className="m-0 whitespace-pre-wrap text-sm leading-[1.55] text-ink-body">{l.followUpResult.answer}</p>
                  </div>
                  {l.followUpResult.correctness && <p className="m-0 text-sm font-bold leading-[1.5] text-ink">{l.followUpResult.correctness}</p>}
                  {l.followUpResult.wentWell?.length > 0 && <ReviewList title="What went well" tone="text-success" items={l.followUpResult.wentWell} />}
                  {l.followUpResult.stronger?.length > 0 && <ReviewList title="To make it stronger" tone="text-orange-text" items={l.followUpResult.stronger} />}
                  {l.followUpResult.modelExplanation && (
                    <div className="flex flex-col gap-1">
                      <span className="text-sm font-bold text-ink-2">What a strong answer covers</span>
                      <p className="m-0 text-sm leading-[1.55] text-ink-body">{l.followUpResult.modelExplanation}</p>
                    </div>
                  )}
                </div>
              )}
              {l.followUp && !l.followUpResult && (
                <div className="rounded-xl bg-blue-tint px-3.5 py-3">
                  <span className="text-xs font-bold text-blue-text">An interviewer might ask next</span>
                  <p className="m-0 mt-1 text-sm leading-[1.5] text-blue-deep">{l.followUp}</p>
                </div>
              )}
            </li>
          ))}
        </ol>
        {d.status !== 'completed' && (
          <Link to={`/interview/${d.id}`} onClick={primeSpeech} className="inline-flex min-h-11 items-center justify-center self-start rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white no-underline hover:no-underline">
            Resume interview
          </Link>
        )}
      </Card>
    </>
  )
}

function ReviewList({ title, tone, items }) {
  return (
    <div className="flex flex-col gap-1.5">
      <h3 className={`m-0 text-sm font-bold ${tone}`}>{title}</h3>
      <ul className="m-0 flex list-disc flex-col gap-1.5 pl-[18px] text-sm leading-[1.55] text-ink-body">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}

import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import { Card, Chip, ConfirmDialog, ErrorBox, Loading, PageHeader, Segmented, formatDate, useLoad } from '../components/ui.jsx'
import { deleteInterview, getHistoryItem, listHistory } from '../data/api.js'
import { primeSpeech } from '../lib/voice.js'

const FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'completed', label: 'Completed' },
  { value: 'in_progress', label: 'In progress' },
]

const COLS = 'grid grid-cols-[2fr_1.1fr_1.1fr_1.3fr_2.1fr] gap-3'

export default function History() {
  const [filter, setFilter] = useState('all')
  const [selectedId, setSelectedId] = useState(null)
  const [toDelete, setToDelete] = useState(null)
  const [busy, setBusy] = useState(false)
  const [delError, setDelError] = useState(null)
  const list = useLoad(() => listHistory(filter), [filter])

  // Select the first completed interview when the list loads.
  useEffect(() => {
    if (!list.data) return
    if (!list.data.some((r) => r.id === selectedId)) {
      setSelectedId(list.data.find((r) => r.status === 'completed')?.id ?? list.data[0]?.id ?? null)
    }
  }, [list.data, selectedId])

  const detail = useLoad(() => (selectedId ? getHistoryItem(selectedId) : Promise.resolve(null)), [selectedId])

  async function confirmDelete() {
    setBusy(true)
    setDelError(null)
    try {
      await deleteInterview(toDelete.id)
      setToDelete(null)
      list.reload()
    } catch (e) {
      setDelError(e)
    } finally {
      setBusy(false)
    }
  }

  const rows = list.data ?? []
  const d = detail.data

  return (
    <>
      <PageHeader
        title="Interview history"
        subtitle="Full interview details are kept for 90 days. We keep your last 3 tries for each topic. Your progress summary is kept for 1 year."
      >
        <Segmented label="Filter by status" value={filter} options={FILTERS} onChange={setFilter} />
      </PageHeader>

      <ErrorBox error={list.error} onRetry={list.reload} />

      <div className="grid items-start gap-5 min-[1100px]:grid-cols-5">
        <Card aria-label="Your interviews" className="py-2 min-[1100px]:col-span-3">
          <div className="overflow-x-auto">
            <div className="min-w-[620px]">
              <div className={`${COLS} py-3.5 text-xs font-bold text-ink-3`}>
                <span>Topic</span>
                <span>Started</span>
                <span>Status</span>
                <span>Available until</span>
                <span className="text-right">Actions</span>
              </div>
              {list.loading && <Loading />}
              {!list.loading && rows.length === 0 && <p className="py-4 text-sm text-ink-2">No interviews here yet.</p>}
              {rows.map((r) => (
                <div
                  key={r.id}
                  className={`${COLS} -mx-2.5 items-center rounded-xl border-t border-line-soft px-2.5 py-3.5 ${r.id === selectedId ? 'bg-orange-tint' : ''}`}
                >
                  <button type="button" onClick={() => setSelectedId(r.id)} className="flex min-w-0 flex-col gap-0.5 border-0 bg-transparent p-0 text-left text-ink">
                    <span className="text-[15px] font-bold">{r.topic}</span>
                    <span className="text-xs text-ink-3">
                      {r.answered} of {r.total} answered
                    </span>
                  </button>
                  <span className="text-sm text-ink-2">{formatDate(r.started)}</span>
                  <span>
                    <Chip tone={r.status === 'completed' ? 'blue' : 'orange'}>{r.status === 'completed' ? 'Completed' : 'In progress'}</Chip>
                  </span>
                  <span className="text-sm text-ink-2">{formatDate(r.availableUntil)}</span>
                  <div className="flex items-center justify-end gap-1.5">
                    <Link to={`/history/${r.id}`} className="text-sm font-bold">
                      View feedback
                    </Link>
                    {r.status !== 'completed' && (
                      <Link to={`/interview/${r.id}`} onClick={primeSpeech} className="text-sm font-bold text-orange-text">
                        Resume
                      </Link>
                    )}
                    <button
                      type="button"
                      aria-label={`Delete ${r.topic} interview`}
                      onClick={() => setToDelete(r)}
                      className="flex size-11 items-center justify-center rounded-[10px] border-0 bg-transparent text-danger"
                    >
                      <Icon name="trash" size={18} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        <Card aria-label="Selected interview" className="flex flex-col gap-4 min-[1100px]:col-span-2">
          {detail.loading && <Loading />}
          {!detail.loading && !d && <p className="m-0 text-sm text-ink-2">Pick an interview to see its feedback.</p>}
          {d && (
            <>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <span className="text-xs font-bold text-ink-3">
                    {d.status === 'completed' ? 'Completed' : 'In progress'} · {formatDate(d.started)}
                  </span>
                  <h2 className="m-0 mt-1 text-[19px] font-bold">{d.topic}</h2>
                </div>
                <span className="rounded-md bg-line-soft px-2 py-[3px] text-[11px] font-bold text-ink-2">AI-generated feedback</span>
              </div>
              {d.lines.length === 0 && <p className="m-0 text-sm text-ink-2">No answers yet.</p>}
              {d.status !== 'completed' && d.lines.length > 0 && (
                <p className="m-0 text-xs text-ink-3">
                  You have answered {d.answered} of {d.total} questions so far. The questions you have not reached yet are not shown.
                </p>
              )}
              <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
                {d.lines.map((l, i) => (
                  <li key={l.q} className="flex flex-col gap-1 rounded-xl border border-line-soft bg-field px-3.5 py-3">
                    <span className="text-sm font-bold">
                      {i + 1}. {l.q}
                    </span>
                    <span className="text-[13px] leading-[1.5] text-ink-2">
                      {l.note} {l.followUp && <span className="font-bold text-blue-text">+ 1 follow-up</span>}
                    </span>
                  </li>
                ))}
              </ol>
              <Link
                to={`/history/${d.id}`}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-ink px-4 py-3 text-sm font-bold text-white no-underline hover:no-underline"
              >
                Open full feedback
              </Link>
              {d.status !== 'completed' && (
                <Link
                  to={`/interview/${d.id}`}
                  onClick={primeSpeech}
                  className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line-input bg-white px-4 py-3 text-sm font-bold text-ink no-underline hover:no-underline"
                >
                  Resume interview
                </Link>
              )}
            </>
          )}
        </Card>
      </div>

      {toDelete && (
        <ConfirmDialog
          title={`Delete the ${toDelete.topic} interview?`}
          body="This removes the answers and feedback from this interview. It cannot be undone."
          confirmLabel="Delete interview"
          busy={busy}
          error={delError}
          onConfirm={confirmDelete}
          onCancel={() => setToDelete(null)}
        />
      )}
    </>
  )
}


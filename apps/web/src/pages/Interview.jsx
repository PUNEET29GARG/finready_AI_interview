import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Riya from '../components/Riya.jsx'
import { Card, ErrorBox, Loading, Segmented, btnOutline, useLoad } from '../components/ui.jsx'
import { getInterview, submitAnswer } from '../data/api.js'

const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()))
// Voice answers are built in a later step. Until then everyone types.
const VOICE_READY = false
const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function Interview() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { data: loaded, error: loadError, loading, reload } = useLoad(() => getInterview(id), [id])
  const [iv, setIv] = useState(null)

  // The interview we show (updated after each submitted answer).
  useEffect(() => {
    if (loaded) setIv(loaded)
  }, [loaded])

  const [mode, setMode] = useState('type')
  const [notice, setNotice] = useState(null)
  const [answer, setAnswer] = useState('')
  const [rec, setRec] = useState({ state: 'idle', seconds: 0 }) // idle | recording | stopped
  const [saving, setSaving] = useState(false)
  const [saveState, setSaveState] = useState('saved') // saved | failed
  const [error, setError] = useState(null)
  const key = useRef(newKey()) // same key on a retry, so an answer is never counted twice

  // Start from the saved draft for this question.
  useEffect(() => {
    if (!loaded) return
    setAnswer(loaded.draft || '')
    setNotice(null)
    setRec(loaded.draft ? { state: 'stopped', seconds: 42 } : { state: 'idle', seconds: 0 })
  }, [loaded])

  // Fake recording timer (the demo does not use the real microphone).
  useEffect(() => {
    if (rec.state !== 'recording') return
    const t = setInterval(() => setRec((r) => ({ ...r, seconds: r.seconds + 1 })), 1000)
    return () => clearInterval(t)
  }, [rec.state])

  if (loading) return <Loading />
  if (loadError) return <div className="flex flex-col gap-3"><ErrorBox error={loadError} onRetry={reload} /><Link to="/interview">Back to interview practice</Link></div>
  if (!iv) return <Loading />

  const total = iv.questions.length
  const n = iv.current // index of the question being asked
  const finished = n >= total
  const feedbackIndex = Object.keys(iv.feedback).map(Number).sort((a, b) => a - b).pop()
  const fb = feedbackIndex !== undefined ? iv.feedback[feedbackIndex] : null

  function toggleRecord() {
    if (rec.state === 'recording') {
      setRec((r) => ({ ...r, state: 'stopped' }))
    } else {
      setRec({ state: 'recording', seconds: 0 })
    }
  }

  function startOver() {
    setAnswer('')
    setRec({ state: 'idle', seconds: 0 })
    setError(null)
  }

  async function submit() {
    setSaving(true)
    setError(null)
    try {
      const updated = await submitAnswer(iv.id, answer, key.current)
      key.current = newKey()
      setSaveState('saved')
      setNotice(updated.notice ?? null)
      setIv(updated)
      if (!updated.notice) {
        setAnswer('')
        setRec({ state: 'idle', seconds: 0 })
        if (updated.current >= updated.questions.length) navigate(`/history/${updated.id}`)
      }
    } catch (e) {
      setSaveState('failed')
      setError(e)
    } finally {
      setSaving(false)
    }
  }

  const stepClass = (i) => (i < n ? 'bg-orange' : i === n ? 'bg-ink' : 'bg-line-input')

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <Link to="/home" aria-label="Back to home" className="flex size-11 flex-none items-center justify-center rounded-xl border border-line-input bg-white text-ink">
            <Icon name="back" />
          </Link>
          <div>
            <h1 className="m-0 text-2xl font-extrabold tracking-[-0.01em]">{iv.title}</h1>
            <p className="mb-0 mt-1 text-sm text-ink-2">
              Question {Math.min(n + 1, total)} of {total} · you can leave any time, progress is saved
            </p>
          </div>
        </div>
        <div
          role="status"
          className={`flex items-center gap-2 rounded-full border border-line-input bg-white px-3.5 py-2 text-[13px] font-semibold ${saveState === 'saved' ? 'text-success' : 'text-danger'}`}
        >
          <Icon name="checkCircle" size={18} />
          {saving ? 'Saving…' : saveState === 'saved' ? 'All progress saved' : 'Not saved yet'}
        </div>
      </header>

      <div className="grid grid-cols-5 gap-2" aria-label={`Progress: question ${Math.min(n + 1, total)} of ${total}`}>
        {iv.questions.map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className={`h-1.5 rounded-full ${stepClass(i)}`} />
            <span className={`text-xs ${i === n ? 'font-bold text-ink' : 'text-ink-3'}`}>
              {`Q${i + 1}`}
              {i < n && ` · done${iv.feedback[i]?.followUp ? ' + follow-up' : ''}`}
              {i === n && ' · now'}
            </span>
          </div>
        ))}
      </div>

      <div className="grid items-start gap-5 min-[900px]:grid-cols-3">
        <div className="flex min-w-0 flex-col gap-5 min-[900px]:col-span-2">
          <section className="flex flex-wrap items-center gap-8 rounded-[20px] bg-ink p-8 text-white">
            <div className="flex flex-none flex-col items-center gap-3 max-[560px]:mx-auto">
              <Riya size={220} ring={5} />
              <div role="status" className="flex items-center gap-2.5 rounded-full bg-dark-raised px-3.5 py-2">
                <span aria-hidden="true" className="flex h-[18px] items-center gap-[3px]">
                  {[6, 14, 18, 10, 16, 7].map((h, i) => (
                    <span key={i} className="w-[3px] rounded-full bg-orange" style={{ height: h }} />
                  ))}
                </span>
                <span className="text-[13px] font-bold">Riya is asking</span>
              </div>
              <span className="text-xs font-semibold text-nav-muted">Riya · your AI interviewer</span>
            </div>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <span className="text-[13px] font-bold text-orange-light">Question {Math.min(n + 1, total)}</span>
              <p className="m-0 text-2xl font-bold leading-[1.4] tracking-[-0.01em]">{iv.questions[Math.min(n, total - 1)]}</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="button" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#3A3A3A] bg-dark-raised px-4 py-2.5 text-sm font-semibold text-white">
                  <Icon name="volume" />
                  Play question again
                </button>
                <span className="text-[13px] text-nav-muted">The question is also read aloud.</span>
              </div>
            </div>
          </section>

          <Card className="flex flex-col gap-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-[19px] font-bold">Your answer</h2>
              <Segmented
                label="Answer mode"
                value={mode}
                onChange={setMode}
                bg="bg-line-soft"
                options={[
                  { value: 'speak', label: 'Speak', icon: <Icon name="mic" size={18} /> },
                  { value: 'type', label: 'Type', icon: <Icon name="keyboard" size={18} /> },
                ]}
              />
            </div>

            {mode === 'speak' && !VOICE_READY && (
              <div className="rounded-[14px] bg-orange-tint px-4 py-3.5 text-sm text-orange-deep">Voice answers are coming in the next update. Please type your answer for now.</div>
            )}

            {mode === 'speak' && VOICE_READY && (
              <div className="flex flex-wrap items-center gap-3.5 rounded-[14px] bg-orange-tint px-4 py-3.5">
                <button
                  type="button"
                  aria-label={rec.state === 'recording' ? 'Stop recording' : rec.state === 'stopped' ? 'Record again' : 'Start recording'}
                  onClick={toggleRecord}
                  className={`flex size-[52px] items-center justify-center rounded-full border-0 text-ink ${rec.state === 'recording' ? 'bg-white ring-4 ring-orange' : 'bg-orange'}`}
                >
                  <Icon name="mic" size={24} />
                </button>
                <div className="min-w-[200px] flex-1">
                  <div className="text-sm font-bold text-orange-deep">
                    {rec.state === 'recording' && `Recording · ${clock(rec.seconds)}`}
                    {rec.state === 'stopped' && `Recording stopped · ${clock(rec.seconds)}`}
                    {rec.state === 'idle' && 'Press the microphone and start speaking'}
                  </div>
                  <div className="mt-0.5 text-[13px] text-ink-2">
                    {rec.state === 'idle' ? 'Your words appear as text below.' : 'Check the text below and fix anything the microphone misheard.'}
                  </div>
                </div>
              </div>
            )}

            <div className="flex flex-col gap-2">
              <label htmlFor="answer" className="text-[13px] font-semibold text-ink-2">
                {mode === 'speak' && VOICE_READY ? 'Transcript (you can edit it)' : 'Type your answer'}
              </label>
              <textarea
                id="answer"
                rows={6}
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                className="box-border w-full resize-y rounded-[14px] border-[1.5px] border-line-input bg-field px-4 py-3.5 text-[15px] leading-[1.6] text-ink"
              />
            </div>

            {notice && <div role="status" className="rounded-[14px] bg-blue-tint px-4 py-3 text-sm text-blue-deep">{notice}</div>}
            <ErrorBox error={error} onRetry={error?.code === 'CONFLICT' ? () => window.location.reload() : submit} />

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-ink-3">Your answers are saved with your feedback for 90 days.</span>
              <div className="flex gap-2.5">
                <button type="button" onClick={startOver} className={btnOutline} disabled={saving}>
                  <Icon name="redo" />
                  Start over
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={saving || finished || !answer.trim()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border-0 bg-orange px-5 py-3 text-sm font-extrabold text-ink disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Checking your answer…' : 'Submit answer'}
                  {!saving && <Icon name="arrow" />}
                </button>
              </div>
            </div>
          </Card>
        </div>

        <Card aria-label="Feedback on the previous question" className="flex flex-col gap-[18px]">
          {fb ? (
            <>
              <div className="flex flex-col gap-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[13px] font-bold text-ink-3">Feedback · question {feedbackIndex + 1}</span>
                  <span className="rounded-md bg-line-soft px-2 py-[3px] text-[11px] font-bold text-ink-2">AI-generated</span>
                </div>
                <h2 className="m-0 text-[17px] font-bold leading-[1.4]">{fb.title}</h2>
              </div>
              <FeedbackList title="What went well" tone="text-success" items={fb.wentWell} />
              <FeedbackList title="To make it stronger" tone="text-orange-text" items={fb.stronger} />
              {fb.modelExplanation && (
                <div className="flex flex-col gap-1.5 rounded-[14px] bg-field px-4 py-3.5">
                  <span className="text-xs font-bold text-ink-3">What a strong answer covers</span>
                  <p className="m-0 text-sm leading-[1.5] text-ink-body">{fb.modelExplanation}</p>
                </div>
              )}
              {fb.followUp && (
                <div className="flex flex-col gap-1.5 rounded-[14px] bg-blue-tint px-4 py-3.5">
                  <span className="text-xs font-bold text-blue-text">An interviewer might ask next</span>
                  <p className="m-0 text-sm leading-[1.5] text-blue-deep">{fb.followUp}</p>
                </div>
              )}
              <Link to="/history" className="text-sm font-bold">
                See all feedback so far
              </Link>
            </>
          ) : (
            <p className="m-0 text-sm leading-[1.55] text-ink-2">After you submit your first answer, Riya's feedback shows up here.</p>
          )}
        </Card>
      </div>
    </>
  )
}

function FeedbackList({ title, tone, items }) {
  return (
    <div className="flex flex-col gap-2">
      <h3 className={`m-0 text-sm font-bold ${tone}`}>{title}</h3>
      <ul className="m-0 flex list-disc flex-col gap-1.5 pl-[18px] text-sm leading-[1.55] text-ink-body">
        {items.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}

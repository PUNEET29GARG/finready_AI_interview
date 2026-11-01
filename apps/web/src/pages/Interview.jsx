import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import Riya from '../components/Riya.jsx'
import { Card, ErrorBox, Loading, Segmented, btnOutline, useLoad } from '../components/ui.jsx'
import { getAccount, getInterview, skipQuestion as skipQuestionApi, submitAnswer, submitFollowUp, trackEvent } from '../data/api.js'
import VoiceHelp from '../components/VoiceHelp.jsx'
import { canListen, canSpeak, ensureMicrophone, isMobile, listen, micErrorMessage, primeSpeech, speak, stopSpeaking } from '../lib/voice.js'

const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()))
const VOICE_READY = canListen // speech-to-text needs Chrome or Edge
const MAX_CHARS = 3000 // same limit as the server
// Tells the server what kind of microphone problem happened (never what was said).
const voiceKind = (code) => (/not-allowed|denied|permission/i.test(code) ? 'mic_blocked' : /no-speech/i.test(code) ? 'no_speech' : 'unsupported')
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

  const prefs = useLoad(getAccount)
  const [mode, setMode] = useState(VOICE_READY ? 'speak' : 'type')
  const recRef = useRef(null)
  const baseRef = useRef('')
  const [micError, setMicError] = useState(null)
  const [speakBlocked, setSpeakBlocked] = useState(false) // the phone did not let the question play by itself
  const [notice, setNotice] = useState(null)
  // After an answer is saved we keep that question on screen until the learner presses Next.
  const [pending, setPending] = useState(null) // { index, answer }
  const [followSkipped, setFollowSkipped] = useState(false) // the learner chose to skip the follow-up
  const [answer, setAnswer] = useState('')
  const [rec, setRec] = useState({ state: 'idle', seconds: 0 }) // idle | recording | stopped
  const [saving, setSaving] = useState(false)
  const busyRef = useRef(false) // blocks a second tap before the screen has updated
  const [waited, setWaited] = useState(0) // seconds the learner has been waiting for the review
  const [saveState, setSaveState] = useState('saved') // saved | failed
  const [error, setError] = useState(null)

  // Count the seconds while an answer is being reviewed, so the learner can see it is working.
  useEffect(() => {
    if (!saving) { setWaited(0); return undefined }
    const t = setInterval(() => setWaited((w) => w + 1), 1000)
    return () => clearInterval(t)
  }, [saving])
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

  // Stop recording by itself at the character limit.
  useEffect(() => {
    if (rec.state === 'recording' && answer.length >= MAX_CHARS) {
      recRef.current?.stop()
      setMicError(`You reached the ${MAX_CHARS.toLocaleString()} character limit, so recording stopped. Shorten the answer if needed, then submit.`)
    }
  }, [answer, rec.state])

  // Use the learner's saved answer-mode preference once it loads.
  useEffect(() => {
    const m = prefs.data?.preferences?.answerMode
    if (m) setMode(m === 'speak' && VOICE_READY ? 'speak' : 'type')
  }, [prefs.data])

  // Read each new question aloud if the learner wants that.
  // It starts after a short pause, and never while the learner is reading feedback.
  // The follow-up comes right after feedback on a main answer, until it is answered or skipped.
  const pendingFb = pending && iv ? iv.feedback[pending.index] : null
  const inFollowUp = !!(pendingFb?.followUp && !pendingFb.followUpResult && !followSkipped)
  const questionText = inFollowUp ? pendingFb.followUp : !pending && iv && iv.current < iv.questions.length ? iv.questions[iv.current] : null
  const readAloud = prefs.data?.preferences?.readAloud
  // It waits until this browser tab is visible, and stops if the learner leaves the tab.
  useEffect(() => {
    if (!(questionText && readAloud && canSpeak)) return undefined
    let cancel = () => {}
    let spoken = false
    setSpeakBlocked(false)
    const start = () => {
      cancel = speak(questionText, {
        delay: 1200,
        onStart: () => {
          spoken = true
          setSpeakBlocked(false)
        },
        onBlocked: () => setSpeakBlocked(true),
      })
    }
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') cancel()
      else if (!spoken) start()
    }
    document.addEventListener('visibilitychange', onVisibility)
    if (document.visibilityState === 'visible') start()
    return () => {
      document.removeEventListener('visibilitychange', onVisibility)
      cancel()
    }
  }, [questionText, readAloud])

  // Stop listening and speaking when leaving the page.
  useEffect(
    () => () => {
      recRef.current?.hardStop()
      stopSpeaking()
    },
    [],
  )

  if (loading) return <Loading />
  if (loadError) return <div className="flex flex-col gap-3"><ErrorBox error={loadError} onRetry={reload} /><Link to="/interview">Back to interview practice</Link></div>
  if (!iv) return <Loading />

  const total = iv.questions.length
  const n = iv.current // index of the question being asked
  const finished = n >= total
  const shown = pending ? pending.index : Math.min(n, total - 1) // the question on screen
  const shownText = inFollowUp ? pendingFb.followUp : iv.questions[shown]
  const feedbackIndex = Object.keys(iv.feedback).map(Number).sort((a, b) => a - b).pop()
  const fb = feedbackIndex !== undefined ? iv.feedback[feedbackIndex] : null

  async function toggleRecord() {
    setMicError(null)
    if (rec.state === 'recording') {
      recRef.current?.stop()
      return
    }
    stopSpeaking()
    // Ask for the microphone first, so a phone shows its normal allow question (and not just a desktop-style message).
    const problem = await ensureMicrophone()
    if (problem) {
      trackEvent('voice_issue', { kind: voiceKind(String(problem)) })
      setMicError(micErrorMessage(problem))
      return
    }
    baseRef.current = answer ? answer.trimEnd() + ' ' : ''
    setRec({ state: 'recording', seconds: 0 })
    try {
      recRef.current = listen({
        onResult: (finalText, interim) => setAnswer(baseRef.current + finalText + interim),
        onEnd: () => {
          recRef.current = null
          setRec((r) => ({ ...r, state: 'stopped' }))
        },
        onError: (code) => {
          trackEvent('voice_issue', { kind: voiceKind(String(code)) })
          setMicError(micErrorMessage(code))
        },
      })
    } catch {
      setMicError(micErrorMessage(''))
      setRec({ state: 'idle', seconds: 0 })
    }
  }

  function startOver() {
    recRef.current?.hardStop()
    setMicError(null)
    setAnswer('')
    setRec({ state: 'idle', seconds: 0 })
    setError(null)
  }

  function skipFollowUp() {
    recRef.current?.hardStop()
    stopSpeaking()
    setMicError(null)
    setNotice(null)
    setError(null)
    setAnswer('')
    setRec({ state: 'idle', seconds: 0 })
    setFollowSkipped(true)
  }

  // The learner does not know the answer, or does not want to answer. Nothing is sent to the AI.
  async function skipThis() {
    if (busyRef.current) return
    if (!window.confirm('Skip this question? It will show as skipped, and you will see the strong answer so you can learn it.')) return
    busyRef.current = true
    recRef.current?.hardStop()
    stopSpeaking()
    setSaving(true)
    setError(null)
    try {
      const updated = await skipQuestionApi(iv.id, key.current)
      key.current = newKey()
      setSaveState('saved')
      setNotice(null)
      setIv(updated)
      setPending({ index: iv.current, answer: '' })
      setAnswer('')
      setRec({ state: 'idle', seconds: 0 })
    } catch (e) {
      setSaveState('failed')
      setError(e)
    } finally {
      busyRef.current = false
      setSaving(false)
    }
  }

  function nextQuestion() {
    primeSpeech()
    setPending(null)
    setFollowSkipped(false)
    setNotice(null)
    if (iv.current >= iv.questions.length) navigate(`/history/${iv.id}`)
  }

  async function submit() {
    if (busyRef.current) return // already sending: a second tap must not start a second review
    busyRef.current = true
    recRef.current?.hardStop()
    stopSpeaking()
    setSaving(true)
    setError(null)
    try {
      const updated = inFollowUp
        ? await submitFollowUp(iv.id, pending.index, answer, key.current)
        : await submitAnswer(iv.id, answer, key.current)
      key.current = newKey()
      setSaveState('saved')
      setNotice(updated.notice ?? null)
      setIv(updated)
      if (!updated.notice) {
        if (!inFollowUp) setPending({ index: iv.current, answer })
        setAnswer('')
        setRec({ state: 'idle', seconds: 0 })
      }
    } catch (e) {
      setSaveState('failed')
      setError(e)
    } finally {
      busyRef.current = false
      setSaving(false)
    }
  }

  const stepClass = (i) => (i < shown || (pending && i === shown) ? 'bg-orange' : i === shown ? 'bg-ink' : 'bg-line-input')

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
              Question {shown + 1} of {total}{inFollowUp ? ' · follow-up' : ''} · you can leave any time, progress is saved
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

      <div className="grid grid-cols-5 gap-2" aria-label={`Progress: question ${shown + 1} of ${total}`}>
        {iv.questions.map((_, i) => (
          <div key={i} className="flex flex-col gap-1.5">
            <div className={`h-1.5 rounded-full ${stepClass(i)}`} />
            <span className={`text-xs ${i === n ? 'font-bold text-ink' : 'text-ink-3'}`}>
              {`Q${i + 1}`}
              {i < n && ` · done${iv.feedback[i]?.followUpResult ? ' + follow-up' : ''}`}
              {i === shown && !pending && ' · now'}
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
                <span className="text-[13px] font-bold">{pending && !inFollowUp ? (pendingFb?.skipped ? 'Question skipped' : 'Riya reviewed your answer') : 'Riya is asking'}</span>
              </div>
              <span className="text-xs font-semibold text-nav-muted">Riya · your AI interviewer</span>
            </div>
            <div className="flex min-w-0 flex-[1_1_320px] flex-col gap-4">
              <span className="flex flex-wrap items-center gap-2 text-[13px] font-bold text-orange-light">
                {inFollowUp ? (
                  <>
                    <span className="rounded-md bg-orange px-2 py-[3px] text-[11px] font-extrabold uppercase tracking-wide text-ink">Follow-up</span>
                    Follow-up to question {shown + 1}
                  </>
                ) : (
                  `Question ${shown + 1}`
                )}
              </span>
              <p className="m-0 text-2xl font-bold leading-[1.4] tracking-[-0.01em]">{shownText}</p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button type="button" onClick={() => speak(shownText, { onStart: () => setSpeakBlocked(false), onError: () => setMicError('Sound could not play. Check your volume and that this tab is not muted, then try again.') })} disabled={!canSpeak} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#3A3A3A] bg-dark-raised px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60">
                  <Icon name="volume" />
                  Play question again
                </button>
                <span className={`text-[13px] ${speakBlocked ? 'font-bold text-orange' : 'text-nav-muted'}`}>
                  {!canSpeak ? 'Your browser cannot read aloud.' : speakBlocked ? (isMobile ? 'Your phone needs a tap before it can read aloud. Press Play question.' : 'Press Play question to hear it.') : 'Press to hear the question.'}
                </span>
              </div>
            </div>
          </section>

          {pending && !inFollowUp ? (
            <Card className="flex flex-col gap-[18px]">
              <h2 className="m-0 text-[19px] font-bold">Your answer</h2>
              <p className="m-0 whitespace-pre-wrap rounded-[14px] bg-field px-4 py-3.5 text-[15px] leading-[1.6] text-ink-body">{pendingFb?.skipped ? 'You skipped this question.' : pending.answer}</p>
              {pendingFb?.followUpResult && (
                <>
                  <h2 className="m-0 text-[19px] font-bold">Your follow-up answer</h2>
                  <p className="m-0 whitespace-pre-wrap rounded-[14px] bg-field px-4 py-3.5 text-[15px] leading-[1.6] text-ink-body">{pendingFb.followUpResult.answer}</p>
                </>
              )}
              <p className="m-0 text-sm text-ink-2">Read Riya's feedback on the right. Press Next when you are ready.</p>
              <div>
                <button type="button" onClick={nextQuestion} className="inline-flex min-h-11 items-center gap-2 rounded-xl border-0 bg-orange px-5 py-3 text-sm font-extrabold text-ink">
                  {finished ? 'See full review' : 'Next question'}
                  <Icon name="arrow" />
                </button>
              </div>
            </Card>
          ) : (
          <Card className="flex flex-col gap-[18px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="m-0 text-[19px] font-bold">{inFollowUp ? 'Your answer to the follow-up' : 'Your answer'}</h2>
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

            {mode === 'speak' && <VoiceHelp />}

            {mode === 'speak' && !VOICE_READY && (
              <div className="rounded-[14px] bg-orange-tint px-4 py-3.5 text-sm text-orange-deep">Your browser cannot take voice answers. Use Chrome or Edge, or switch to Type.</div>
            )}

            {mode === 'speak' && VOICE_READY && micError && (
              <div role="alert" className="rounded-[14px] bg-red-tint px-4 py-3 text-sm text-danger">{micError}</div>
            )}

            {mode === 'speak' && VOICE_READY && (
              <div className="flex flex-wrap items-center gap-3.5 rounded-[14px] bg-orange-tint px-4 py-3.5">
                <button
                  type="button"
                  aria-label={rec.state === 'recording' ? 'Stop recording' : rec.state === 'stopped' ? 'Record again' : 'Start recording'}
                  onClick={toggleRecord}
                  disabled={saving}
                  className={`flex size-[52px] items-center justify-center rounded-full border-0 text-ink disabled:opacity-50 ${rec.state === 'recording' ? 'bg-white ring-4 ring-orange' : 'bg-orange'}`}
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
                    {rec.state === 'idle' ? 'Your words appear as text below.' : 'Check the text and fix anything misheard. Ignore punctuation the browser adds: your answer is judged on what you say.'}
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
                readOnly={saving}
                className="box-border w-full resize-y rounded-[14px] border-[1.5px] border-line-input bg-field px-4 py-3.5 text-[15px] leading-[1.6] text-ink"
              />
              <div className={`text-right text-xs ${answer.length > MAX_CHARS ? 'font-bold text-danger' : 'text-ink-3'}`}>
                {answer.length.toLocaleString()} / {MAX_CHARS.toLocaleString()} characters
                {answer.length > MAX_CHARS && ' · too long, please shorten it'}
              </div>
            </div>

            {notice && <div role="alert" className="rounded-[14px] bg-orange-tint px-4 py-3 text-sm font-semibold leading-[1.5] text-orange-deep">{notice}</div>}
            {saving && (
              <div role="status" className="flex flex-col gap-1 rounded-[14px] bg-blue-tint px-4 py-3 text-sm text-blue-text">
                <span className="font-bold">
                  {waited < 6 ? 'Riya is reading your answer…' : waited < 15 ? 'Riya is writing your feedback…' : 'Still working on it. Thank you for waiting.'}
                </span>
                <span>
                  {waited < 15
                    ? 'This usually takes a few seconds. Please do not press anything: your answer is already safe.'
                    : 'It is taking longer than usual. Please keep this page open and do not press Submit again. If it fails, your answer stays here and you can use Try again.'}
                </span>
              </div>
            )}
            {!saving && <ErrorBox error={error} onRetry={error?.code === 'CONFLICT' ? () => window.location.reload() : submit} />}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="text-[13px] text-ink-3">Your browser turns your speech into text. FinReady never saves recordings. Please do not include personal details in your answers.</span>
              <div className="flex gap-2.5">
                {inFollowUp ? (
                  <button type="button" onClick={skipFollowUp} className={btnOutline} disabled={saving}>
                    Skip follow-up
                  </button>
                ) : (
                  !finished && (
                    <button type="button" onClick={skipThis} className={btnOutline} disabled={saving}>
                      Skip question
                    </button>
                  )
                )}
                <button type="button" onClick={startOver} className={btnOutline} disabled={saving}>
                  <Icon name="redo" />
                  Start over
                </button>
                <button
                  type="button"
                  onClick={submit}
                  disabled={saving || (finished && !inFollowUp) || !answer.trim() || answer.length > MAX_CHARS}
                  className="inline-flex min-h-11 items-center gap-2 rounded-xl border-0 bg-orange px-5 py-3 text-sm font-extrabold text-ink disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving ? 'Checking your answer…' : inFollowUp ? 'Submit follow-up answer' : 'Submit answer'}
                  {!saving && <Icon name="arrow" />}
                </button>
              </div>
            </div>
          </Card>
          )}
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
              {fb.answer && (
                <details open className="rounded-[14px] border border-line-soft bg-white px-3.5 py-3">
                  <summary className="cursor-pointer text-[13px] font-bold text-ink-2">Your answer to question {feedbackIndex + 1}</summary>
                  <p className="m-0 mt-2 whitespace-pre-wrap text-sm leading-[1.55] text-ink-body">{fb.answer}</p>
                </details>
              )}
              {fb.correctness && <p className="m-0 rounded-[14px] bg-field px-3.5 py-3 text-sm font-bold leading-[1.5] text-ink">{fb.correctness}</p>}
              {fb.wentWell?.length > 0 && <FeedbackList title="What went well" tone="text-success" items={fb.wentWell} />}
              {fb.stronger?.length > 0 && <FeedbackList title="To make it stronger" tone="text-orange-text" items={fb.stronger} />}
              {(fb.expertAnswer || fb.modelExplanation) && (
                <div className="flex flex-col gap-1.5 rounded-[14px] bg-field px-4 py-3.5">
                  <span className="text-xs font-bold text-ink-3">What a strong answer covers</span>
                  <p className="m-0 text-sm leading-[1.5] text-ink-body">{fb.expertAnswer || fb.modelExplanation}</p>
                </div>
              )}
              {fb.followUpResult && <FollowUpResult r={fb.followUpResult} />}
              {fb.followUp && !fb.followUpResult && !(pending && pending.index === feedbackIndex && inFollowUp) && (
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

// Feedback on the learner's answer to the follow-up question.
function FollowUpResult({ r }) {
  return (
    <div className="flex flex-col gap-3 rounded-[14px] border border-line-soft px-4 py-3.5">
      <div className="flex flex-col gap-1.5">
        <span className="w-fit rounded-md bg-orange px-2 py-[3px] text-[11px] font-extrabold uppercase tracking-wide text-ink">Follow-up</span>
        <p className="m-0 text-sm font-bold leading-[1.5]">{r.question}</p>
      </div>
      {r.correctness && <p className="m-0 rounded-[14px] bg-field px-3.5 py-3 text-sm font-bold leading-[1.5] text-ink">{r.correctness}</p>}
      {r.wentWell?.length > 0 && <FeedbackList title="What went well" tone="text-success" items={r.wentWell} />}
      {r.stronger?.length > 0 && <FeedbackList title="To make it stronger" tone="text-orange-text" items={r.stronger} />}
      {r.modelExplanation && (
        <div className="flex flex-col gap-1.5 rounded-[14px] bg-field px-4 py-3.5">
          <span className="text-xs font-bold text-ink-3">What a strong answer covers</span>
          <p className="m-0 text-sm leading-[1.5] text-ink-body">{r.modelExplanation}</p>
        </div>
      )}
    </div>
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

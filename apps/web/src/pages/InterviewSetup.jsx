import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import Icon from '../components/Icon.jsx'
import VoiceHelp from '../components/VoiceHelp.jsx'
import { Card, ErrorBox, Loading, PageHeader, btnPrimary, useLoad } from '../components/ui.jsx'
import { listTopics, startInterview } from '../data/api.js'
import { canListen, canSpeak, primeSpeech, speak, testMicrophone, voiceCount } from '../lib/voice.js'

const POINTS = ['5 main questions', 'Up to 1 follow-up per question', 'Feedback after every answer', 'Answer by speaking or typing']

export default function InterviewSetup() {
  const navigate = useNavigate()
  const { data, error, loading, reload } = useLoad(listTopics)
  const [params] = useSearchParams()
  // A topic chosen on Home arrives as ?topic=fs; otherwise start on Mutual funds.
  const [picked, setPicked] = useState(params.get('topic') || 'mf')
  const [starting, setStarting] = useState(false)
  const [startError, setStartError] = useState(null)
  const [micMsg, setMicMsg] = useState(null)
  const [micOk, setMicOk] = useState(null)
  const [spkMsg, setSpkMsg] = useState(null)

  function checkSpeaker() {
    setSpkMsg('Playing… if you hear nothing, check your volume.')
    speak('This is Riya. Can you hear me clearly?', {
      onStart: () => setSpkMsg('Playing. If you heard Riya, sound works.'),
      onError: (why) =>
        setSpkMsg(
          why === 'unsupported' || voiceCount() === 0
            ? 'This browser or device has no speech voice installed, so questions cannot be read aloud. You can still read and type.'
            : 'Sound could not play. Check your volume and that this tab is not muted.',
        ),
    })
  }

  async function checkMic() {
    setMicMsg('Checking…')
    try {
      await testMicrophone()
      setMicOk(true)
      setMicMsg(canListen ? 'Microphone works. You can answer by speaking.' : 'Microphone works, but this browser cannot turn speech into text. Use Google Chrome, or type.')
    } catch {
      setMicOk(false)
      setMicMsg('We could not use the microphone. Allow it in the address bar, or type your answers.')
    }
  }

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const selected = data.topics.find((t) => t.id === picked) ?? data.topics[0]
  const u = data.unfinished
  const limitReached = data.quota.left <= 0

  async function start() {
    primeSpeech() // a tap now lets a phone read the first question aloud
    setStarting(true)
    setStartError(null)
    try {
      const { id } = await startInterview(picked)
      navigate(`/interview/${id}`)
    } catch (e) {
      setStartError(e)
      setStarting(false)
    }
  }

  return (
    <>
      <PageHeader title="Interview practice" subtitle="Pick a topic. Riya asks the questions and gives you feedback after every answer." />

      {u && (
        <div className="flex flex-wrap items-center justify-between gap-3.5 rounded-2xl bg-ink px-5 py-4 text-white">
          <div className="flex items-center gap-3">
            <span className="rounded-full bg-orange px-2.5 py-1 text-xs font-bold text-ink">Unfinished</span>
            <span className="text-[15px] font-semibold">
              {u.topic} · question {u.step} of {u.total}
            </span>
          </div>
          <Link to={`/interview/${u.id}`} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-orange px-4 py-2.5 text-sm font-bold text-ink no-underline hover:no-underline">
            Continue
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      )}

      <div className="grid items-start gap-5 min-[900px]:grid-cols-3">
        <section aria-label="Choose a topic" className="min-w-0 min-[900px]:col-span-2">
          <h2 className="m-0 mb-3 text-[19px] font-bold">Choose a topic</h2>
          <div role="radiogroup" aria-label="Topic" className="grid gap-3.5 sm:grid-cols-2">
            {data.topics.map((t) => {
              const on = t.id === picked
              return (
                <button
                  key={t.id}
                  type="button"
                  role="radio"
                  aria-checked={on}
                  onClick={() => setPicked(t.id)}
                  className={`flex items-start gap-3.5 rounded-[18px] border-2 p-[18px] text-left ${on ? 'border-orange bg-orange-tint' : 'border-line bg-white'}`}
                >
                  <span
                    className="flex size-[46px] flex-none items-center justify-center rounded-xl text-sm font-extrabold"
                    style={{ background: t.bg, color: t.fg }}
                  >
                    {t.initials}
                  </span>
                  <span className="flex min-w-0 flex-col gap-1">
                    <span className="text-base font-bold text-ink">{t.name}</span>
                    <span className="text-[13px] leading-[1.45] text-ink-2">{t.desc}</span>
                    <span className="mt-0.5 text-xs font-bold text-ink-3">{t.meta}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <Card aria-label="Your interview" className="flex flex-col gap-[18px]">
          <div>
            <span className="text-xs font-bold text-ink-3">Your interview</span>
            <h2 className="m-0 mt-1 text-[22px] font-extrabold tracking-[-0.01em]">{selected.name}</h2>
          </div>
          <ul className="m-0 flex list-none flex-col gap-2.5 p-0 text-sm text-[#2A2723]">
            {POINTS.map((p) => (
              <li key={p} className="flex items-center gap-2.5">
                <Icon name="check" className="text-orange-text" />
                {p}
              </li>
            ))}
          </ul>

          <div className="flex flex-col gap-2.5 rounded-[14px] bg-canvas px-4 py-3.5">
            <span className="text-[13px] font-bold">Quick voice check</span>
            <div className="flex flex-wrap gap-2">
              <button type="button" onClick={checkMic} className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-line-input bg-white px-3 py-2 text-[13px] font-semibold text-ink">
                <Icon name="mic" size={16} />
                Test microphone
              </button>
              <button type="button" onClick={checkSpeaker} disabled={!canSpeak} className="inline-flex min-h-9 items-center gap-1.5 rounded-[10px] border border-line-input bg-white px-3 py-2 text-[13px] font-semibold text-ink disabled:opacity-60">
                <Icon name="speaker" size={16} />
                Test speaker
              </button>
            </div>
            {spkMsg && <span role="status" className="text-xs text-ink-2">{spkMsg}</span>}
            <span role="status" className={`text-xs ${micOk === false ? 'text-danger' : micOk ? 'text-success' : 'text-ink-2'}`}>{micMsg ?? 'No microphone? You can still type every answer.'}</span>
            <VoiceHelp />
          </div>

          <ErrorBox error={startError} />
          <button type="button" onClick={start} disabled={starting || limitReached} className={btnPrimary}>
            {starting ? 'Starting…' : 'Start interview'}
            {!starting && <Icon name="arrow" />}
          </button>
          <span className="text-center text-xs text-ink-3">
            {data.quota.unlimited
              ? 'No daily limit for admins'
              : limitReached
                ? `You have used all ${data.quota.total} interviews for today`
                : `${data.quota.left} of ${data.quota.total} interviews left today`}
          </span>
        </Card>
      </div>
    </>
  )
}

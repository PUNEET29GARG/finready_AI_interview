import { Link } from 'react-router-dom'
import { primeSpeech } from '../lib/voice.js'
import Icon from '../components/Icon.jsx'
import Riya from '../components/Riya.jsx'
import { Card, Chip, ErrorBox, Loading, btnPrimary, formatDate, useLoad } from '../components/ui.jsx'
import { getHome } from '../data/api.js'

function greeting() {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export default function Home() {
  const { data, error, loading, reload } = useLoad(getHome)

  if (loading) return <Loading />
  if (error) return <ErrorBox error={error} onRetry={reload} />

  const u = data.unfinished
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="m-0 text-[30px] font-extrabold tracking-[-0.02em]">
            {greeting()}, {data.userFirstName}
          </h1>
          <p className="mb-0 mt-1.5 text-[15px] text-ink-2">Ready for today's practice?</p>
        </div>
        <Link
          to="/account"
          className="flex items-center gap-2.5 rounded-full border border-line-input bg-white py-1.5 pl-1.5 pr-4 text-ink no-underline hover:no-underline"
        >
          <span className="flex size-9 items-center justify-center rounded-full bg-blue-tint text-[13px] font-extrabold text-blue-text">{data.userInitials}</span>
          <span className="text-sm font-semibold">{data.userName}</span>
        </Link>
      </header>

      <section className="grid gap-7 rounded-3xl bg-ink p-7 text-white min-[900px]:grid-cols-2">
        {u ? (
          <div className="flex min-w-0 flex-col gap-3.5">
            <div className="flex items-center gap-4">
              <Riya size={72} />
              <div className="flex flex-col items-start gap-1.5">
                <span className="rounded-full bg-orange px-2.5 py-1 text-xs font-bold text-ink">Unfinished interview</span>
                <span className="text-[13px] text-dark-muted">Riya saved your place 2 hours ago</span>
              </div>
            </div>
            <h2 className="m-0 text-2xl font-extrabold tracking-[-0.01em]">{u.title}</h2>
            <p className="m-0 text-sm text-nav-muted">{u.note}</p>
            <div className="grid grid-cols-5 gap-1.5" aria-label={`Progress: question ${u.step} of ${u.total}`}>
              {Array.from({ length: u.total }, (_, n) => (
                <div key={n} className={`h-2 rounded-full ${n < u.step - 1 ? 'bg-orange' : n === u.step - 1 ? 'bg-[#7A4A2A]' : 'bg-[#333333]'}`} />
              ))}
            </div>
            <div>
              <Link to={`/interview/${u.id}`} onClick={primeSpeech} className={btnPrimary}>
                Continue interview
                <Icon name="arrow" />
              </Link>
            </div>
          </div>
        ) : (
          <div className="flex min-w-0 items-center gap-4">
            <Riya size={72} />
            <p className="m-0 text-lg font-bold">No unfinished interview. Start a new one whenever you are ready.</p>
          </div>
        )}

        <div className="flex min-w-0 flex-col gap-3.5 min-[900px]:border-l min-[900px]:border-dark-line min-[900px]:pl-7">
          <h2 className="m-0 text-xl font-extrabold">Start a new interview</h2>
          <p className="m-0 text-sm text-nav-muted">Pick a topic and Riya takes it from there.</p>
          <div className="flex flex-wrap items-center gap-2">
            {data.suggestedTopics.map((t, n) => (
              <Link
                key={t.id}
                to={`/interview?topic=${t.id}`}
                className={`rounded-full border px-3.5 py-2 text-[13px] font-semibold no-underline hover:no-underline ${
                  n === 2 ? 'border-orange text-orange-pale' : 'border-[#3A3A3A] text-nav-text'
                }`}
              >
                {t.name}
              </Link>
            ))}
            <Link to="/interview" className="px-1.5 text-[13px] font-semibold text-orange-pale">
              All topics
            </Link>
          </div>
          <div>
            <Link
              to="/interview"
              className="inline-flex min-h-11 items-center justify-center rounded-[14px] border-[1.5px] border-orange px-5 py-3 text-[15px] font-bold text-white no-underline hover:no-underline"
            >
              Choose a topic and start
            </Link>
          </div>
        </div>
      </section>

      <Card>
        <h2 className="m-0 mb-2 text-[19px] font-bold">Recent interviews</h2>
        {data.recent.length === 0 && <p className="text-sm text-ink-2">Your finished interviews will show up here.</p>}
        <ul className="m-0 list-none p-0">
          {data.recent.map((r) => (
            <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line-soft py-3.5 first:border-t-0">
              <div className="flex min-w-0 flex-col gap-0.5">
                <Link to={`/history/${r.id}`} className="text-[15px] font-bold text-ink">
                  {r.topic}
                </Link>
                <span className="text-[13px] text-ink-3">{formatDate(r.started)}</span>
              </div>
              <Chip tone="blue">Completed</Chip>
            </li>
          ))}
        </ul>
        <div className="mt-2">
          <Link to="/history" className="text-sm font-bold">
            View all history
          </Link>
        </div>
      </Card>
    </>
  )
}

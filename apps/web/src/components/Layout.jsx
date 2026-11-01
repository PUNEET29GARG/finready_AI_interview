import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import Icon from './Icon.jsx'
import logo from '../assets/logo-full-reversed.png'
import { getAccount, getFeatureFlags, trackAppOpen, trackEvent } from '../data/api.js'
import { useAuth } from '../auth/AuthProvider.jsx'

// Every sidebar item, with the flag that switches it on.
const NAV = [
  { to: '/home', label: 'Home', icon: 'home', flag: 'home' },
  { to: '/interview', label: 'Interview practice', icon: 'mic', flag: 'interview' },
  { to: '/doubt', label: 'Clear My Doubt', icon: 'doubt', flag: 'clearMyDoubt' },
  { to: '/history', label: 'History', icon: 'history', flag: 'history' },
  { to: '/performance', label: 'Performance', icon: 'performance', flag: 'performance' },
  { to: '/questions', label: 'Question bank', icon: 'questions', flag: 'questionBank' },
  { to: '/prep-book', label: 'My Prep Book', icon: 'book', flag: 'prepBook' },
  { to: '/account', label: 'Account', icon: 'account', flag: 'account' },
]

// Which screen is open, as a short name. Only these names are recorded.
const PAGE_NAMES = [[/^\/home/, 'home'], [/^\/interview\/[^/]+/, 'interview'], [/^\/interview/, 'interview_setup'], [/^\/history\/[^/]+/, 'history_review'], [/^\/history/, 'history'], [/^\/performance/, 'performance'], [/^\/account/, 'settings']]

export default function Layout() {
  const location = useLocation()
  useEffect(() => {
    const hit = PAGE_NAMES.find(([re]) => re.test(location.pathname))
    if (hit) trackEvent('page_view', { page: hit[1] })
  }, [location.pathname])
  const [flags, setFlags] = useState(null)
  const [admin, setAdmin] = useState(false)
  const { signOut } = useAuth()
  useEffect(() => {
    getFeatureFlags().then(setFlags)
    // The server says whether this learner is an admin. Admin-only pages are also locked on the server.
    getAccount().then((a) => setAdmin(!!a.isAdmin)).catch(() => {})
    // Once per browser session, tell the server the app was opened (the server keeps one per day).
    try {
      if (!sessionStorage.getItem('fr_open')) {
        sessionStorage.setItem('fr_open', '1')
        trackAppOpen()
      }
    } catch {
      trackAppOpen()
    }
  }, [])
  const items = flags ? [...NAV.filter((n) => flags[n.flag]), ...(admin ? [{ to: '/admin', label: 'Admin', icon: 'performance' }] : [])] : []

  return (
    <div className="flex min-h-screen flex-col min-[900px]:flex-row">
      <aside className="flex flex-none flex-col gap-4 bg-ink px-5 py-5 text-nav-text min-[900px]:w-[248px] min-[900px]:gap-7 min-[900px]:py-7">
        <div className="flex items-center justify-between gap-3 border-b border-[#2B2B2B] pb-4 min-[900px]:flex-col min-[900px]:items-center min-[900px]:gap-3 min-[900px]:pb-6">
          <img src={logo} alt="FinReady" className="w-[92px]" />
          <div className="text-right min-[900px]:text-center">
            <div className="text-[22px] font-extrabold tracking-[-0.02em] text-white">FinReady</div>
            <div className="text-xs text-nav-muted">Finance interview practice</div>
          </div>
        </div>

        <nav aria-label="Main" className="flex gap-1 overflow-x-auto min-[900px]:flex-col">
          {items.map((n) => (
            <NavLink
              key={n.to}
              to={n.to}
              className={({ isActive }) =>
                `flex min-h-11 flex-none items-center gap-3 rounded-xl px-3.5 py-3 text-[15px] no-underline hover:no-underline ${
                  isActive ? 'bg-orange font-bold text-ink' : 'font-medium text-nav-text hover:bg-[#1E1E1E]'
                }`
              }
            >
              <Icon name={n.icon} />
              <span className="whitespace-nowrap">{n.label}</span>
            </NavLink>
          ))}
        </nav>

        <button
          type="button"
          onClick={signOut}
          className="hidden items-center gap-3 rounded-xl border border-dark-line bg-[#1E1E1E] px-3.5 py-3 text-[15px] font-medium text-nav-text min-[900px]:mt-auto min-[900px]:flex"
        >
          <Icon name="signout" />
          Sign out
        </button>
      </aside>

      <main className="flex min-w-0 flex-1 flex-col gap-[22px] px-5 pb-12 pt-6 min-[900px]:px-10 min-[900px]:pt-8">
        <Outlet />
      </main>
    </div>
  )
}

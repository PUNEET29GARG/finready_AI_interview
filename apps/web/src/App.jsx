import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import { Loading } from './components/ui.jsx'
import { useAuth } from './auth/AuthProvider.jsx'
import Home from './pages/Home.jsx'
import InterviewSetup from './pages/InterviewSetup.jsx'
import Interview from './pages/Interview.jsx'
import History from './pages/History.jsx'
import HistoryReview from './pages/HistoryReview.jsx'
import Account from './pages/Account.jsx'
import SignIn from './pages/SignIn.jsx'
import Admin from './pages/Admin.jsx'
import Performance from './pages/Performance.jsx'

// Everything except /signin needs a signed-in learner.
function RequireAuth({ children }) {
  const { session, loading } = useAuth()
  if (loading) return <div className="p-8"><Loading /></div>
  if (!session) return <Navigate to="/signin" replace />
  return children
}

export default function App() {
  return (
    <Routes>
      <Route path="/signin" element={<SignIn />} />
      <Route element={<RequireAuth><Layout /></RequireAuth>}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/interview" element={<InterviewSetup />} />
        <Route path="/interview/:id" element={<Interview />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<HistoryReview />} />
        <Route path="/performance" element={<Performance />} />
        <Route path="/account" element={<Account />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  )
}

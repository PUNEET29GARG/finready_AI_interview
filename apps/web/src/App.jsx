import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout.jsx'
import Home from './pages/Home.jsx'
import InterviewSetup from './pages/InterviewSetup.jsx'
import Interview from './pages/Interview.jsx'
import History from './pages/History.jsx'
import HistoryReview from './pages/HistoryReview.jsx'
import Account from './pages/Account.jsx'

// All R1 learner screens live inside the Layout (sidebar + main area).
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Navigate to="/home" replace />} />
        <Route path="/home" element={<Home />} />
        <Route path="/interview" element={<InterviewSetup />} />
        <Route path="/interview/:id" element={<Interview />} />
        <Route path="/history" element={<History />} />
        <Route path="/history/:id" element={<HistoryReview />} />
        <Route path="/account" element={<Account />} />
        <Route path="*" element={<Navigate to="/home" replace />} />
      </Route>
    </Routes>
  )
}

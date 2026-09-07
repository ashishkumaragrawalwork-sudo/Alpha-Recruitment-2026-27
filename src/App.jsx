import { Component, lazy, Suspense, useState } from 'react'
import { motion } from 'framer-motion'
import { Routes, Route, useLocation } from 'react-router-dom'
import IntroAnimation from './components/IntroAnimation'
import Home from './pages/Home'
import NotFound from './pages/NotFound'

const Apply = lazy(() => import('./pages/Apply'))
const ApplicationSuccess = lazy(() => import('./pages/ApplicationSuccess'))
const Status = lazy(() => import('./pages/Status'))
const AdminLogin = lazy(() => import('./pages/AdminLogin'))
const ProtectedRoute = lazy(() => import('./components/ProtectedRoute'))
const Dashboard = lazy(() => import('./pages/Dashboard'))
const CandidateDetails = lazy(() => import('./pages/CandidateDetails'))
const Interviews = lazy(() => import('./pages/Interviews'))

function RouteFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 text-neutral-100">
      <div className="flex items-center gap-3 text-sm text-neutral-400">
        <div className="h-5 w-5 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" />
        Loading page...
      </div>
    </main>
  )
}

class RouteErrorBoundary extends Component {
  state = { error: null }

  static getDerivedStateFromError(error) {
    return { error }
  }

  render() {
    if (!this.state.error) return this.props.children

    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 px-4 text-center text-neutral-100">
        <div className="max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900/50 p-6">
          <p className="mb-2 text-lg font-semibold">This page failed to load.</p>
          <p className="mb-5 text-sm text-neutral-400">
            Refresh the page. If this persists, a cached deployment asset may be stale.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 transition hover:bg-emerald-300"
          >
            Refresh
          </button>
        </div>
      </main>
    )
  }
}

function App() {
  const location = useLocation()
  const [isIntroComplete, setIsIntroComplete] = useState(false)
  const isLandingPage = location.pathname === '/'
  const isAppVisible = isLandingPage || isIntroComplete

  return (
    <>
      {!isLandingPage && !isIntroComplete && <IntroAnimation onComplete={() => setIsIntroComplete(true)} />}
      <motion.div
        className={isAppVisible ? '' : 'pointer-events-none'}
        aria-hidden={!isAppVisible}
        initial={false}
        animate={{ opacity: isAppVisible ? 1 : 0, scale: isAppVisible ? 1 : 0.985 }}
        transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
      >
        <RouteErrorBoundary key={location.key}>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<Home />} />
              <Route path="/apply" element={<Apply />} />
              <Route path="/application-success" element={<ApplicationSuccess />} />
              <Route path="/status" element={<Status />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/admin" element={<Dashboard />} />
                <Route path="/admin/candidates/:id" element={<CandidateDetails />} />
                <Route path="/admin/interviews" element={<Interviews />} />
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </RouteErrorBoundary>
      </motion.div>
    </>
  )
}

export default App

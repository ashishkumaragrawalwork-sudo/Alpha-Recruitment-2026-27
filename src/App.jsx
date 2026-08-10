import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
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
    <main className="flex min-h-screen items-center justify-center bg-neutral-950">
      <div className="h-6 w-6 animate-spin rounded-full border-2 border-emerald-400/30 border-t-emerald-400" />
    </main>
  )
}

function App() {
  return (
    <Suspense fallback={<RouteFallback />}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/apply" element={<Apply />} />
        <Route path="/application-success" element={<ApplicationSuccess />} />
        <Route path="/status" element={<Status />} />
        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={
            <ProtectedRoute>
              <Dashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/candidates/:id"
          element={
            <ProtectedRoute>
              <CandidateDetails />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/interviews"
          element={
            <ProtectedRoute>
              <Interviews />
            </ProtectedRoute>
          }
        />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}

export default App

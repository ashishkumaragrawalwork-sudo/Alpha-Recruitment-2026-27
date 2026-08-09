import { lazy, Suspense } from 'react'
import { Routes, Route } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import Home from './pages/Home'
import Apply from './pages/Apply'
import ApplicationSuccess from './pages/ApplicationSuccess'
import Status from './pages/Status'
import AdminLogin from './pages/AdminLogin'
import NotFound from './pages/NotFound'
import ProtectedRoute from './components/ProtectedRoute'

const Dashboard = lazy(() => import('./pages/Dashboard'))
const CandidateDetails = lazy(() => import('./pages/CandidateDetails'))
const Interviews = lazy(() => import('./pages/Interviews'))

function RouteFallback() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-neutral-950">
      <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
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

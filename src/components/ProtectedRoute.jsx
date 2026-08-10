import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { Loader2 } from 'lucide-react'
import { useSession } from '../hooks/useSession'

// Layout route for the whole /admin section: checks the session once per
// admin visit (not once per admin page) and hands it down to nested routes
// via Outlet context, so pages don't need their own useSession() call.
function ProtectedRoute() {
  const { session, loading } = useSession()
  const location = useLocation()

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950">
        <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
      </main>
    )
  }

  if (!session) {
    return <Navigate to="/admin/login" state={{ from: location }} replace />
  }

  return <Outlet context={{ session }} />
}

export default ProtectedRoute

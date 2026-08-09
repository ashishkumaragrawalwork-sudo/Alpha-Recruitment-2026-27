import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { Loader2, AlertCircle } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { useSession } from '../hooks/useSession'

function AdminLogin() {
  const { session, loading: sessionLoading } = useSession()
  const navigate = useNavigate()
  const location = useLocation()

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState(null)

  const getRedirectTarget = () => {
    const from = location.state?.from
    if (!from) return '/admin'
    return `${from.pathname}${from.search || ''}${from.hash || ''}`
  }

  if (!sessionLoading && session) {
    return <Navigate to={getRedirectTarget()} replace />
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setSubmitting(true)
    setError(null)

    const { error: signInError } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (signInError) {
      setError(signInError.message)
      setSubmitting(false)
      return
    }

    navigate(getRedirectTarget(), { replace: true })
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-neutral-950 px-4 text-neutral-100">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[28rem] w-[28rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />

      <motion.form
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4, ease: 'easeOut' }}
        onSubmit={handleSubmit}
        className="relative w-full max-w-sm rounded-2xl border border-neutral-800 bg-neutral-900/40 p-8 backdrop-blur-md"
      >
        <h1 className="mb-1 text-xl font-semibold tracking-tight">Admin sign in</h1>
        <p className="mb-6 text-sm text-neutral-400">ALPHA Recruitment 2026</p>

        <label className="mb-4 block">
          <span className="mb-1.5 block text-sm font-medium text-neutral-300">Email</span>
          <input
            type="email"
            required
            autoComplete="username"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-2.5 text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>

        <label className="mb-6 block">
          <span className="mb-1.5 block text-sm font-medium text-neutral-300">Password</span>
          <input
            type="password"
            required
            autoComplete="current-password"
            className="w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-2.5 text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>

        {error && (
          <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_24px_rgba(52,211,153,0.35)] transition hover:bg-emerald-300 hover:shadow-[0_0_32px_rgba(52,211,153,0.5)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitting ? 'Signing in...' : 'Sign in'}
        </button>
      </motion.form>
    </main>
  )
}

export default AdminLogin

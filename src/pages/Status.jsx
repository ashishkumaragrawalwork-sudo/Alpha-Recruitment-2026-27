import { useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ArrowLeft, Loader2, AlertCircle, Search, CalendarClock, MapPin, Link as LinkIcon } from 'lucide-react'
import { getApplicationStatus } from '../services/status'

const STATUS_STYLES = {
  Applied: 'bg-neutral-500/15 text-neutral-300',
  'Under Review': 'bg-amber-400/15 text-amber-300',
  Shortlisted: 'bg-sky-400/15 text-sky-300',
  Interview: 'bg-violet-400/15 text-violet-300',
  Selected: 'bg-emerald-400/15 text-emerald-300',
  Waitlisted: 'bg-orange-400/15 text-orange-300',
  Rejected: 'bg-red-400/15 text-red-300',
}

const inputClass =
  'w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-3 text-base text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20'

function Status() {
  const [candidateId, setCandidateId] = useState('')
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [result, setResult] = useState(null)

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    setLoading(true)
    setError(null)
    setResult(null)
    try {
      const data = await getApplicationStatus(candidateId.trim(), email.trim())
      if (!data) {
        setError('No application found with that candidate ID and email. Double-check both and try again.')
      } else {
        setResult(data)
      }
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-8 text-neutral-100">
      <div className="mx-auto max-w-sm">
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1 text-sm text-neutral-400 transition hover:text-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to home
        </Link>

        <h1 className="mb-1 text-xl font-semibold tracking-tight">Check application status</h1>
        <p className="mb-6 text-sm text-neutral-400">
          Enter your candidate ID and the email you applied with.
        </p>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5 backdrop-blur-sm"
        >
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-neutral-400">Candidate ID</span>
            <input
              className={inputClass}
              placeholder="ALPHA26-0001"
              value={candidateId}
              onChange={(e) => setCandidateId(e.target.value)}
              autoCapitalize="characters"
              disabled={loading}
              required
            />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-medium text-neutral-400">Email</span>
            <input
              type="email"
              className={inputClass}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={loading}
              required
            />
          </label>

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-emerald-400 px-5 py-3 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            {loading ? 'Checking...' : 'Check status'}
          </button>
        </form>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        <AnimatePresence>
          {result && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.3 }}
              className="mt-4 space-y-4"
            >
              <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5 backdrop-blur-sm">
                <p className="font-mono text-sm text-emerald-400">{result.candidate_id}</p>
                <h2 className="mt-1 text-lg font-semibold tracking-tight">{result.full_name}</h2>
                <p className="mt-1 text-xs text-neutral-500">
                  Applied {new Date(result.applied_at).toLocaleDateString()}
                </p>
                <span
                  className={`mt-3 inline-block rounded-full px-3 py-1 text-xs font-medium ${
                    STATUS_STYLES[result.status] || 'bg-neutral-500/15 text-neutral-300'
                  }`}
                >
                  {result.status}
                </span>
              </div>

              {result.interview_date && (
                <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-5 backdrop-blur-sm">
                  <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
                    Interview details
                  </h3>
                  <div className="space-y-2.5 text-sm">
                    <div className="flex items-center gap-2 text-neutral-100">
                      <CalendarClock className="h-4 w-4 shrink-0 text-emerald-400" />
                      {new Date(result.interview_date).toLocaleDateString(undefined, {
                        weekday: 'long',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                      })}
                      {result.interview_time ? ` · ${result.interview_time.slice(0, 5)}` : ''}
                    </div>
                    {result.venue && (
                      <div className="flex items-center gap-2 text-neutral-300">
                        <MapPin className="h-4 w-4 shrink-0 text-emerald-400" />
                        {result.venue}
                      </div>
                    )}
                    {result.meeting_link && (
                      <a
                        href={result.meeting_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center gap-2 break-all text-emerald-400 transition hover:text-emerald-300"
                      >
                        <LinkIcon className="h-4 w-4 shrink-0" />
                        {result.meeting_link}
                      </a>
                    )}
                  </div>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </main>
  )
}

export default Status

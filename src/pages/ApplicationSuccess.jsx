import { useLocation, Link, Navigate } from 'react-router-dom'
import { motion } from 'framer-motion'
import { CheckCircle2, MessageCircle } from 'lucide-react'

const WHATSAPP_GROUP_URL = 'https://chat.whatsapp.com/DGD7JLVnwT6CxI3XKo7zLP'

function ApplicationSuccess() {
  const location = useLocation()
  const candidateId = location.state?.candidateId

  if (!candidateId) {
    return <Navigate to="/apply" replace />
  }

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 bg-neutral-950 px-4 text-center text-neutral-100">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
        className="flex flex-col items-center gap-4"
      >
        <CheckCircle2 className="h-14 w-14 text-emerald-400" />
        <h1 className="text-2xl font-semibold tracking-tight">Application submitted</h1>
        <p className="max-w-sm text-neutral-400">
          Thanks for applying to ALPHA Recruitment 2026. Save your candidate ID below — we'll use
          it to track your application status.
        </p>
        <div className="rounded-2xl border border-emerald-400/30 bg-emerald-400/10 px-8 py-4">
          <span className="font-mono text-2xl font-semibold tracking-wide text-emerald-400">
            {candidateId}
          </span>
        </div>
        <a
          href={WHATSAPP_GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-full bg-[#25D366] px-6 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(37,211,102,0.35)] transition hover:brightness-110"
        >
          <MessageCircle className="h-4 w-4" />
          Join this group to get updates
        </a>
        <Link
          to="/"
          className="mt-2 rounded-full border border-neutral-700 px-6 py-2.5 text-sm font-medium text-neutral-100 transition hover:border-neutral-500"
        >
          Back to home
        </Link>
        <Link to="/status" className="text-sm text-neutral-400 transition hover:text-neutral-100">
          Check your status anytime
        </Link>
      </motion.div>
    </main>
  )
}

export default ApplicationSuccess

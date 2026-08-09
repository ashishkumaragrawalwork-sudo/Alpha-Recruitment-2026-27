import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'

function Home() {
  return (
    <main className="relative flex min-h-screen flex-col items-center justify-center gap-6 overflow-hidden bg-neutral-950 px-4 text-center text-neutral-100">
      <div className="pointer-events-none absolute left-1/2 top-1/2 h-[32rem] w-[32rem] -translate-x-1/2 -translate-y-1/2 rounded-full bg-emerald-500/10 blur-[120px]" />

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: 'easeOut' }}
        className="relative flex flex-col items-center gap-6"
      >
        <h1 className="text-4xl font-semibold tracking-tight sm:text-5xl">
          ALPHA Recruitment <span className="text-emerald-400">2026</span>
        </h1>
        <p className="max-w-md text-neutral-400">
          Finance &amp; Investment Cell recruitment portal.
        </p>
        <Link
          to="/apply"
          className="rounded-full bg-emerald-400 px-6 py-3 font-medium text-neutral-950 shadow-[0_0_24px_rgba(52,211,153,0.35)] transition hover:bg-emerald-300 hover:shadow-[0_0_32px_rgba(52,211,153,0.5)]"
        >
          Apply now
        </Link>
        <Link
          to="/status"
          className="text-sm text-neutral-400 transition hover:text-neutral-100"
        >
          Already applied? Check your status
        </Link>
      </motion.div>
    </main>
  )
}

export default Home

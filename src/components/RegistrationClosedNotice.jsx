import { CalendarDays, CheckCircle2, MessageCircle, Video } from 'lucide-react'
import { Link } from 'react-router-dom'
import { WHATSAPP_GROUP_URL } from '../lib/constants'

function RegistrationClosedNotice({ compact = false }) {
  return (
    <section
      aria-labelledby="registration-closed-title"
      className={`w-full rounded-3xl border border-amber-300/25 bg-amber-300/[0.07] text-left shadow-[0_0_50px_rgba(251,191,36,0.08)] ${
        compact ? 'max-w-2xl p-6 sm:p-8' : 'max-w-2xl p-6 sm:p-10'
      }`}
    >
      <div className="mb-6 flex items-start gap-4">
        <div className="mt-0.5 rounded-2xl bg-amber-300/15 p-3 text-amber-200">
          <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
        </div>
        <div>
          <p className="mb-1 text-sm font-medium uppercase tracking-[0.18em] text-amber-200/80">
            Recruitment update
          </p>
          <h2 id="registration-closed-title" className="text-2xl font-semibold tracking-tight text-neutral-50 sm:text-3xl">
            Registrations are closed
          </h2>
        </div>
      </div>

      <p className="mb-6 text-sm leading-6 text-neutral-300 sm:text-base">
        The ALPHA Recruitment 2026 application form is no longer accepting new registrations.
        Candidates may still appear for the interview rounds below.
      </p>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-neutral-700/70 bg-neutral-950/35 p-4">
          <div className="mb-2 flex items-center gap-2 text-violet-300">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.14em]">1 September 2026</span>
          </div>
          <p className="font-medium text-neutral-100">First-round interviews</p>
          <p className="mt-1 text-xs leading-5 text-neutral-400">
            Shortlisted candidates · 2:30 PM onwards · Seminar Hall, 1st floor
          </p>
        </div>
        <div className="rounded-2xl border border-neutral-700/70 bg-neutral-950/35 p-4">
          <div className="mb-2 flex items-center gap-2 text-emerald-300">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.14em]">2 September 2026</span>
          </div>
          <p className="font-medium text-neutral-100">Walk-in interviews</p>
        </div>
        <div className="rounded-2xl border border-neutral-700/70 bg-neutral-950/35 p-4">
          <div className="mb-2 flex items-center gap-2 text-sky-300">
            <Video className="h-4 w-4" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.14em]">3 September 2026</span>
          </div>
          <p className="font-medium text-neutral-100">Online interview round</p>
        </div>
      </div>

      <p className="mt-5 text-xs leading-5 text-neutral-500">
        Please refer to the official communication from the Finance &amp; Investment Cell for the
        reporting time, venue, and online interview details.
      </p>

      <div className="mt-7 flex flex-wrap items-center gap-4">
        <a
          href={WHATSAPP_GROUP_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 rounded-full bg-[#25D366] px-5 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(37,211,102,0.25)] transition hover:brightness-110"
        >
          <MessageCircle className="h-4 w-4" aria-hidden="true" />
          Join our community for updates
        </a>
        <Link
          to="/status"
          className="rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-emerald-300"
        >
          Check application status
        </Link>
        <a
          href="https://alphafic.in/"
          className="text-sm font-medium text-neutral-400 transition hover:text-neutral-100"
        >
          Return to home
        </a>
      </div>
    </section>
  )
}

export default RegistrationClosedNotice

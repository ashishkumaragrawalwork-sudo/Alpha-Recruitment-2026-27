import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Loader2, AlertCircle, Check, CalendarClock } from 'lucide-react'
import {
  getCandidate,
  updateCandidateAcademicDetails,
  updateCandidateStatus,
} from '../services/candidates'
import { sendCandidateEmail } from '../services/email'
import SendEmailDialog from '../components/SendEmailDialog'
import { COURSES, STATUSES, YEARS } from '../lib/constants'
import {
  calculateFinalScore,
  INTERVIEW_CRITERIA,
  INTERVIEW_SCORE_MAX,
} from '../lib/scoring'

const STATUS_STYLES = {
  Applied: 'bg-neutral-500/15 text-neutral-300',
  Shortlisted: 'bg-cyan-400/15 text-cyan-300',
  Interview: 'bg-violet-400/15 text-violet-300',
  Selected: 'bg-emerald-400/15 text-emerald-300',
  Waitlisted: 'bg-orange-400/15 text-orange-300',
  Rejected: 'bg-red-400/15 text-red-300',
}

const AUTOMATIC_STATUS_EMAILS = {
  Shortlisted: 'shortlisted',
  Selected: 'selected',
  Rejected: 'rejected',
  Waitlisted: 'waitlisted',
}

function Section({ title, children }) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm transition hover:border-neutral-700">
      <h2 className="mb-4 text-sm font-medium uppercase tracking-wide text-neutral-400">
        {title}
      </h2>
      <div className="space-y-3">{children}</div>
    </div>
  )
}

function Row({ label, value }) {
  const isEmpty = value === undefined || value === null || value === ''
  return (
    <div className="flex flex-col gap-0.5 border-b border-neutral-800/60 pb-3 last:border-0 last:pb-0 sm:flex-row sm:justify-between sm:gap-4">
      <span className="text-sm text-neutral-400">{label}</span>
      <span className="text-sm text-neutral-100 sm:text-right">{isEmpty ? '—' : value}</span>
    </div>
  )
}

function CandidateDetails() {
  const { id } = useParams()

  const [candidate, setCandidate] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [statusSaving, setStatusSaving] = useState(false)
  const [statusError, setStatusError] = useState(null)
  const [justSaved, setJustSaved] = useState(false)
  const [academicForm, setAcademicForm] = useState({ course: '', year: '' })
  const [academicSaving, setAcademicSaving] = useState(false)
  const [academicError, setAcademicError] = useState(null)
  const [academicSaved, setAcademicSaved] = useState(false)
  const [emailDialogOpen, setEmailDialogOpen] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    getCandidate(id)
      .then((data) => {
        if (!cancelled) {
          setCandidate(data)
          const isStandardCourse = COURSES.includes(data.course)
          setAcademicForm({
            course: isStandardCourse ? data.course : data.course ? 'Others' : '',
            courseOther: isStandardCourse ? '' : data.course || '',
            year: data.year || '',
          })
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load candidate.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [id])

  const handleStatusChange = async (e) => {
    const newStatus = e.target.value
    const previousStatus = candidate?.status
    setStatusSaving(true)
    setStatusError(null)
    setJustSaved(false)
    try {
      const updated = await updateCandidateStatus(id, newStatus)
      // updateCandidateStatus only returns applications columns (no joined
      // interviews embed) — merge instead of replacing so candidate.interview
      // (the assigned interview slot) isn't wiped from local state.
      setCandidate((prev) => ({ ...prev, ...updated }))
      setJustSaved(true)
      setTimeout(() => setJustSaved(false), 2000)

      const template = previousStatus !== newStatus ? AUTOMATIC_STATUS_EMAILS[newStatus] : null
      if (template && updated.email) {
        try {
          await sendCandidateEmail({
            candidateId: updated.id,
            template,
            dedupeKey: updated.updated_at
              ? `status:${updated.id}:${newStatus}:${updated.updated_at}`
              : null,
          })
        } catch (emailError) {
          setStatusError(`Status updated, but the email could not be sent: ${emailError.message}`)
        }
      }
    } catch (err) {
      setStatusError(err.message || 'Failed to update status.')
    } finally {
      setStatusSaving(false)
    }
  }

  const handleAcademicSave = async (e) => {
    e.preventDefault()
    if (!academicForm.course || !academicForm.year) {
      setAcademicError('Course and year are required.')
      return
    }
    if (academicForm.course === 'Others' && !academicForm.courseOther.trim()) {
      setAcademicError("Enter the candidate's course name.")
      return
    }

    setAcademicSaving(true)
    setAcademicError(null)
    setAcademicSaved(false)
    try {
      const updated = await updateCandidateAcademicDetails(id, {
        course:
          academicForm.course === 'Others'
            ? academicForm.courseOther.trim()
            : academicForm.course,
        year: academicForm.year,
      })
      setCandidate((prev) => ({ ...prev, ...updated }))
      setAcademicSaved(true)
      setTimeout(() => setAcademicSaved(false), 2000)
    } catch (err) {
      setAcademicError(err.message || 'Failed to update course and year.')
    } finally {
      setAcademicSaving(false)
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-6 py-8 text-neutral-100">
      <div className="mx-auto max-w-3xl">
        <Link
          to="/admin"
          className="mb-6 inline-flex items-center gap-1 text-sm text-neutral-400 transition hover:text-neutral-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to dashboard
        </Link>

        {error && (
          <div className="mb-6 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center py-24">
            <Loader2 className="h-6 w-6 animate-spin text-emerald-400" />
          </div>
        ) : candidate ? (
          <div className="space-y-6">
            <div className="animate-fade-slide-up flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm">
              <div>
                <p className="font-mono text-sm text-emerald-400">{candidate.candidate_id}</p>
                <h1 className="mt-1 text-xl font-semibold tracking-tight">
                  {candidate.full_name}
                </h1>
                <p className="mt-1 text-sm text-neutral-400">
                  Applied {new Date(candidate.created_at).toLocaleDateString()}
                </p>
              </div>

              <div className="flex flex-col items-end gap-2">
                <span
                  className={`rounded-full px-3 py-1 text-xs font-medium ${STATUS_STYLES[candidate.status] || 'bg-neutral-500/15 text-neutral-300'}`}
                >
                  {candidate.status}
                </span>
                <div className="flex items-center gap-2">
                  <select
                    className="rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
                    value={candidate.status}
                    disabled={statusSaving}
                    onChange={handleStatusChange}
                  >
                    {STATUSES.map((s) => (
                      <option key={s} value={s}>
                        {s}
                      </option>
                    ))}
                  </select>
                  {statusSaving && <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />}
                  {justSaved && <Check className="h-4 w-4 text-emerald-400" />}
                </div>
                {candidate.email && (
                  <button
                    type="button"
                    onClick={() => setEmailDialogOpen(true)}
                    className="rounded-full border border-emerald-400/50 px-3 py-1.5 text-xs font-medium text-emerald-300 transition hover:border-emerald-300 hover:text-emerald-200"
                  >
                    Send Email
                  </button>
                )}
              </div>
            </div>

            {statusError && (
              <div className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {statusError}
              </div>
            )}

            <div className="animate-fade-slide-up" style={{ animationDelay: '60ms' }}>
              <Section title="Personal details">
                <Row label="Email" value={candidate.email} />
                <Row label="Phone" value={candidate.phone} />
                <Row label="LinkedIn" value={candidate.linkedin} />
                <form onSubmit={handleAcademicSave} className="border-t border-neutral-800/60 pt-4">
                  <p className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-500">
                    Editable academic details
                  </p>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="block">
                      <span className="mb-1.5 block text-sm text-neutral-400">Course</span>
                      <select
                        className="w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
                        value={academicForm.course}
                        disabled={academicSaving}
                        onChange={(e) =>
                          setAcademicForm((form) => ({
                            ...form,
                            course: e.target.value,
                            courseOther: e.target.value === 'Others' ? form.courseOther : '',
                          }))
                        }
                      >
                        <option value="">Select course</option>
                        {COURSES.map((course) => (
                          <option key={course} value={course}>
                            {course}
                          </option>
                        ))}
                      </select>
                      {academicForm.course === 'Others' && (
                        <input
                          className="mt-3 w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
                          placeholder="Enter the candidate's course"
                          value={academicForm.courseOther}
                          disabled={academicSaving}
                          onChange={(e) =>
                            setAcademicForm((form) => ({ ...form, courseOther: e.target.value }))
                          }
                        />
                      )}
                    </label>
                    <label className="block">
                      <span className="mb-1.5 block text-sm text-neutral-400">Year</span>
                      <select
                        className="w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20"
                        value={academicForm.year}
                        disabled={academicSaving}
                        onChange={(e) => setAcademicForm((form) => ({ ...form, year: e.target.value }))}
                      >
                        <option value="">Select year</option>
                        {YEARS.map((year) => (
                          <option key={year} value={year}>
                            {year}
                          </option>
                        ))}
                      </select>
                    </label>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <button
                      type="submit"
                      disabled={academicSaving}
                      className="inline-flex items-center gap-2 rounded-full bg-emerald-400 px-4 py-2 text-sm font-medium text-neutral-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
                    >
                      {academicSaving && <Loader2 className="h-4 w-4 animate-spin" />}
                      {academicSaving ? 'Saving...' : 'Save academic details'}
                    </button>
                    {academicSaved && <Check className="h-4 w-4 text-emerald-400" />}
                  </div>
                  {academicError && <p className="mt-2 text-sm text-red-300">{academicError}</p>}
                </form>
              </Section>
            </div>

            <div className="animate-fade-slide-up" style={{ animationDelay: '120ms' }}>
              <Section title="Departments & skills">
                <Row
                  label="Departments"
                  value={[candidate.department_pref_1, candidate.department_pref_2, candidate.department_pref_3]
                    .filter(Boolean)
                    .join(', ')}
                />
                <Row label="Skills" value={candidate.skills} />
              </Section>
            </div>

            <div className="animate-fade-slide-up" style={{ animationDelay: '180ms' }}>
              <Section title="Interview">
                <Row
                  label="Assigned slot"
                  value={
                    candidate.slot
                      ? `${new Date(candidate.slot.interview_date).toLocaleDateString()} · ${candidate.slot.slot_time?.slice(0, 5)} · ${candidate.slot.panel}`
                      : undefined
                  }
                />
                {candidate.slot?.venue && <Row label="Venue" value={candidate.slot.venue} />}
                <Row
                  label="Date"
                  value={
                    candidate.interview?.interview_date &&
                    new Date(candidate.interview.interview_date).toLocaleDateString()
                  }
                />
                <Row label="Time" value={candidate.interview?.interview_time?.slice(0, 5)} />
                <Row label="Interviewer" value={candidate.interview?.interviewer} />
                <Row label="Recommendation" value={candidate.interview?.recommendation} />
                <Row label="Comments" value={candidate.interview?.comments} />
                <Link
                  to={`/admin/interviews?candidate=${candidate.id}`}
                  className="mt-2 inline-flex items-center gap-1.5 text-sm text-emerald-400 transition hover:text-emerald-300"
                >
                  <CalendarClock className="h-4 w-4" />
                  Manage interview
                </Link>
              </Section>
            </div>

            <div className="animate-fade-slide-up" style={{ animationDelay: '240ms' }}>
              <Section title="Scoring">
                {INTERVIEW_CRITERIA.map(({ key, label }) => (
                  <Row
                    key={key}
                    label={label}
                    value={candidate.interview?.[key] != null ? `${candidate.interview[key]} / 10` : undefined}
                  />
                ))}
                <Row
                  label={`Interview score (/${INTERVIEW_SCORE_MAX})`}
                  value={
                    candidate.interview?.score != null
                      ? `${candidate.interview.score} / ${INTERVIEW_SCORE_MAX}`
                      : undefined
                  }
                />
                <Row
                  label="Final score"
                  value={(() => {
                    const final = calculateFinalScore({
                      interviewScore: candidate.interview?.score ?? null,
                    })
                    return final != null ? `${Math.round(final)}%` : undefined
                  })()}
                />
              </Section>
            </div>
          </div>
        ) : null}
      </div>
      {emailDialogOpen && candidate && (
        <SendEmailDialog candidate={candidate} onClose={() => setEmailDialogOpen(false)} />
      )}
    </main>
  )
}

export default CandidateDetails

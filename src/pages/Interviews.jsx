import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import {
  ArrowLeft,
  Loader2,
  AlertCircle,
  Search,
  Check,
  ChevronDown,
  CalendarClock,
  Plus,
  Trash2,
  Users,
  Pencil,
  X,
  Clock,
  FileSpreadsheet,
  FileText,
  Printer,
} from 'lucide-react'
import { listInterviewCandidates, saveInterview } from '../services/interviews'
import { sendCandidateEmail } from '../services/email'
import { downloadCSV, downloadExcel } from '../lib/exportFile'
import { INTERVIEW_CRITERIA, INTERVIEW_SCORE_MAX } from '../lib/scoring'
import {
  generateSlots,
  listSlotsForDate,
  listSlotsForDateWithCandidates,
  listAllSlots,
  listUnscheduledCandidates,
  proposeAssignment,
  confirmAssignment,
  updateSlotDetails,
  assignCandidateToSlot,
  unassignSlot,
  deleteSlot,
  DEFAULT_ELIGIBLE_STATUSES,
} from '../services/interviewSlots'
import { STATUSES } from '../lib/constants'

const RECOMMENDATIONS = ['Strongly Recommend', 'Recommend', 'Neutral', 'Do Not Recommend']

const inputClass =
  'rounded-xl border border-neutral-800 bg-neutral-900/60 px-3 py-2 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20'

function emptyForm() {
  const form = {
    interviewDate: '',
    interviewTime: '',
    interviewer: '',
    comments: '',
    recommendation: '',
  }
  for (const { field } of INTERVIEW_CRITERIA) form[field] = ''
  return form
}

function formFromInterview(interview) {
  if (!interview) return emptyForm()
  const form = {
    interviewDate: interview.interview_date || '',
    interviewTime: interview.interview_time?.slice(0, 5) || '',
    interviewer: interview.interviewer || '',
    comments: interview.comments || '',
    recommendation: interview.recommendation || '',
  }
  for (const { key, field } of INTERVIEW_CRITERIA) form[field] = interview[key] ?? ''
  return form
}

// Live total from whatever's currently filled in the form (not yet saved).
// Mirrors the database's generated `score` column: null until all six are set.
function computeFormTotal(form) {
  let total = 0
  for (const { field } of INTERVIEW_CRITERIA) {
    if (form[field] === '') return null
    total += Number(form[field])
  }
  return total
}

function InterviewCard({ candidate, defaultOpen, onSaved }) {
  const [open, setOpen] = useState(defaultOpen)
  const [form, setForm] = useState(formFromInterview(candidate.interview))
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [saved, setSaved] = useState(false)

  const formTotal = computeFormTotal(form)

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }))

  const handleSave = async () => {
    setSaving(true)
    setError(null)
    setSaved(false)
    try {
      const result = await saveInterview(candidate.id, candidate.interview?.id, form)
      onSaved(candidate.id, result)
      setSaved(true)
      setTimeout(() => setSaved(false), 2000)
    } catch (err) {
      setError(err.message || 'Failed to save interview.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur-sm transition hover:border-neutral-700">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <div>
          <p className="font-mono text-xs text-emerald-400">{candidate.candidate_id}</p>
          <p className="font-medium">{candidate.full_name}</p>
          <p className="text-xs text-neutral-400">
            {[candidate.department_pref_1, candidate.department_pref_2, candidate.department_pref_3]
              .filter(Boolean)
              .join(', ')}
          </p>
        </div>
        <div className="flex items-center gap-4 text-sm text-neutral-400">
          <span>{candidate.status}</span>
          {candidate.interview?.score != null && (
            <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs text-emerald-300">
              {candidate.interview.score} / {INTERVIEW_SCORE_MAX}
            </span>
          )}
          {candidate.interview?.recommendation && (
            <span className="rounded-full bg-neutral-800 px-2.5 py-1 text-xs text-neutral-200">
              {candidate.interview.recommendation}
            </span>
          )}
          <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
            <ChevronDown className="h-4 w-4" />
          </motion.span>
        </div>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
        <div className="border-t border-neutral-800 px-5 py-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                Interview date
              </span>
              <input
                type="date"
                className={`${inputClass} w-full`}
                value={form.interviewDate}
                onChange={(e) => update('interviewDate', e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                Interview time
              </span>
              <input
                type="time"
                className={`${inputClass} w-full`}
                value={form.interviewTime}
                onChange={(e) => update('interviewTime', e.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                Interviewer
              </span>
              <input
                className={`${inputClass} w-full`}
                placeholder="Name"
                value={form.interviewer}
                onChange={(e) => update('interviewer', e.target.value)}
              />
            </label>
          </div>

          <div className="mt-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-medium text-neutral-400">
                Interview scoring (0-10 each)
              </span>
              <span className="text-xs font-medium text-neutral-300">
                Total: {formTotal ?? '—'} / {INTERVIEW_SCORE_MAX}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {INTERVIEW_CRITERIA.map(({ field, label }) => (
                <label key={field} className="block">
                  <span className="mb-1.5 block text-xs text-neutral-400">{label}</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="1"
                    className={`${inputClass} w-full`}
                    value={form[field]}
                    onChange={(e) => update(field, e.target.value)}
                  />
                </label>
              ))}
            </div>
          </div>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-medium text-neutral-400">
              Recommendation
            </span>
            <select
              className={`${inputClass} w-full sm:w-64`}
              value={form.recommendation}
              onChange={(e) => update('recommendation', e.target.value)}
            >
              <option value="">Select recommendation</option>
              {RECOMMENDATIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>

          <label className="mt-4 block">
            <span className="mb-1.5 block text-xs font-medium text-neutral-400">Comments</span>
            <textarea
              className={`${inputClass} w-full`}
              rows={3}
              value={form.comments}
              onChange={(e) => update('comments', e.target.value)}
            />
          </label>

          {error && (
            <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          <div className="mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
            >
              {saving && <Loader2 className="h-4 w-4 animate-spin" />}
              {saving ? 'Saving...' : 'Save'}
            </button>
            {saved && (
              <span className="flex items-center gap-1 text-sm text-emerald-400">
                <Check className="h-4 w-4" />
                Saved
              </span>
            )}
          </div>
        </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function defaultPanels(count) {
  return Array.from({ length: count }, (_, i) => ({
    name: `Panel ${i + 1}`,
    interviewer: '',
    venue: '',
    meetingLink: '',
  }))
}

function SlotScheduler() {
  const [open, setOpen] = useState(false)

  const [date, setDate] = useState('')
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('16:00')
  const [duration, setDuration] = useState(15)
  const [breaks, setBreaks] = useState([])
  const [panelCount, setPanelCount] = useState(1)
  const [panels, setPanels] = useState(defaultPanels(1))

  const [generating, setGenerating] = useState(false)
  const [genError, setGenError] = useState(null)
  const [genSuccess, setGenSuccess] = useState(null)

  const [slots, setSlots] = useState([])
  const [slotsLoading, setSlotsLoading] = useState(false)

  const loadSlots = (d) => {
    if (!d) {
      setSlots([])
      return
    }
    setSlotsLoading(true)
    listSlotsForDate(d)
      .then(setSlots)
      .catch(() => setSlots([]))
      .finally(() => setSlotsLoading(false))
  }

  useEffect(() => {
    if (open) loadSlots(date)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, date])

  const updatePanelCount = (count) => {
    const n = Math.max(1, Math.min(20, Number(count) || 1))
    setPanelCount(n)
    setPanels((prev) => {
      const next = [...prev]
      while (next.length < n) {
        next.push({ name: `Panel ${next.length + 1}`, interviewer: '', venue: '', meetingLink: '' })
      }
      return next.slice(0, n)
    })
  }

  const updatePanel = (i, field, value) =>
    setPanels((prev) => prev.map((p, idx) => (idx === i ? { ...p, [field]: value } : p)))

  const addBreak = () => setBreaks((prev) => [...prev, { start: '', end: '' }])
  const updateBreak = (i, field, value) =>
    setBreaks((prev) => prev.map((b, idx) => (idx === i ? { ...b, [field]: value } : b)))
  const removeBreak = (i) => setBreaks((prev) => prev.filter((_, idx) => idx !== i))

  const handleGenerate = async () => {
    if (generating) return
    setGenError(null)
    setGenSuccess(null)

    if (!date) {
      setGenError('Pick a date first.')
      return
    }
    if (!startTime || !endTime || endTime <= startTime) {
      setGenError('End time must be after start time.')
      return
    }

    setGenerating(true)
    try {
      const created = await generateSlots({
        date,
        startTime,
        endTime,
        durationMinutes: Number(duration),
        breaks,
        panels,
      })
      setGenSuccess(`Generated ${created.length} slots across ${panels.length} panel(s).`)
      loadSlots(date)
    } catch (err) {
      setGenError(err.message || 'Failed to generate slots.')
    } finally {
      setGenerating(false)
    }
  }

  const slotsByPanel = useMemo(() => {
    const grouped = {}
    for (const s of slots) {
      grouped[s.panel] = grouped[s.panel] || []
      grouped[s.panel].push(s)
    }
    return grouped
  }, [slots])

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2 font-medium">
          <CalendarClock className="h-4 w-4 text-emerald-400" />
          Schedule interviews
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-neutral-800 px-5 py-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-400">Date</span>
                  <input
                    type="date"
                    className={`${inputClass} w-full`}
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                    Start time
                  </span>
                  <input
                    type="time"
                    className={`${inputClass} w-full`}
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                    End time
                  </span>
                  <input
                    type="time"
                    className={`${inputClass} w-full`}
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                  />
                </label>
                <label className="block">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                    Duration (minutes)
                  </span>
                  <input
                    type="number"
                    min="5"
                    step="5"
                    className={`${inputClass} w-full`}
                    value={duration}
                    onChange={(e) => setDuration(e.target.value)}
                  />
                </label>
              </div>

              <div className="mt-5">
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-medium text-neutral-400">Breaks (optional)</span>
                  <button
                    type="button"
                    onClick={addBreak}
                    className="flex items-center gap-1 text-xs text-emerald-400 transition hover:text-emerald-300"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add break
                  </button>
                </div>
                {breaks.length === 0 ? (
                  <p className="text-xs text-neutral-500">No breaks added.</p>
                ) : (
                  <div className="space-y-2">
                    {breaks.map((b, i) => (
                      <div key={i} className="flex items-center gap-2">
                        <input
                          type="time"
                          className={`${inputClass} w-full`}
                          value={b.start}
                          onChange={(e) => updateBreak(i, 'start', e.target.value)}
                        />
                        <span className="text-xs text-neutral-500">to</span>
                        <input
                          type="time"
                          className={`${inputClass} w-full`}
                          value={b.end}
                          onChange={(e) => updateBreak(i, 'end', e.target.value)}
                        />
                        <button
                          type="button"
                          onClick={() => removeBreak(i)}
                          className="shrink-0 rounded-lg p-2 text-neutral-500 transition hover:text-red-400"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="mt-5">
                <label className="mb-2 block">
                  <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                    Number of panels
                  </span>
                  <input
                    type="number"
                    min="1"
                    max="20"
                    className={`${inputClass} w-32`}
                    value={panelCount}
                    onChange={(e) => updatePanelCount(e.target.value)}
                  />
                </label>

                <div className="space-y-3">
                  {panels.map((panel, i) => (
                    <div
                      key={i}
                      className="grid grid-cols-1 gap-2 rounded-xl border border-neutral-800 bg-neutral-900/60 p-3 sm:grid-cols-4"
                    >
                      <input
                        className={inputClass}
                        placeholder="Panel name"
                        value={panel.name}
                        onChange={(e) => updatePanel(i, 'name', e.target.value)}
                      />
                      <input
                        className={inputClass}
                        placeholder="Interviewer"
                        value={panel.interviewer}
                        onChange={(e) => updatePanel(i, 'interviewer', e.target.value)}
                      />
                      <input
                        className={inputClass}
                        placeholder="Venue"
                        value={panel.venue}
                        onChange={(e) => updatePanel(i, 'venue', e.target.value)}
                      />
                      <input
                        className={inputClass}
                        placeholder="Meeting link (optional)"
                        value={panel.meetingLink}
                        onChange={(e) => updatePanel(i, 'meetingLink', e.target.value)}
                      />
                    </div>
                  ))}
                </div>
              </div>

              {genError && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {genError}
                </div>
              )}
              {genSuccess && (
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
                  <Check className="h-4 w-4 shrink-0" />
                  {genSuccess}
                </div>
              )}

              <button
                type="button"
                onClick={handleGenerate}
                disabled={generating}
                className="mt-4 flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
              >
                {generating && <Loader2 className="h-4 w-4 animate-spin" />}
                {generating ? 'Generating...' : 'Generate slots'}
              </button>

              {date && (
                <div className="mt-6 border-t border-neutral-800 pt-5">
                  <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
                    Slots for {date}
                  </h3>
                  {slotsLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin text-neutral-500" />
                  ) : Object.keys(slotsByPanel).length === 0 ? (
                    <p className="text-sm text-neutral-500">No slots generated for this date yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {Object.entries(slotsByPanel).map(([panelName, panelSlots]) => (
                        <div
                          key={panelName}
                          className="rounded-xl border border-neutral-800 bg-neutral-900/60 p-3"
                        >
                          <p className="mb-1 text-sm font-medium">{panelName}</p>
                          <p className="mb-2 text-xs text-neutral-500">
                            {panelSlots[0]?.interviewer || 'No interviewer set'}
                            {panelSlots[0]?.venue ? ` · ${panelSlots[0].venue}` : ''}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {panelSlots.map((s) => (
                              <span
                                key={s.id}
                                className={`rounded-full px-2 py-0.5 text-xs ${
                                  s.application_id
                                    ? 'bg-emerald-400/15 text-emerald-300'
                                    : 'bg-neutral-800 text-neutral-300'
                                }`}
                              >
                                {s.slot_time.slice(0, 5)}
                              </span>
                            ))}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function AutoAssign() {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState('')

  const [candidates, setCandidates] = useState([])
  const [selectedIds, setSelectedIds] = useState(new Set())
  const [slots, setSlots] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const [proposal, setProposal] = useState(null)
  const [confirming, setConfirming] = useState(false)
  const [confirmResult, setConfirmResult] = useState(null)

  const loadData = async (d) => {
    if (!d) return
    setLoading(true)
    setLoadError(null)
    setProposal(null)
    setConfirmResult(null)
    try {
      const [candidateList, slotList] = await Promise.all([
        listUnscheduledCandidates(),
        listSlotsForDate(d),
      ])
      setCandidates(candidateList)
      setSelectedIds(
        new Set(
          candidateList
            .filter((c) => DEFAULT_ELIGIBLE_STATUSES.includes(c.status))
            .map((c) => c.id)
        )
      )
      setSlots(slotList.filter((s) => !s.application_id))
    } catch (err) {
      setLoadError(err.message || 'Failed to load candidates and slots.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && date) loadData(date)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, date])

  const toggleCandidate = (id) =>
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })

  const selectedCandidates = useMemo(
    () => candidates.filter((c) => selectedIds.has(c.id)),
    [candidates, selectedIds]
  )

  const handlePreview = () => {
    setConfirmResult(null)
    const result = proposeAssignment(selectedCandidates, slots)
    setProposal(result)
  }

  const handleConfirm = async () => {
    if (!proposal || proposal.assignments.length === 0 || confirming) return
    setConfirming(true)
    try {
      const result = await confirmAssignment(proposal.assignments)
      for (const { candidate, slot } of result.succeededAssignments) {
        await sendCandidateEmail({
          candidateId: candidate.id,
          template: 'interview_scheduled',
          slotId: slot.id,
          dedupeKey: `interview_scheduled:${candidate.id}:${slot.id}:${slot.interview_date}:${slot.slot_time}`,
        }).catch(() => {})
      }
      setConfirmResult(result)
      setProposal(null)
      loadData(date)
    } catch (err) {
      setConfirmResult({ succeeded: 0, failed: proposal.assignments.length, error: err.message })
    } finally {
      setConfirming(false)
    }
  }

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2 font-medium">
          <Users className="h-4 w-4 text-emerald-400" />
          Auto-assign candidates
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-neutral-800 px-5 py-5">
              <label className="mb-4 block max-w-xs">
                <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                  Interview date
                </span>
                <input
                  type="date"
                  className={`${inputClass} w-full`}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              {!date && (
                <p className="text-sm text-neutral-500">
                  Pick a date that already has generated slots (see "Schedule interviews" above).
                </p>
              )}

              {loadError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {loadError}
                </div>
              )}

              {date && loading && <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />}

              {date && !loading && (
                <>
                  <div className="mb-3 flex flex-wrap items-center gap-3 text-xs text-neutral-400">
                    <span>
                      {selectedIds.size} candidate(s) selected · {slots.length} unassigned slot(s)
                      on {date}
                    </span>
                  </div>

                  {candidates.length === 0 ? (
                    <p className="text-sm text-neutral-500">
                      No unscheduled candidates — everyone already has a slot.
                    </p>
                  ) : (
                    <div className="max-h-80 overflow-y-auto rounded-xl border border-neutral-800">
                      {candidates.map((c) => (
                        <label
                          key={c.id}
                          className="flex cursor-pointer items-center gap-3 border-b border-neutral-800/60 px-4 py-2.5 last:border-0 hover:bg-neutral-900/60"
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-emerald-400"
                            checked={selectedIds.has(c.id)}
                            onChange={() => toggleCandidate(c.id)}
                          />
                          <span className="font-mono text-xs text-emerald-400">
                            {c.candidate_id}
                          </span>
                          <span className="text-sm">{c.full_name}</span>
                          <span className="ml-auto text-xs text-neutral-500">{c.status}</span>
                        </label>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handlePreview}
                    disabled={selectedIds.size === 0 || slots.length === 0}
                    className="mt-4 flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
                  >
                    Preview assignment
                  </button>
                </>
              )}

              {proposal && (
                <div className="mt-5 border-t border-neutral-800 pt-5">
                  <h3 className="mb-3 text-xs font-medium uppercase tracking-wide text-neutral-400">
                    Proposed schedule — nothing saved yet
                  </h3>

                  {proposal.assignments.length === 0 ? (
                    <p className="text-sm text-neutral-500">
                      No assignments could be made — check that slots exist for this date.
                    </p>
                  ) : (
                    <div className="max-h-80 overflow-y-auto rounded-xl border border-neutral-800">
                      <table className="w-full text-sm">
                        <thead>
                          <tr className="border-b border-neutral-800 bg-neutral-900/60 text-left text-xs uppercase text-neutral-400">
                            <th className="px-3 py-2">Candidate</th>
                            <th className="px-3 py-2">Panel</th>
                            <th className="px-3 py-2">Time</th>
                            <th className="px-3 py-2">Interviewer</th>
                          </tr>
                        </thead>
                        <tbody>
                          {proposal.assignments.map(({ candidate, slot }) => (
                            <tr
                              key={candidate.id}
                              className="border-b border-neutral-800/60 last:border-0"
                            >
                              <td className="px-3 py-2">
                                <span className="font-mono text-xs text-emerald-400">
                                  {candidate.candidate_id}
                                </span>{' '}
                                {candidate.full_name}
                              </td>
                              <td className="px-3 py-2">{slot.panel}</td>
                              <td className="px-3 py-2">{slot.slot_time.slice(0, 5)}</td>
                              <td className="px-3 py-2 text-neutral-400">
                                {slot.interviewer || '—'}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}

                  {proposal.unassignedCandidates.length > 0 && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-300">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {proposal.unassignedCandidates.length} candidate(s) could not be assigned —
                      not enough unassigned slots on this date.
                    </div>
                  )}

                  {proposal.assignments.length > 0 && (
                    <button
                      type="button"
                      onClick={handleConfirm}
                      disabled={confirming}
                      className="mt-4 flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
                    >
                      {confirming && <Loader2 className="h-4 w-4 animate-spin" />}
                      {confirming
                        ? 'Saving...'
                        : `Confirm and save ${proposal.assignments.length} assignment(s)`}
                    </button>
                  )}
                </div>
              )}

              {confirmResult && (
                <div
                  className={`mt-4 flex items-center gap-2 rounded-xl border px-4 py-3 text-sm ${
                    confirmResult.failed > 0
                      ? 'border-amber-400/30 bg-amber-400/10 text-amber-300'
                      : 'border-emerald-400/30 bg-emerald-400/10 text-emerald-300'
                  }`}
                >
                  {confirmResult.failed > 0 ? (
                    <AlertCircle className="h-4 w-4 shrink-0" />
                  ) : (
                    <Check className="h-4 w-4 shrink-0" />
                  )}
                  Saved {confirmResult.succeeded} assignment(s)
                  {confirmResult.failed > 0 ? `, ${confirmResult.failed} failed.` : '.'}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function ManualEditor() {
  const [open, setOpen] = useState(false)
  const [date, setDate] = useState('')

  const [slots, setSlots] = useState([])
  const [unscheduled, setUnscheduled] = useState([])
  const [loading, setLoading] = useState(false)
  const [loadError, setLoadError] = useState(null)

  const [editingId, setEditingId] = useState(null)
  const [editForm, setEditForm] = useState({ interviewer: '', venue: '', meetingLink: '', slotTime: '' })
  const [assignPick, setAssignPick] = useState({})
  const [rowBusy, setRowBusy] = useState(null)
  const [rowError, setRowError] = useState({})

  const loadData = async (d) => {
    if (!d) return
    setLoading(true)
    setLoadError(null)
    try {
      const [slotList, candidateList] = await Promise.all([
        listSlotsForDateWithCandidates(d),
        listUnscheduledCandidates(),
      ])
      setSlots(slotList)
      setUnscheduled(candidateList)
    } catch (err) {
      setLoadError(err.message || 'Failed to load slots.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (open && date) loadData(date)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, date])

  const startEdit = (slot) => {
    setEditingId(slot.id)
    setEditForm({
      interviewer: slot.interviewer || '',
      venue: slot.venue || '',
      meetingLink: slot.meeting_link || '',
      slotTime: slot.slot_time.slice(0, 5),
    })
    setRowError((e) => ({ ...e, [slot.id]: null }))
  }
  const cancelEdit = () => setEditingId(null)

  const saveEdit = async (slotId) => {
    if (rowBusy) return
    setRowBusy(slotId)
    setRowError((e) => ({ ...e, [slotId]: null }))
    try {
      await updateSlotDetails(slotId, editForm)
      setEditingId(null)
      await loadData(date)
    } catch (err) {
      setRowError((e) => ({ ...e, [slotId]: err.message || 'Failed to save.' }))
    } finally {
      setRowBusy(null)
    }
  }

  const handleAssign = async (slotId) => {
    const candidateId = assignPick[slotId]
    const candidate = unscheduled.find((c) => c.id === candidateId)
    if (!candidate || rowBusy) return
    setRowBusy(slotId)
    setRowError((e) => ({ ...e, [slotId]: null }))
    try {
      await assignCandidateToSlot(candidate, slotId)
      await sendCandidateEmail({
        candidateId: candidate.id,
        template: 'interview_scheduled',
        slotId,
        dedupeKey: `interview_scheduled:${candidate.id}:${slotId}`,
      }).catch(() => {})
      await loadData(date)
    } catch (err) {
      setRowError((e) => ({ ...e, [slotId]: err.message || 'Failed to assign.' }))
    } finally {
      setRowBusy(null)
    }
  }

  const handleUnassign = async (slotId) => {
    if (rowBusy) return
    setRowBusy(slotId)
    setRowError((e) => ({ ...e, [slotId]: null }))
    try {
      await unassignSlot(slotId)
      await loadData(date)
    } catch (err) {
      setRowError((e) => ({ ...e, [slotId]: err.message || 'Failed to unassign.' }))
    } finally {
      setRowBusy(null)
    }
  }

  const handleDelete = async (slotId) => {
    if (rowBusy) return
    setRowBusy(slotId)
    setRowError((e) => ({ ...e, [slotId]: null }))
    try {
      await deleteSlot(slotId)
      await loadData(date)
    } catch (err) {
      setRowError((e) => ({ ...e, [slotId]: err.message || 'Failed to delete.' }))
    } finally {
      setRowBusy(null)
    }
  }

  return (
    <div className="mb-6 overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur-sm">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
      >
        <span className="flex items-center gap-2 font-medium">
          <Pencil className="h-4 w-4 text-emerald-400" />
          Manage &amp; edit slots
        </span>
        <motion.span animate={{ rotate: open ? 180 : 0 }} transition={{ duration: 0.2 }}>
          <ChevronDown className="h-4 w-4" />
        </motion.span>
      </button>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="overflow-hidden"
          >
            <div className="border-t border-neutral-800 px-5 py-5">
              <label className="mb-4 block max-w-xs">
                <span className="mb-1.5 block text-xs font-medium text-neutral-400">
                  Interview date
                </span>
                <input
                  type="date"
                  className={`${inputClass} w-full`}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                />
              </label>

              {!date && (
                <p className="text-sm text-neutral-500">Pick a date to view and edit its slots.</p>
              )}

              {loadError && (
                <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  {loadError}
                </div>
              )}

              {date && loading && <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />}

              {date && !loading && slots.length === 0 && (
                <p className="text-sm text-neutral-500">No slots generated for this date yet.</p>
              )}

              {date && !loading && slots.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-neutral-800">
                  <table className="w-full min-w-[760px] text-sm">
                    <thead>
                      <tr className="border-b border-neutral-800 bg-neutral-900/60 text-left text-xs uppercase text-neutral-400">
                        <th className="px-3 py-2">Panel</th>
                        <th className="px-3 py-2">Time</th>
                        <th className="px-3 py-2">Interviewer</th>
                        <th className="px-3 py-2">Venue</th>
                        <th className="px-3 py-2">Candidate</th>
                        <th className="px-3 py-2">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {slots.map((slot) => {
                        const isEditing = editingId === slot.id
                        const busy = rowBusy === slot.id
                        return (
                          <tr key={slot.id} className="border-b border-neutral-800/60 align-top last:border-0">
                            <td className="px-3 py-2.5">{slot.panel}</td>
                            <td className="px-3 py-2.5">
                              {isEditing ? (
                                <input
                                  type="time"
                                  className={`${inputClass} w-28`}
                                  value={editForm.slotTime}
                                  onChange={(e) => setEditForm((f) => ({ ...f, slotTime: e.target.value }))}
                                />
                              ) : (
                                slot.slot_time.slice(0, 5)
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              {isEditing ? (
                                <input
                                  className={`${inputClass} w-32`}
                                  placeholder="Interviewer"
                                  value={editForm.interviewer}
                                  onChange={(e) => setEditForm((f) => ({ ...f, interviewer: e.target.value }))}
                                />
                              ) : (
                                <span className="text-neutral-400">{slot.interviewer || '—'}</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              {isEditing ? (
                                <input
                                  className={`${inputClass} w-32`}
                                  placeholder="Venue"
                                  value={editForm.venue}
                                  onChange={(e) => setEditForm((f) => ({ ...f, venue: e.target.value }))}
                                />
                              ) : (
                                <span className="text-neutral-400">{slot.venue || '—'}</span>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              {slot.applications ? (
                                <>
                                  <span className="font-mono text-xs text-emerald-400">
                                    {slot.applications.candidate_id}
                                  </span>{' '}
                                  {slot.applications.full_name}
                                </>
                              ) : (
                                <select
                                  className={`${inputClass} w-44`}
                                  value={assignPick[slot.id] || ''}
                                  onChange={(e) =>
                                    setAssignPick((p) => ({ ...p, [slot.id]: e.target.value }))
                                  }
                                >
                                  <option value="">Unassigned</option>
                                  {unscheduled.map((c) => (
                                    <option key={c.id} value={c.id}>
                                      {c.candidate_id} · {c.full_name}
                                    </option>
                                  ))}
                                </select>
                              )}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex flex-wrap items-center gap-2">
                                {isEditing ? (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => saveEdit(slot.id)}
                                      className="rounded-lg p-1.5 text-emerald-400 transition hover:bg-emerald-400/10 disabled:opacity-50"
                                      title="Save"
                                    >
                                      {busy ? (
                                        <Loader2 className="h-4 w-4 animate-spin" />
                                      ) : (
                                        <Check className="h-4 w-4" />
                                      )}
                                    </button>
                                    <button
                                      type="button"
                                      onClick={cancelEdit}
                                      className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800"
                                      title="Cancel"
                                    >
                                      <X className="h-4 w-4" />
                                    </button>
                                  </>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => startEdit(slot)}
                                    className="rounded-lg p-1.5 text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
                                    title="Edit details"
                                  >
                                    <Pencil className="h-4 w-4" />
                                  </button>
                                )}

                                {slot.applications ? (
                                  <button
                                    type="button"
                                    disabled={busy}
                                    onClick={() => handleUnassign(slot.id)}
                                    className="rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-300 transition hover:border-red-400/50 hover:text-red-300 disabled:opacity-50"
                                  >
                                    Unassign
                                  </button>
                                ) : (
                                  <>
                                    <button
                                      type="button"
                                      disabled={busy || !assignPick[slot.id]}
                                      onClick={() => handleAssign(slot.id)}
                                      className="rounded-full border border-emerald-400/40 px-3 py-1 text-xs text-emerald-300 transition hover:bg-emerald-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                                    >
                                      Assign
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy}
                                      onClick={() => handleDelete(slot.id)}
                                      className="rounded-lg p-1.5 text-neutral-500 transition hover:text-red-400 disabled:opacity-50"
                                      title="Delete slot"
                                    >
                                      <Trash2 className="h-4 w-4" />
                                    </button>
                                  </>
                                )}
                              </div>
                              {rowError[slot.id] && (
                                <p className="mt-1.5 max-w-xs text-xs text-red-400">
                                  {rowError[slot.id]}
                                </p>
                              )}
                            </td>
                          </tr>
                        )
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

function StatCard({ icon: Icon, label, value, accent }) {
  return (
    <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-4 backdrop-blur-sm">
      <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-neutral-400">
        <Icon className={`h-4 w-4 ${accent || 'text-emerald-400'}`} />
        {label}
      </div>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
    </div>
  )
}

function InterviewOverview() {
  const [slots, setSlots] = useState([])
  const [unscheduledCount, setUnscheduledCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  const load = () => {
    setLoading(true)
    setError(null)
    Promise.all([listAllSlots(), listUnscheduledCandidates()])
      .then(([slotList, candidates]) => {
        setSlots(slotList)
        setUnscheduledCount(candidates.length)
      })
      .catch((err) => setError(err.message || 'Failed to load interview overview.'))
      .finally(() => setLoading(false))
  }

  useEffect(() => {
    load()
  }, [])

  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  const stats = useMemo(() => {
    const total = slots.length
    const assigned = slots.filter((s) => s.application_id).length
    const unassigned = total - assigned
    const todaysCount = slots.filter((s) => s.interview_date === today && s.application_id).length
    return { total, assigned, unassigned, todaysCount }
  }, [slots, today])

  const rows = useMemo(() => {
    const term = search.trim().toLowerCase()
    return slots.filter((s) => {
      const candidateName = s.applications?.full_name || ''
      const candidateId = s.applications?.candidate_id || ''
      const matchesSearch =
        !term ||
        candidateName.toLowerCase().includes(term) ||
        candidateId.toLowerCase().includes(term) ||
        s.panel.toLowerCase().includes(term) ||
        (s.interviewer || '').toLowerCase().includes(term) ||
        (s.venue || '').toLowerCase().includes(term) ||
        s.interview_date.includes(term)
      const rowStatus = s.application_id ? s.status : 'Unassigned'
      const matchesStatus = statusFilter === 'All' || rowStatus === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [slots, search, statusFilter])

  const exportHeaders = ['Date', 'Time', 'Panel', 'Interviewer', 'Venue', 'Candidate ID', 'Candidate Name', 'Status']
  const exportRows = () =>
    rows.map((s) => [
      s.interview_date,
      s.slot_time.slice(0, 5),
      s.panel,
      s.interviewer || '',
      s.venue || '',
      s.applications?.candidate_id || '',
      s.applications?.full_name || '',
      s.application_id ? s.status : 'Unassigned',
    ])

  const handleExportCSV = () => {
    downloadCSV(`interview-schedule-${today}.csv`, exportHeaders, exportRows())
  }
  const handleExportExcel = () => {
    downloadExcel(`interview-schedule-${today}.xls`, exportHeaders, exportRows())
  }
  const handleExportPDF = () => {
    window.print()
  }

  return (
    <div className="mb-6">
      <div className="print:hidden mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <StatCard icon={CalendarClock} label="Total slots" value={loading ? '—' : stats.total} />
        <StatCard icon={Check} label="Assigned" value={loading ? '—' : stats.assigned} />
        <StatCard
          icon={AlertCircle}
          label="Open slots"
          value={loading ? '—' : stats.unassigned}
          accent="text-amber-400"
        />
        <StatCard
          icon={Users}
          label="Unscheduled candidates"
          value={loading ? '—' : unscheduledCount}
          accent="text-sky-400"
        />
      </div>

      <div className="print:hidden overflow-hidden rounded-2xl border border-neutral-800 bg-neutral-900/40 backdrop-blur-sm">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-800 px-5 py-4">
          <span className="flex items-center gap-2 font-medium">
            <Clock className="h-4 w-4 text-emerald-400" />
            Interview schedule
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
              <input
                className={`${inputClass} w-64 pl-9`}
                placeholder="Search candidate, panel, interviewer..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <select
              className={inputClass}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All statuses</option>
              <option value="Scheduled">Scheduled</option>
              <option value="Completed">Completed</option>
              <option value="Cancelled">Cancelled</option>
              <option value="Unassigned">Unassigned</option>
            </select>
            <button
              type="button"
              onClick={handleExportCSV}
              disabled={rows.length === 0}
              className="flex items-center gap-1.5 rounded-full border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileText className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={rows.length === 0}
              className="flex items-center gap-1.5 rounded-full border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              Export Excel
            </button>
            <button
              type="button"
              onClick={handleExportPDF}
              disabled={rows.length === 0}
              className="flex items-center gap-1.5 rounded-full border border-neutral-700 px-3 py-2 text-xs font-medium text-neutral-300 transition hover:border-emerald-400/50 hover:text-emerald-300 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>
        </div>

        <div className="px-5 py-5">
          {error && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" />
              {error}
            </div>
          )}

          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin text-neutral-500" />
          ) : slots.length === 0 ? (
            <p className="text-sm text-neutral-500">No interview slots generated yet.</p>
          ) : rows.length === 0 ? (
            <p className="text-sm text-neutral-500">No slots match these filters.</p>
          ) : (
            <div className="max-h-[28rem] overflow-auto rounded-xl border border-neutral-800">
              <table className="w-full min-w-[760px] text-sm">
                <thead className="sticky top-0 bg-neutral-900">
                  <tr className="border-b border-neutral-800 text-left text-xs uppercase text-neutral-400">
                    <th className="px-3 py-2">Date</th>
                    <th className="px-3 py-2">Time</th>
                    <th className="px-3 py-2">Panel</th>
                    <th className="px-3 py-2">Interviewer</th>
                    <th className="px-3 py-2">Venue</th>
                    <th className="px-3 py-2">Candidate</th>
                    <th className="px-3 py-2">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id} className="border-b border-neutral-800/60 last:border-0">
                      <td className="px-3 py-2">{s.interview_date}</td>
                      <td className="px-3 py-2">{s.slot_time.slice(0, 5)}</td>
                      <td className="px-3 py-2">{s.panel}</td>
                      <td className="px-3 py-2 text-neutral-400">{s.interviewer || '—'}</td>
                      <td className="px-3 py-2 text-neutral-400">{s.venue || '—'}</td>
                      <td className="px-3 py-2">
                        {s.applications ? (
                          <>
                            <span className="font-mono text-xs text-emerald-400">
                              {s.applications.candidate_id}
                            </span>{' '}
                            {s.applications.full_name}
                          </>
                        ) : (
                          <span className="text-neutral-500">—</span>
                        )}
                      </td>
                      <td className="px-3 py-2">
                        <span
                          className={`rounded-full px-2 py-0.5 text-xs ${
                            !s.application_id
                              ? 'bg-neutral-800 text-neutral-400'
                              : s.status === 'Completed'
                                ? 'bg-emerald-400/15 text-emerald-300'
                                : s.status === 'Cancelled'
                                  ? 'bg-red-400/15 text-red-300'
                                  : 'bg-sky-400/15 text-sky-300'
                          }`}
                        >
                          {s.application_id ? s.status : 'Unassigned'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      <div className="hidden print:block">
        <h1 className="text-lg font-semibold text-black">ALPHA Recruitment 2026 — Interview Schedule</h1>
        <p className="mb-4 text-xs text-neutral-600">Generated {new Date().toLocaleString()}</p>
        <table className="w-full border-collapse text-xs text-black">
          <thead>
            <tr>
              {['Date', 'Time', 'Panel', 'Interviewer', 'Venue', 'Candidate', 'Status'].map((h) => (
                <th key={h} className="border border-neutral-400 bg-neutral-100 px-2 py-1 text-left">
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td className="border border-neutral-400 px-2 py-1">{s.interview_date}</td>
                <td className="border border-neutral-400 px-2 py-1">{s.slot_time.slice(0, 5)}</td>
                <td className="border border-neutral-400 px-2 py-1">{s.panel}</td>
                <td className="border border-neutral-400 px-2 py-1">{s.interviewer || '—'}</td>
                <td className="border border-neutral-400 px-2 py-1">{s.venue || '—'}</td>
                <td className="border border-neutral-400 px-2 py-1">
                  {s.applications
                    ? `${s.applications.candidate_id} · ${s.applications.full_name}`
                    : '—'}
                </td>
                <td className="border border-neutral-400 px-2 py-1">
                  {s.application_id ? s.status : 'Unassigned'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function Interviews() {
  const [searchParams] = useSearchParams()
  const focusCandidate = searchParams.get('candidate')

  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('All')

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    listInterviewCandidates()
      .then((data) => {
        if (!cancelled) setCandidates(data)
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load candidates.')
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const handleSaved = (applicationId, interview) => {
    setCandidates((prev) =>
      prev.map((c) => (c.id === applicationId ? { ...c, interview } : c))
    )
  }

  const visibleCandidates = useMemo(() => {
    const term = search.trim().toLowerCase()
    return candidates.filter((c) => {
      const matchesSearch =
        !term ||
        c.full_name.toLowerCase().includes(term) ||
        c.candidate_id.toLowerCase().includes(term)
      const matchesStatus = statusFilter === 'All' || c.status === statusFilter
      return matchesSearch && matchesStatus
    })
  }, [candidates, search, statusFilter])

  return (
    <main className="min-h-screen bg-neutral-950 px-6 py-8 text-neutral-100 print:bg-white print:px-0 print:py-0">
      <div className="mx-auto max-w-4xl">
        <div className="print:hidden">
          <Link
            to="/admin"
            className="mb-6 inline-flex items-center gap-1 text-sm text-neutral-400 transition hover:text-neutral-100"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to dashboard
          </Link>

          <h1 className="mb-1 text-xl font-semibold tracking-tight">Interview management</h1>
          <p className="mb-6 text-sm text-neutral-400">
            Schedule interviews, enter scores, and record recommendations.
          </p>
        </div>

        <InterviewOverview />

        <div className="print:hidden">
          <SlotScheduler />
          <AutoAssign />
          <ManualEditor />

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
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
                  <input
                    className={`${inputClass} w-56 pl-9`}
                    placeholder="Search name or candidate ID"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
                <select
                  className={inputClass}
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                >
                  <option value="All">All statuses</option>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>

              <motion.div
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
                className="space-y-3"
              >
                {visibleCandidates.map((c) => (
                  <motion.div
                    key={c.id}
                    variants={{
                      hidden: { opacity: 0, y: 10 },
                      show: { opacity: 1, y: 0, transition: { duration: 0.25 } },
                    }}
                  >
                    <InterviewCard
                      candidate={c}
                      defaultOpen={c.id === focusCandidate}
                      onSaved={handleSaved}
                    />
                  </motion.div>
                ))}
                {visibleCandidates.length === 0 && (
                  <p className="py-10 text-center text-neutral-500">
                    No candidates match these filters.
                  </p>
                )}
              </motion.div>
            </>
          )}
        </div>
      </div>
    </main>
  )
}

export default Interviews

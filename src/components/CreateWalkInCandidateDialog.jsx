import { useState } from 'react'
import { AlertCircle, Loader2, UserPlus, X } from 'lucide-react'
import { COURSES, DEPARTMENTS, YEARS } from '../lib/constants'
import { submitApplication } from '../services/applications'

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  college: '',
  course: '',
  year: '',
  linkedin: '',
  departments: [],
  skills: '',
}

const inputClass =
  'w-full rounded-xl border border-neutral-800 bg-neutral-900/70 px-4 py-2.5 text-sm text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20'

function CreateWalkInCandidateDialog({ onClose, onCreated }) {
  const [form, setForm] = useState(initialForm)
  const [error, setError] = useState(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field, value) => setForm((current) => ({ ...current, [field]: value }))

  const toggleDepartment = (department) => {
    setForm((current) => ({
      ...current,
      departments: current.departments.includes(department)
        ? current.departments.filter((item) => item !== department)
        : [...current.departments, department],
    }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError(null)

    if (form.departments.length < 2) {
      setError('Select at least two department preferences.')
      return
    }

    setSubmitting(true)
    try {
      const { candidateId } = await submitApplication(form)
      await onCreated(candidateId)
      onClose()
    } catch (submissionError) {
      setError(submissionError.message || 'Failed to create walk-in candidate.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-black/70 px-4 py-8 backdrop-blur-sm">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="walk-in-dialog-title"
        className="w-full max-w-2xl rounded-2xl border border-neutral-700 bg-neutral-950 p-6 shadow-2xl sm:p-8"
      >
        <div className="mb-6 flex items-start justify-between gap-4">
          <div>
            <div className="mb-2 flex items-center gap-2 text-emerald-300">
              <UserPlus className="h-5 w-5" aria-hidden="true" />
              <span className="text-xs font-semibold uppercase tracking-[0.16em]">Admin entry</span>
            </div>
            <h2 id="walk-in-dialog-title" className="text-xl font-semibold tracking-tight text-neutral-50">
              Create walk-in candidate
            </h2>
            <p className="mt-1 text-sm text-neutral-400">
              Enter the candidate details to add them to the recruitment dashboard.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            aria-label="Close dialog"
            className="rounded-full p-2 text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100 disabled:opacity-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5">
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="block sm:col-span-2">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">Full name *</span>
              <input
                required
                autoFocus
                className={inputClass}
                value={form.fullName}
                onChange={(event) => update('fullName', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">Email *</span>
              <input
                required
                type="email"
                className={inputClass}
                value={form.email}
                onChange={(event) => update('email', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">Phone *</span>
              <input
                required
                type="tel"
                className={inputClass}
                value={form.phone}
                onChange={(event) => update('phone', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">College / institute</span>
              <input
                className={inputClass}
                value={form.college}
                onChange={(event) => update('college', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">LinkedIn</span>
              <input
                type="url"
                placeholder="https://linkedin.com/in/..."
                className={inputClass}
                value={form.linkedin}
                onChange={(event) => update('linkedin', event.target.value)}
              />
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">Course *</span>
              <select
                required
                className={inputClass}
                value={form.course}
                onChange={(event) => update('course', event.target.value)}
              >
                <option value="">Select course</option>
                {COURSES.map((course) => (
                  <option key={course} value={course}>
                    {course}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="mb-1.5 block text-sm font-medium text-neutral-300">Year *</span>
              <select
                required
                className={inputClass}
                value={form.year}
                onChange={(event) => update('year', event.target.value)}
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

          <fieldset>
            <legend className="mb-1.5 text-sm font-medium text-neutral-300">Department preferences *</legend>
            <p className="mb-3 text-xs text-neutral-500">Select at least two departments.</p>
            <div className="grid gap-2 sm:grid-cols-3">
              {DEPARTMENTS.map((department) => {
                const selected = form.departments.includes(department)
                return (
                  <label
                    key={department}
                    className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-3 text-sm transition ${
                      selected
                        ? 'border-emerald-400/60 bg-emerald-400/10 text-neutral-100'
                        : 'border-neutral-800 bg-neutral-900/60 text-neutral-300 hover:border-neutral-700'
                    }`}
                  >
                    <input
                      type="checkbox"
                      className="h-4 w-4 accent-emerald-400"
                      checked={selected}
                      onChange={() => toggleDepartment(department)}
                    />
                    {department}
                  </label>
                )
              })}
            </div>
          </fieldset>

          <label className="block">
            <span className="mb-1.5 block text-sm font-medium text-neutral-300">Skills</span>
            <textarea
              rows={3}
              className={inputClass}
              placeholder="e.g. Excel, Financial Modelling, Public Speaking"
              value={form.skills}
              onChange={(event) => update('skills', event.target.value)}
            />
          </label>

          {error && (
            <div className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
              <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
              {error}
            </div>
          )}

          <div className="flex justify-end gap-3 border-t border-neutral-800 pt-5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-full border border-neutral-700 px-5 py-2.5 text-sm font-medium text-neutral-300 transition hover:border-neutral-500 hover:text-neutral-100 disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2.5 text-sm font-medium text-neutral-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              {submitting ? 'Creating...' : 'Create candidate'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default CreateWalkInCandidateDialog

import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { ChevronLeft, ChevronRight, Loader2, AlertCircle } from 'lucide-react'
import { submitApplication } from '../services/applications'
import { DEPARTMENTS, UNIVERSAL_QUESTIONS, DEPARTMENT_QUESTIONS } from '../lib/constants'

const COURSES = ['B.Com Hons', 'B.Com Programme', 'Eco Hons']

const YEARS = ['1st Year', '2nd Year']

const STEPS = ['Personal Details', 'Departments & Skills', 'Screening Questions', 'Review & Submit']

const initialForm = {
  fullName: '',
  email: '',
  phone: '',
  course: '',
  year: '',
  linkedin: '',
  departments: [],
  skills: '',
  screeningAnswers: {
    marketing: '',
    whyJoin: '',
    ...Object.fromEntries(DEPARTMENTS.map((d) => [d, ''])),
  },
}

function validateStep(step, form) {
  const errors = {}

  if (step === 0) {
    if (!form.fullName.trim()) errors.fullName = 'Full name is required'
    if (!form.email.trim()) errors.email = 'Email is required'
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      errors.email = 'Enter a valid email address'
    if (!form.phone.trim()) errors.phone = 'Phone number is required'
    else if (!/^\+?[0-9\s-]{7,15}$/.test(form.phone))
      errors.phone = 'Enter a valid phone number'
    if (!form.course) errors.course = 'Course is required'
    if (!form.year) errors.year = 'Year is required'
    if (form.linkedin.trim() && !/^https?:\/\/.+/.test(form.linkedin))
      errors.linkedin = 'Enter a valid URL (starting with http:// or https://)'
  }

  if (step === 1) {
    if (form.departments.length === 0) errors.departments = 'Select at least one department'
  }

  if (step === 2) {
    if (!form.screeningAnswers.marketing.trim()) errors.marketing = 'This question is required'
    if (!form.screeningAnswers.whyJoin.trim()) errors.whyJoin = 'This question is required'
    form.departments.forEach((dept) => {
      if (!form.screeningAnswers[dept]?.trim()) errors[dept] = 'This question is required'
    })
  }

  return errors
}

function Field({ label, error, children }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-sm font-medium text-neutral-300">{label}</span>
      {children}
      {error && (
        <span className="mt-1 flex items-center gap-1 text-xs text-red-400">
          <AlertCircle className="h-3.5 w-3.5" />
          {error}
        </span>
      )}
    </label>
  )
}

const inputClass =
  'w-full rounded-xl border border-neutral-800 bg-neutral-900/60 px-4 py-2.5 text-neutral-100 outline-none transition focus:border-emerald-400/60 focus:ring-2 focus:ring-emerald-400/20'

function Apply() {
  const navigate = useNavigate()
  const [step, setStep] = useState(0)
  const [form, setForm] = useState(initialForm)
  const [errors, setErrors] = useState({})
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  const update = (field, value) => setForm((f) => ({ ...f, [field]: value }))
  const updateScreening = (key, value) =>
    setForm((f) => ({ ...f, screeningAnswers: { ...f.screeningAnswers, [key]: value } }))

  const toggleDepartment = (dept) =>
    setForm((f) => ({
      ...f,
      departments: f.departments.includes(dept)
        ? f.departments.filter((d) => d !== dept)
        : [...f.departments, dept],
    }))

  const goNext = () => {
    const stepErrors = validateStep(step, form)
    setErrors(stepErrors)
    if (Object.keys(stepErrors).length === 0) {
      setStep((s) => Math.min(s + 1, STEPS.length - 1))
    }
  }

  const goBack = () => {
    setSubmitError(null)
    setStep((s) => Math.max(s - 1, 0))
  }

  const handleSubmit = async () => {
    const stepErrors = validateStep(2, form)
    if (Object.keys(stepErrors).length > 0) {
      setErrors(stepErrors)
      setStep(2)
      return
    }

    setSubmitting(true)
    setSubmitError(null)
    try {
      const { candidateId } = await submitApplication(form)
      navigate('/application-success', { state: { candidateId } })
    } catch (err) {
      setSubmitError(err.message || 'Something went wrong. Please try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-4 py-10 text-neutral-100">
      <div className="mx-auto w-full max-w-2xl">
        <h1 className="mb-1 text-2xl font-semibold tracking-tight">
          Apply to ALPHA Recruitment <span className="text-emerald-400">2026</span>
        </h1>
        <p className="mb-8 text-sm text-neutral-400">
          Finance &amp; Investment Cell — candidate application
        </p>

        {/* Progress indicator */}
        <div className="mb-8">
          <div className="mb-2 flex justify-between text-xs text-neutral-400 sm:hidden">
            <span className="text-emerald-400">
              Step {step + 1} of {STEPS.length}
            </span>
            <span>{STEPS[step]}</span>
          </div>
          <div className="mb-2 hidden justify-between text-xs text-neutral-400 sm:flex">
            {STEPS.map((label, i) => (
              <span key={label} className={i <= step ? 'text-emerald-400' : ''}>
                {label}
              </span>
            ))}
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-800">
            <motion.div
              className="h-full rounded-full bg-emerald-400"
              initial={false}
              animate={{ width: `${((step + 1) / STEPS.length) * 100}%` }}
              transition={{ type: 'spring', stiffness: 200, damping: 25 }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-neutral-800 bg-neutral-900/40 p-6 backdrop-blur-sm sm:p-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={step}
              initial={{ opacity: 0, x: 16 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -16 }}
              transition={{ duration: 0.2 }}
              className="space-y-5"
            >
              {step === 0 && (
                <>
                  <Field label="Full name" error={errors.fullName}>
                    <input
                      className={inputClass}
                      value={form.fullName}
                      onChange={(e) => update('fullName', e.target.value)}
                    />
                  </Field>
                  <Field label="Email" error={errors.email}>
                    <input
                      type="email"
                      className={inputClass}
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                    />
                  </Field>
                  <Field label="Phone" error={errors.phone}>
                    <input
                      type="tel"
                      className={inputClass}
                      value={form.phone}
                      onChange={(e) => update('phone', e.target.value)}
                    />
                  </Field>
                  <div className="grid grid-cols-2 gap-4">
                    <Field label="Course" error={errors.course}>
                      <select
                        className={inputClass}
                        value={form.course}
                        onChange={(e) => update('course', e.target.value)}
                      >
                        <option value="">Select course</option>
                        {COURSES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                    </Field>
                    <Field label="Year" error={errors.year}>
                      <select
                        className={inputClass}
                        value={form.year}
                        onChange={(e) => update('year', e.target.value)}
                      >
                        <option value="">Select year</option>
                        {YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>
                  <Field label="LinkedIn (optional)" error={errors.linkedin}>
                    <input
                      className={inputClass}
                      placeholder="https://linkedin.com/in/..."
                      value={form.linkedin}
                      onChange={(e) => update('linkedin', e.target.value)}
                    />
                  </Field>
                </>
              )}

              {step === 1 && (
                <>
                  <div>
                    <span className="mb-1.5 block text-sm font-medium text-neutral-300">
                      Departments
                    </span>
                    <p className="mb-3 text-xs text-neutral-500">
                      Select one or both. Marketing is compulsory for every member, so it isn't
                      listed here — you'll still answer a Marketing question next.
                    </p>
                    <div className="space-y-2">
                      {DEPARTMENTS.map((dept) => (
                        <label
                          key={dept}
                          className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 transition ${
                            form.departments.includes(dept)
                              ? 'border-emerald-400/60 bg-emerald-400/10'
                              : 'border-neutral-800 bg-neutral-900/60 hover:border-neutral-700'
                          }`}
                        >
                          <input
                            type="checkbox"
                            className="h-4 w-4 accent-emerald-400"
                            checked={form.departments.includes(dept)}
                            onChange={() => toggleDepartment(dept)}
                          />
                          <span className="text-sm text-neutral-100">{dept}</span>
                        </label>
                      ))}
                    </div>
                    {errors.departments && (
                      <span className="mt-1.5 flex items-center gap-1 text-xs text-red-400">
                        <AlertCircle className="h-3.5 w-3.5" />
                        {errors.departments}
                      </span>
                    )}
                  </div>
                  <Field label="Skills (optional)">
                    <textarea
                      className={inputClass}
                      rows={3}
                      placeholder="e.g. Excel, Financial Modelling, Public Speaking"
                      value={form.skills}
                      onChange={(e) => update('skills', e.target.value)}
                    />
                  </Field>
                </>
              )}

              {step === 2 && (
                <>
                  <Field label={UNIVERSAL_QUESTIONS.whyJoin} error={errors.whyJoin}>
                    <textarea
                      className={inputClass}
                      rows={3}
                      value={form.screeningAnswers.whyJoin}
                      onChange={(e) => updateScreening('whyJoin', e.target.value)}
                    />
                  </Field>
                  <Field label={`Marketing: ${UNIVERSAL_QUESTIONS.marketing}`} error={errors.marketing}>
                    <textarea
                      className={inputClass}
                      rows={3}
                      value={form.screeningAnswers.marketing}
                      onChange={(e) => updateScreening('marketing', e.target.value)}
                    />
                  </Field>
                  {form.departments.map((dept) => (
                    <Field key={dept} label={`${dept}: ${DEPARTMENT_QUESTIONS[dept]}`} error={errors[dept]}>
                      <textarea
                        className={inputClass}
                        rows={3}
                        value={form.screeningAnswers[dept]}
                        onChange={(e) => updateScreening(dept, e.target.value)}
                      />
                    </Field>
                  ))}
                </>
              )}

              {step === 3 && (
                <div className="space-y-4 text-sm">
                  <ReviewRow label="Name" value={form.fullName} />
                  <ReviewRow label="Email" value={form.email} />
                  <ReviewRow label="Phone" value={form.phone} />
                  <ReviewRow label="Course" value={`${form.course}, ${form.year}`} />
                  {form.linkedin && <ReviewRow label="LinkedIn" value={form.linkedin} />}
                  <ReviewRow label="Departments" value={form.departments.join(', ')} />
                  {form.skills && <ReviewRow label="Skills" value={form.skills} />}
                  <p className="pt-2 text-neutral-400">
                    Screening question answers are included and won't be shown again — go back to
                    edit them if needed.
                  </p>

                  {submitError && (
                    <div className="flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-red-300">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {submitError}
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </AnimatePresence>

          <div className="mt-8 flex items-center justify-between">
            <button
              type="button"
              onClick={goBack}
              disabled={step === 0 || submitting}
              className="flex items-center gap-1 rounded-full px-4 py-2 text-sm font-medium text-neutral-400 transition hover:text-neutral-100 disabled:cursor-not-allowed disabled:opacity-0"
            >
              <ChevronLeft className="h-4 w-4" />
              Back
            </button>

            {step < STEPS.length - 1 ? (
              <button
                type="button"
                onClick={goNext}
                className="flex items-center gap-1 rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)]"
              >
                Next
                <ChevronRight className="h-4 w-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSubmit}
                disabled={submitting}
                className="flex items-center gap-2 rounded-full bg-emerald-400 px-6 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_0_20px_rgba(52,211,153,0.3)] transition hover:bg-emerald-300 hover:shadow-[0_0_28px_rgba(52,211,153,0.45)] disabled:cursor-not-allowed disabled:opacity-60 disabled:shadow-none"
              >
                {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
                {submitting ? 'Submitting...' : 'Submit application'}
              </button>
            )}
          </div>
        </div>
      </div>
    </main>
  )
}

function ReviewRow({ label, value }) {
  return (
    <div className="flex justify-between gap-4 border-b border-neutral-800 pb-2">
      <span className="text-neutral-400">{label}</span>
      <span className="text-right text-neutral-100">{value}</span>
    </div>
  )
}

export default Apply

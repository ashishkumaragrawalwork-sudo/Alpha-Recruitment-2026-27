import { useMemo, useState } from 'react'
import { AlertCircle, Check, Loader2, X } from 'lucide-react'
import { EMAIL_TEMPLATE_OPTIONS, buildEmailPreview, getEmailSubject } from '../lib/emailTemplates'
import { sendCandidateEmail } from '../services/email'

function SendEmailDialog({ candidate, onClose }) {
  const [template, setTemplate] = useState('application_received')
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)
  const [sent, setSent] = useState(false)

  const preview = useMemo(() => buildEmailPreview(candidate, template), [candidate, template])

  const handleSend = async () => {
    if (!confirming) {
      setConfirming(true)
      return
    }

    setSending(true)
    setError(null)
    try {
      await sendCandidateEmail({ candidateId: candidate.id, template })
      setSent(true)
    } catch (err) {
      setError(err.message || 'Unable to send email.')
      setConfirming(false)
    } finally {
      setSending(false)
    }
  }

  if (sent) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 backdrop-blur-sm">
        <div className="w-full max-w-lg rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-neutral-100 shadow-2xl">
          <div className="flex items-center gap-3 text-emerald-300">
            <Check className="h-5 w-5" />
            <h2 className="text-lg font-semibold">Email sent successfully</h2>
          </div>
          <p className="mt-3 text-sm text-neutral-400">The email was sent to {candidate.email}.</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950"
          >
            Done
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm">
      <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-neutral-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Send Email</h2>
            <p className="mt-1 text-sm text-neutral-400">Send a templated message to this candidate.</p>
          </div>
          <button type="button" onClick={onClose} className="text-neutral-400 hover:text-neutral-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-500">Candidate</p>
            <p className="mt-1 text-sm">{candidate.full_name}</p>
          </div>
          <div>
            <p className="text-xs uppercase tracking-wide text-neutral-500">Email</p>
            <p className="mt-1 break-all text-sm">{candidate.email || 'No email address'}</p>
          </div>
        </div>

        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-medium text-neutral-300">Template</span>
          <select
            className="w-full rounded-xl border border-neutral-800 bg-neutral-950/60 px-4 py-2.5 text-sm text-neutral-100 outline-none focus:border-emerald-400/60"
            value={template}
            onChange={(event) => {
              setTemplate(event.target.value)
              setConfirming(false)
              setError(null)
            }}
          >
            {EMAIL_TEMPLATE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </label>

        <div className="mt-5 rounded-xl border border-neutral-800 bg-neutral-950/60 p-4">
          <p className="text-xs uppercase tracking-wide text-neutral-500">Preview</p>
          <p className="mt-3 text-sm font-medium text-neutral-200">Subject: {getEmailSubject(template)}</p>
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-6 text-neutral-300">{preview}</pre>
        </div>

        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {error}
          </div>
        )}

        {confirming && !error && (
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-200">
            Confirm sending this email to {candidate.email}.
          </p>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={sending}
            className="rounded-full border border-neutral-700 px-5 py-2 text-sm text-neutral-200 hover:border-neutral-500 disabled:opacity-60"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSend}
            disabled={sending || !candidate.email}
            className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending && <Loader2 className="h-4 w-4 animate-spin" />}
            {sending ? 'Sending...' : confirming ? 'Confirm & Send' : 'Send Email'}
          </button>
        </div>
      </div>
    </div>
  )
}

export default SendEmailDialog

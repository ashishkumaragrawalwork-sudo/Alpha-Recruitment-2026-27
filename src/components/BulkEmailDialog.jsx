import { useMemo, useState } from 'react'
import { AlertCircle, Check, Loader2, X } from 'lucide-react'
import { EMAIL_TEMPLATE_OPTIONS, buildEmailPreview, getEmailSubject } from '../lib/emailTemplates'
import { sendCandidateEmail } from '../services/email'

function BulkEmailDialog({ candidates, onClose }) {
  const [template, setTemplate] = useState('shortlisted')
  const [confirming, setConfirming] = useState(false)
  const [sending, setSending] = useState(false)
  const [progress, setProgress] = useState({ done: 0, sent: 0, failed: 0 })
  const [error, setError] = useState(null)

  const preview = useMemo(
    () => (candidates[0] ? buildEmailPreview(candidates[0], template) : ''),
    [candidates, template]
  )

  const handleSend = async () => {
    if (!confirming) {
      setConfirming(true)
      return
    }

    setSending(true)
    setError(null)
    let sent = 0
    let failed = 0
    for (let index = 0; index < candidates.length; index += 1) {
      const candidate = candidates[index]
      try {
        if (!candidate.email) throw new Error('Candidate has no email address.')
        await sendCandidateEmail({ candidateId: candidate.id, template })
        sent += 1
      } catch {
        failed += 1
      }
      setProgress({ done: index + 1, sent, failed })
    }
    setSending(false)
  }

  const complete = !sending && progress.done === candidates.length && progress.done > 0

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 px-4 py-6 backdrop-blur-sm">
      <div className="max-h-full w-full max-w-2xl overflow-y-auto rounded-2xl border border-neutral-800 bg-neutral-900 p-6 text-neutral-100 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-semibold">Send to selected candidates</h2>
            <p className="mt-1 text-sm text-neutral-400">{candidates.length} candidate(s) selected.</p>
          </div>
          <button type="button" onClick={onClose} disabled={sending} className="text-neutral-400 hover:text-neutral-100" aria-label="Close">
            <X className="h-5 w-5" />
          </button>
        </div>

        <label className="mt-5 block">
          <span className="mb-1.5 block text-sm font-medium text-neutral-300">Template</span>
          <select
            className="w-full rounded-xl border border-neutral-800 bg-neutral-950/60 px-4 py-2.5 text-sm text-neutral-100 outline-none focus:border-emerald-400/60"
            value={template}
            disabled={sending}
            onChange={(event) => {
              setTemplate(event.target.value)
              setConfirming(false)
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
          <p className="text-xs uppercase tracking-wide text-neutral-500">Preview for first selected candidate</p>
          <p className="mt-3 text-sm font-medium text-neutral-200">Subject: {getEmailSubject(template)}</p>
          <pre className="mt-4 whitespace-pre-wrap font-sans text-sm leading-6 text-neutral-300">{preview}</pre>
        </div>

        {sending && (
          <p className="mt-4 text-sm text-neutral-300">
            Sending {progress.done} / {candidates.length} · {progress.sent} sent · {progress.failed} failed
          </p>
        )}
        {complete && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-300">
            <Check className="h-4 w-4" />
            Email sending complete: {progress.sent} successful, {progress.failed} failed.
          </div>
        )}
        {error && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-400/30 bg-red-400/10 px-4 py-3 text-sm text-red-300">
            <AlertCircle className="h-4 w-4" />
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button type="button" onClick={onClose} disabled={sending} className="rounded-full border border-neutral-700 px-5 py-2 text-sm text-neutral-200 hover:border-neutral-500 disabled:opacity-60">
            {complete ? 'Close' : 'Cancel'}
          </button>
          {!complete && (
            <button
              type="button"
              onClick={handleSend}
              disabled={sending || candidates.length === 0}
              className="flex items-center gap-2 rounded-full bg-emerald-400 px-5 py-2 text-sm font-medium text-neutral-950 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {sending && <Loader2 className="h-4 w-4 animate-spin" />}
              {sending ? 'Sending...' : confirming ? 'Confirm & Send' : 'Send to Selected'}
            </button>
          )}
        </div>
      </div>
    </div>
  )
}

export default BulkEmailDialog

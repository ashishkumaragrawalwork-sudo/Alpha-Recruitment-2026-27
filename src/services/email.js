import { supabase } from '../lib/supabase'

async function safeFunctionError(error) {
  if (error?.context?.json) {
    try {
      const body = await error.context.json()
      if (body?.error) return body.error
    } catch {
      // Fall through to a safe generic message.
    }
  }
  return 'Unable to send email.'
}

export async function sendCandidateEmail({ candidateId, template, dedupeKey = null, slotId = null }) {
  const { data, error } = await supabase.functions.invoke('send-email', {
    body: {
      candidate_id: candidateId,
      template,
      ...(dedupeKey ? { dedupe_key: dedupeKey } : {}),
      ...(slotId ? { slot_id: slotId } : {}),
    },
  })

  if (error) throw new Error(await safeFunctionError(error))
  if (!data?.ok) throw new Error(data?.error || 'Unable to send email.')
  return data
}

import { supabase } from '../lib/supabase'

/**
 * Looks up a candidate's application status via the get_application_status
 * RPC — the only public read path into applications/interview_slots.
 * Returns null if the candidate ID and email don't match a record.
 */
export async function getApplicationStatus(candidateId, email) {
  const { data, error } = await supabase.rpc('get_application_status', {
    p_candidate_id: candidateId,
    p_email: email,
  })

  if (error) throw error
  return data?.[0] || null
}

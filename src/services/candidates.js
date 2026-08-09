import { supabase } from '../lib/supabase'

/**
 * Lists all candidate applications for the admin dashboard.
 * Requires an authenticated (admin) session — RLS blocks anon reads entirely.
 */
export async function listCandidates() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, full_name, department_pref_1, department_pref_2, status, created_at, interviews(score)'
    )
    .order('created_at', { ascending: false })

  if (error) throw error
  // interviews.application_id is unique, so PostgREST embeds it as a to-one
  // object rather than an array.
  return data.map((c) => ({ ...c, interview_score: c.interviews?.score ?? null }))
}

/**
 * Fetches the complete application record for a single candidate,
 * including their interview record (if any).
 */
export async function getCandidate(id) {
  const { data, error } = await supabase
    .from('applications')
    .select(
      '*, interviews(id, interview_date, interview_time, interviewer, score, comments, recommendation)'
    )
    .eq('id', id)
    .single()

  if (error) throw error
  return { ...data, interview: data.interviews || null }
}

/**
 * Updates a candidate's status. The applications table only grants
 * authenticated UPDATE on the status column, so this is the only
 * field admins can change from here.
 */
export async function updateCandidateStatus(id, status) {
  const { data, error } = await supabase
    .from('applications')
    .update({ status })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

import { supabase } from '../lib/supabase'

/**
 * Lists all candidate applications for the admin dashboard.
 * Requires an authenticated (admin) session — RLS blocks anon reads entirely.
 */
export async function listCandidates() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, full_name, department_pref_1, department_pref_2, department_pref_3, status, screening_score, created_at, interviews(score), interview_slots(interview_date, slot_time, panel)'
    )
    .order('created_at', { ascending: false })

  if (error) throw error
  // interviews.application_id is unique, so PostgREST embeds it as a to-one
  // object rather than an array. interview_slots.application_id has no
  // unique constraint, so it's embedded as an array — a candidate is only
  // ever assigned to one slot in practice, so we take the first.
  return data.map((c) => ({
    ...c,
    interview_score: c.interviews?.score ?? null,
    slot: c.interview_slots?.[0] ?? null,
  }))
}

/**
 * Fetches the complete candidate, interview, and slot records for the
 * authenticated admin export. This stays separate from the lightweight
 * dashboard query so the normal dashboard load does not change.
 */
export async function listCandidatesForExport() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      '*, interviews(id, interview_date, interview_time, interviewer, score, communication_score, analytical_thinking_score, creativity_score, department_knowledge_score, problem_solving_score, motivation_score, comments, recommendation), interview_slots(id, interview_date, slot_time, panel, venue, meeting_link)'
    )
    .order('created_at', { ascending: false })

  if (error) throw error
  return data.map((candidate) => ({
    ...candidate,
    interview: candidate.interviews || null,
    slot: candidate.interview_slots?.[0] ?? null,
  }))
}

/**
 * Fetches the complete application record for a single candidate,
 * including their interview record (if any) and assigned slot (if any).
 */
export async function getCandidate(id) {
  const { data, error } = await supabase
    .from('applications')
    .select(
      '*, interviews(id, interview_date, interview_time, interviewer, score, communication_score, analytical_thinking_score, creativity_score, department_knowledge_score, problem_solving_score, motivation_score, comments, recommendation), interview_slots(id, interview_date, slot_time, panel, venue, meeting_link)'
    )
    .eq('id', id)
    .single()

  if (error) throw error
  return {
    ...data,
    interview: data.interviews || null,
    slot: data.interview_slots?.[0] ?? null,
  }
}

/**
 * Updates a candidate's status. The applications table only grants
 * authenticated UPDATE on the status and screening_score columns, so
 * those are the only fields admins can change from here.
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

/**
 * Updates a candidate's manually entered application/screening score (0-100).
 */
export async function updateScreeningScore(id, screeningScore) {
  const { data, error } = await supabase
    .from('applications')
    .update({ screening_score: screeningScore })
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return data
}

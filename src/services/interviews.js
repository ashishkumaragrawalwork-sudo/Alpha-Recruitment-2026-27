import { supabase } from '../lib/supabase'

/**
 * Lists all candidates alongside their interview record (if any), for the
 * interview management page.
 */
export async function listInterviewCandidates() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, full_name, department_pref_1, department_pref_2, status, created_at, interviews(id, interview_date, interview_time, interviewer, score, comments, recommendation)'
    )
    .order('created_at', { ascending: false })

  if (error) throw error
  // interviews.application_id is unique, so PostgREST embeds it as a to-one
  // object rather than an array.
  return data.map((c) => ({ ...c, interview: c.interviews || null }))
}

/**
 * Creates or updates the interview record for a candidate.
 */
export async function saveInterview(applicationId, existingInterviewId, fields) {
  const payload = {
    application_id: applicationId,
    interview_date: fields.interviewDate || null,
    interview_time: fields.interviewTime || null,
    interviewer: fields.interviewer || null,
    score: fields.score === '' || fields.score === null ? null : Number(fields.score),
    comments: fields.comments || null,
    recommendation: fields.recommendation || null,
  }

  const query = existingInterviewId
    ? supabase.from('interviews').update(payload).eq('id', existingInterviewId)
    : supabase.from('interviews').insert(payload)

  const { data, error } = await query.select().single()
  if (error) throw error
  return data
}

import { supabase } from '../lib/supabase'
import { INTERVIEW_CRITERIA } from '../lib/scoring'

/**
 * Lists all candidates alongside their interview record (if any), for the
 * interview management page.
 */
export async function listInterviewCandidates() {
  const { data, error } = await supabase
    .from('applications')
    .select(
      'id, candidate_id, full_name, department_pref_1, department_pref_2, department_pref_3, status, created_at, interviews(id, interview_date, interview_time, interviewer, score, communication_score, analytical_thinking_score, creativity_score, department_knowledge_score, problem_solving_score, motivation_score, comments, recommendation)'
    )
    .order('created_at', { ascending: false })

  if (error) throw error
  // interviews.application_id is unique, so PostgREST embeds it as a to-one
  // object rather than an array.
  return data.map((c) => ({ ...c, interview: c.interviews || null }))
}

/**
 * Creates or updates the interview record for a candidate, including the
 * six manual scoring criteria. `score` is never sent — it's a generated
 * column (sum of the six criteria), computed by the database.
 */
export async function saveInterview(applicationId, existingInterviewId, fields) {
  const toScore = (v) => (v === '' || v === null || v === undefined ? null : Number(v))

  const criteriaPayload = {}
  for (const { key, field, label } of INTERVIEW_CRITERIA) {
    const value = toScore(fields[field])
    if (value !== null && (Number.isNaN(value) || value < 0 || value > 10)) {
      throw new Error(`${label} score must be between 0 and 10.`)
    }
    criteriaPayload[key] = value
  }

  const payload = {
    application_id: applicationId,
    interview_date: fields.interviewDate || null,
    interview_time: fields.interviewTime || null,
    interviewer: fields.interviewer || null,
    ...criteriaPayload,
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

import { supabase } from '../lib/supabase'
import { DEPARTMENTS } from '../lib/constants'

/**
 * Submits a candidate application via the submit_application RPC.
 * The RPC is the only public write path into the applications table —
 * it returns the database-generated candidate_id (e.g. "ALPHA26-0001").
 */
export async function submitApplication({
  fullName,
  email,
  phone,
  course,
  year,
  linkedin,
  departments, // array containing at least two department names
  skills,
  screeningAnswers, // { whyJoin, 'Data and Research', Digital }
}) {
  // Order deterministically (not by click order) so department_pref_1/2/3 stay stable.
  const orderedDepartments = DEPARTMENTS.filter((d) => departments?.includes(d))
  if (orderedDepartments.length < 2) {
    throw new Error('At least two departments must be selected.')
  }

  const { data, error } = await supabase.rpc('submit_application', {
    p_full_name: fullName,
    p_email: email,
    p_phone: phone,
    p_college: null,
    p_course: course,
    p_year: year,
    p_linkedin: linkedin || null,
    p_department_pref_1: orderedDepartments[0] || null,
    p_department_pref_2: orderedDepartments[1] || null,
    p_department_pref_3: orderedDepartments[2] || null,
    p_skills: skills || null,
    // Kept null for compatibility with the existing RPC; the old universal
    // marketing answer is no longer collected by the application form.
    p_screening_answer_1: null,
    p_screening_answer_2: screeningAnswers?.whyJoin || null,
    p_screening_answer_3: screeningAnswers?.['Data and Research'] || null,
    p_screening_answer_4: screeningAnswers?.Digital || null,
    p_screening_answer_5: null,
  })

  if (error) {
    throw error
  }

  return { candidateId: data }
}

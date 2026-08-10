export const SCORE_WEIGHTS = {
  application: 0.2,
  interview: 0.8,
}

// Manual interview score is a sum of six 0-10 criteria (see INTERVIEW_CRITERIA).
export const INTERVIEW_SCORE_MAX = 60

// `key` matches the interviews table column; `field` is the camelCase form
// field name used by the interview-scoring form and saveInterview().
export const INTERVIEW_CRITERIA = [
  { key: 'communication_score', field: 'communicationScore', label: 'Communication' },
  { key: 'analytical_thinking_score', field: 'analyticalThinkingScore', label: 'Analytical Thinking' },
  { key: 'creativity_score', field: 'creativityScore', label: 'Creativity' },
  { key: 'department_knowledge_score', field: 'departmentKnowledgeScore', label: 'Department Knowledge' },
  { key: 'problem_solving_score', field: 'problemSolvingScore', label: 'Problem Solving' },
  { key: 'motivation_score', field: 'motivationScore', label: 'Motivation' },
]

/**
 * Final score on a 0-100 scale (application/screening 20% + interview 80%,
 * with the /60 interview total normalized to /100 first). Falls back to the
 * interview score alone when there's no application/screening score yet —
 * never fabricates a value from a missing input.
 */
export function calculateFinalScore({ applicationScore, interviewScore }) {
  if (interviewScore == null) return null

  const interviewPercent = (interviewScore / INTERVIEW_SCORE_MAX) * 100
  if (applicationScore == null) return interviewPercent

  return (
    applicationScore * SCORE_WEIGHTS.application + interviewPercent * SCORE_WEIGHTS.interview
  )
}

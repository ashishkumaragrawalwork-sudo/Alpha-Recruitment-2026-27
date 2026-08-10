// Application/screening score is entered directly on its own 0-20 scale
// (already its full weight — added as-is, not multiplied by a fraction).
export const SCREENING_SCORE_MAX = 20

// Manual interview score is a sum of six 0-10 criteria (see INTERVIEW_CRITERIA),
// normalized from /60 to an 80-point contribution.
export const INTERVIEW_SCORE_MAX = 60
const INTERVIEW_CONTRIBUTION_MAX = 100 - SCREENING_SCORE_MAX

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
 * Final score on a 0-100 scale: application/screening score (0-20, added
 * directly) + interview score (/60, normalized to an 80-point contribution).
 * Falls back to the interview score alone, scaled to /100, when there's no
 * application/screening score yet — never fabricates a value from a missing
 * input.
 */
export function calculateFinalScore({ applicationScore, interviewScore }) {
  if (interviewScore == null) return null

  const interviewContribution = (interviewScore / INTERVIEW_SCORE_MAX) * INTERVIEW_CONTRIBUTION_MAX
  if (applicationScore == null) return (interviewScore / INTERVIEW_SCORE_MAX) * 100

  return applicationScore + interviewContribution
}

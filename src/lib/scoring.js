export const SCORE_WEIGHTS = {
  application: 0.2,
  ai: 0.3,
  interview: 0.5,
}

/**
 * Weighted final score (application 20% + AI screening 30% + interview 50%).
 * Returns null if any input is missing — never fabricates a partial score
 * from whichever inputs happen to exist.
 */
export function calculateFinalScore({ applicationScore, aiScore, interviewScore }) {
  if (applicationScore == null || aiScore == null || interviewScore == null) return null

  return (
    applicationScore * SCORE_WEIGHTS.application +
    aiScore * SCORE_WEIGHTS.ai +
    interviewScore * SCORE_WEIGHTS.interview
  )
}

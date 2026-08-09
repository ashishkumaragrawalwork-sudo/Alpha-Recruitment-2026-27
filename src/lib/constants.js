// Departments applicants choose from (multi-select — a candidate can pick
// either or both). Marketing is compulsory for every member, not a choice,
// so it isn't listed here — its screening question is asked of everyone.
export const DEPARTMENTS = ['Data and Research', 'Digital']

// Screening questions asked of every candidate regardless of department.
export const UNIVERSAL_QUESTIONS = {
  marketing:
    'Suppose ALPHA is organizing a finance event but registrations are very low. What 3 things would you do to increase registrations?',
  whyJoin:
    'Why do you want to join ALPHA, and what do you hope to contribute or learn through the experience?',
}

// Extra screening question(s) asked only when the matching department is
// selected. A candidate who selects both departments answers both.
export const DEPARTMENT_QUESTIONS = {
  'Data and Research':
    'Pick any finance/business topic you find interesting and explain it in a way that would make a college read about it.',
  Digital:
    "If you were responsible for improving ALPHA's Instagram presence, what would you change in the first 30 days and why?",
}

export const STATUSES = [
  'Applied',
  'Under Review',
  'Shortlisted',
  'Interview',
  'Selected',
  'Waitlisted',
  'Rejected',
]

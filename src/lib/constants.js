// Departments applicants choose from. Each candidate must choose at least two.
export const DEPARTMENTS = ['Data and Research', 'Digital', 'Marketing and PR']

// Screening questions asked of every candidate regardless of department.
export const UNIVERSAL_QUESTIONS = {
  whyJoin:
    'Why do you want to join ALPHA, and what do you hope to contribute or learn through the experience?',
}

// Extra screening question(s) asked only when the matching department is
// selected. A candidate answers the matching questions for selected departments.
export const DEPARTMENT_QUESTIONS = {
  'Data and Research':
    'Pick any finance/business topic you find interesting and explain it in a way that would make a college read about it.',
  Digital:
    "If you were responsible for improving ALPHA's Instagram presence, what would you change in the first 30 days and why?",
}

export const STATUSES = ['Applied', 'Interview', 'Selected', 'Waitlisted', 'Rejected']

export const EMAIL_TEMPLATE_OPTIONS = [
  { value: 'application_received', label: 'Application Received' },
  { value: 'shortlisted', label: 'Shortlisted' },
  { value: 'interview_scheduled', label: 'Interview Scheduled' },
  { value: 'interview_reminder', label: 'Interview Reminder' },
  { value: 'selected', label: 'Selected' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'waitlisted', label: 'Waitlisted' },
]

const SUBJECTS = {
  application_received: 'Application Received — ALPHA Recruitment 2026',
  shortlisted: 'Congratulations! You Have Been Shortlisted — ALPHA Recruitment 2026',
  interview_scheduled: 'Interview Scheduled — ALPHA Recruitment 2026',
  interview_reminder: 'Interview Reminder — ALPHA Recruitment 2026',
  selected: 'Congratulations! — ALPHA Recruitment 2026',
  rejected: 'ALPHA Recruitment 2026 — Application Update',
  waitlisted: 'ALPHA Recruitment 2026 — Application Update',
}

function formatDate(date) {
  if (!date) return '—'
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? '—'
    : parsed.toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' })
}

function formatTime(time) {
  if (!time) return '—'
  const [hours, minutes] = time.slice(0, 5).split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return '—'
  const parsed = new Date(2000, 0, 1, hours, minutes)
  return parsed.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
}

function details(candidate) {
  const slot = candidate.slot
  return {
    candidateName: candidate.full_name || 'Candidate',
    applicationId: candidate.candidate_id || '—',
    date: formatDate(slot?.interview_date),
    time: formatTime(slot?.slot_time),
    venue: slot?.venue || slot?.meeting_link || '—',
    type: slot?.meeting_link ? 'Online' : slot ? 'Offline' : '—',
    department: [candidate.department_pref_1, candidate.department_pref_2, candidate.department_pref_3]
      .filter(Boolean)
      .join(', ') || '—',
  }
}

export function getEmailSubject(template) {
  return SUBJECTS[template] || 'ALPHA Recruitment 2026'
}

export function buildEmailPreview(candidate, template) {
  const { candidateName, applicationId, date, time, venue, type, department } = details(candidate)
  const lines = [`Hello ${candidateName},`, '']

  switch (template) {
    case 'application_received':
      lines.push('Your application for ALPHA Recruitment 2026 has been received successfully.', '', `Application ID: ${applicationId}`, '', 'Please keep this ID for future status updates.')
      break
    case 'shortlisted':
      lines.push('Congratulations! Your application has been shortlisted for the next stage of ALPHA Recruitment 2026.', '', 'Our team will share the next steps with you shortly.')
      break
    case 'interview_scheduled':
      lines.push('Your interview for ALPHA Recruitment 2026 has been scheduled.', '', `Date: ${date}`, `Time: ${time}`, `Venue: ${venue}`, `Interview type: ${type}`)
      break
    case 'interview_reminder':
      lines.push('This is a reminder about your upcoming ALPHA Recruitment 2026 interview.', '', `Date: ${date}`, `Time: ${time}`, `Venue: ${venue}`, `Interview type: ${type}`)
      break
    case 'selected':
      lines.push(`Congratulations! You have been selected for ALPHA Recruitment 2026${department === '—' ? '.' : ` for ${department}.`}`, '', 'Our team will share the next steps with you shortly.')
      break
    case 'rejected':
      lines.push('Thank you for your interest in ALPHA Recruitment 2026 and for the time you invested in the process. After careful consideration, we will not be moving forward with your application at this time.', '', 'We wish you every success in your future endeavours.')
      break
    case 'waitlisted':
      lines.push('Thank you for your interest in ALPHA Recruitment 2026. Your application is currently on our waitlist.', '', 'We will contact you if a suitable opportunity becomes available.')
      break
    default:
      lines.push('This is an update regarding your ALPHA Recruitment 2026 application.')
  }

  lines.push('', 'Regards,', 'ALPHA Finance & Investment Cell')
  return lines.join('\n')
}

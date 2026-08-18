export const EMAIL_TEMPLATES = [
  'application_received',
  'shortlisted',
  'interview_scheduled',
  'interview_reminder',
  'selected',
  'rejected',
  'waitlisted',
] as const

export type EmailTemplate = (typeof EMAIL_TEMPLATES)[number]

type EmailVariables = Record<string, string | null | undefined>

const SUBJECTS: Record<EmailTemplate, string> = {
  application_received: 'Application Received — ALPHA Recruitment 2026',
  shortlisted: 'Congratulations! You Have Been Shortlisted — ALPHA Recruitment 2026',
  interview_scheduled: 'Interview Scheduled — ALPHA Recruitment 2026',
  interview_reminder: 'Interview Reminder — ALPHA Recruitment 2026',
  selected: 'Congratulations! — ALPHA Recruitment 2026',
  rejected: 'ALPHA Recruitment 2026 — Application Update',
  waitlisted: 'ALPHA Recruitment 2026 — Application Update',
}

const REQUIRED_VARIABLES: Record<EmailTemplate, string[]> = {
  application_received: ['candidate_name', 'application_id'],
  shortlisted: ['candidate_name'],
  interview_scheduled: ['candidate_name', 'interview_date', 'interview_time'],
  interview_reminder: ['candidate_name', 'interview_date', 'interview_time'],
  selected: ['candidate_name'],
  rejected: ['candidate_name'],
  waitlisted: ['candidate_name'],
}

function escapeHtml(value: string) {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;')
}

function value(variables: EmailVariables, key: string, fallback = '—') {
  const result = variables[key]
  return result && result.trim() ? result.trim() : fallback
}

function detailsRows(rows: Array<[string, string]>) {
  return rows
    .filter(([, rowValue]) => rowValue !== '—')
    .map(
      ([label, rowValue]) => `
        <tr>
          <td style="padding:8px 0;color:#6b7280;font-size:14px;width:38%;vertical-align:top;">${escapeHtml(label)}</td>
          <td style="padding:8px 0;color:#111827;font-size:14px;vertical-align:top;">${escapeHtml(rowValue)}</td>
        </tr>`,
    )
    .join('')
}

function layout(subject: string, content: string) {
  return `<!doctype html>
<html lang="en">
  <body style="margin:0;background:#f3f4f6;color:#111827;font-family:Arial,Helvetica,sans-serif;">
    <div style="padding:28px 16px;">
      <div style="max-width:600px;margin:0 auto;background:#ffffff;border:1px solid #e5e7eb;border-radius:16px;overflow:hidden;">
        <div style="background:#111827;padding:24px 28px;color:#ffffff;">
          <div style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#6ee7b7;">ALPHA</div>
          <div style="margin-top:6px;font-size:20px;font-weight:700;">Finance &amp; Investment Cell</div>
          <div style="margin-top:4px;font-size:13px;color:#d1d5db;">Recruitment 2026</div>
        </div>
        <div style="padding:28px;">
          <h1 style="margin:0 0 20px;font-size:22px;line-height:1.3;color:#111827;">${escapeHtml(subject)}</h1>
          ${content}
        </div>
        <div style="border-top:1px solid #e5e7eb;padding:18px 28px;color:#6b7280;font-size:12px;line-height:1.5;">
          ALPHA Finance &amp; Investment Cell<br />Recruitment 2026
        </div>
      </div>
    </div>
  </body>
</html>`
}

function renderContent(template: EmailTemplate, variables: EmailVariables) {
  const candidateName = value(variables, 'candidate_name')
  const applicationId = value(variables, 'application_id')
  const interviewDate = value(variables, 'interview_date')
  const interviewTime = value(variables, 'interview_time')
  const venue = value(variables, 'venue')
  const interviewType = value(variables, 'interview_type')
  const department = value(variables, 'team_or_department')

  switch (template) {
    case 'application_received':
      return {
        text: `Hello ${candidateName},\n\nYour application for ALPHA Recruitment 2026 has been received successfully.\n\nApplication ID: ${applicationId}\n\nPlease keep this ID for future status updates.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">Your application for ALPHA Recruitment 2026 has been received successfully.</p><table style="width:100%;border-collapse:collapse;margin:0 0 18px;">${detailsRows([['Application ID', applicationId]])}</table><p style="margin:0;line-height:1.6;">Please keep this ID for future status updates.</p>`,
      }
    case 'shortlisted':
      return {
        text: `Hello ${candidateName},\n\nCongratulations! Your application has been shortlisted for the next stage of ALPHA Recruitment 2026. Our team will share the next steps with you shortly.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">Congratulations! Your application has been shortlisted for the next stage of ALPHA Recruitment 2026.</p><p style="margin:0;line-height:1.6;">Our team will share the next steps with you shortly.</p>`,
      }
    case 'interview_scheduled':
    case 'interview_reminder':
      return {
        text: `Hello ${candidateName},\n\n${template === 'interview_scheduled' ? 'Your interview for ALPHA Recruitment 2026 has been scheduled.' : 'This is a reminder about your upcoming ALPHA Recruitment 2026 interview.'}\n\nDate: ${interviewDate}\nTime: ${interviewTime}\nVenue: ${venue}\nInterview type: ${interviewType}\n\nPlease arrive a few minutes early and keep this message for reference.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">${template === 'interview_scheduled' ? 'Your interview for ALPHA Recruitment 2026 has been scheduled.' : 'This is a reminder about your upcoming ALPHA Recruitment 2026 interview.'}</p><table style="width:100%;border-collapse:collapse;margin:0 0 18px;">${detailsRows([['Date', interviewDate], ['Time', interviewTime], ['Venue', venue], ['Interview type', interviewType]])}</table><p style="margin:0;line-height:1.6;">Please arrive a few minutes early and keep this message for reference.</p>`,
      }
    case 'selected':
      return {
        text: `Hello ${candidateName},\n\nCongratulations! You have been selected for ALPHA Recruitment 2026${department === '—' ? '.' : ` for ${department}.`} Our team will share the next steps with you shortly.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">Congratulations! You have been selected for ALPHA Recruitment 2026${department === '—' ? '.' : ` for <strong>${escapeHtml(department)}</strong>.`}</p><p style="margin:0;line-height:1.6;">Our team will share the next steps with you shortly.</p>`,
      }
    case 'rejected':
      return {
        text: `Hello ${candidateName},\n\nThank you for your interest in ALPHA Recruitment 2026 and for the time you invested in the process. After careful consideration, we will not be moving forward with your application at this time.\n\nWe wish you every success in your future endeavours.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">Thank you for your interest in ALPHA Recruitment 2026 and for the time you invested in the process. After careful consideration, we will not be moving forward with your application at this time.</p><p style="margin:0;line-height:1.6;">We wish you every success in your future endeavours.</p>`,
      }
    case 'waitlisted':
      return {
        text: `Hello ${candidateName},\n\nThank you for your interest in ALPHA Recruitment 2026. Your application is currently on our waitlist. We will contact you if a suitable opportunity becomes available.\n\nRegards,\nALPHA Finance & Investment Cell`,
        html: `<p style="margin:0 0 14px;font-size:16px;">Hello ${escapeHtml(candidateName)},</p><p style="margin:0 0 18px;line-height:1.6;">Thank you for your interest in ALPHA Recruitment 2026. Your application is currently on our waitlist.</p><p style="margin:0;line-height:1.6;">We will contact you if a suitable opportunity becomes available.</p>`,
      }
  }
}

export function renderEmailTemplate(template: string, variables: EmailVariables) {
  if (!EMAIL_TEMPLATES.includes(template as EmailTemplate)) {
    throw new Error('Unsupported email template.')
  }

  const typedTemplate = template as EmailTemplate
  const missing = REQUIRED_VARIABLES[typedTemplate].filter((key) => !variables[key]?.trim())
  if (missing.length > 0) {
    throw new Error(`Missing required template variables: ${missing.join(', ')}`)
  }

  const content = renderContent(typedTemplate, variables)
  return { subject: SUBJECTS[typedTemplate], ...content, html: layout(SUBJECTS[typedTemplate], content.html) }
}

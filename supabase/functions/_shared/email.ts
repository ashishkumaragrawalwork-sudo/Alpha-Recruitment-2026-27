import { createClient, type SupabaseClient, type User } from 'https://esm.sh/@supabase/supabase-js@2'
import { renderEmailTemplate, type EmailTemplate } from './templates.ts'

export const corsHeaders = (request: Request) => {
  const origin = request.headers.get('Origin') || ''
  const configuredOrigins = (Deno.env.get('EMAIL_ALLOWED_ORIGINS') || '')
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean)
  const allowedOrigins = new Set([
    'https://alphafic.in',
    'https://www.alphafic.in',
    'http://localhost:5173',
    'http://localhost:4173',
    'http://localhost:5174',
    'http://127.0.0.1:5173',
    'http://127.0.0.1:4173',
    'http://127.0.0.1:5174',
    ...configuredOrigins,
  ])

  return {
    'Access-Control-Allow-Origin': allowedOrigins.has(origin) ? origin : 'null',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    Vary: 'Origin',
  }
}

export function jsonResponse(request: Request, body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders(request), 'Content-Type': 'application/json' },
  })
}

function configuredSecret(name: string, dictionaryName: string) {
  const direct = Deno.env.get(name)
  if (direct) return direct

  const dictionary = Deno.env.get(dictionaryName)
  if (!dictionary) return null

  try {
    const parsed = JSON.parse(dictionary) as unknown
    const findString = (value: unknown): string | null => {
      if (typeof value === 'string' && value) return value
      if (Array.isArray(value)) {
        for (const item of value) {
          const result = findString(item)
          if (result) return result
        }
      }
      if (value && typeof value === 'object') {
        const record = value as Record<string, unknown>
        if ('default' in record) {
          const defaultValue = findString(record.default)
          if (defaultValue) return defaultValue
        }
        for (const item of Object.values(record)) {
          const result = findString(item)
          if (result) return result
        }
      }
      return null
    }
    return findString(parsed)
  } catch {
    return dictionary || null
  }
}

function serviceClient() {
  const url = Deno.env.get('SUPABASE_URL')
  const serviceRoleKey = configuredSecret('SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_SECRET_KEYS') || Deno.env.get('SUPABASE_SECRET_KEY')
  if (!url || !serviceRoleKey) throw new Error('Supabase server configuration is missing.')
  return createClient(url, serviceRoleKey, { auth: { autoRefreshToken: false, persistSession: false } })
}

async function authenticatedUser(request: Request): Promise<User | null> {
  const authHeader = request.headers.get('Authorization')
  const token = authHeader?.replace(/^Bearer\s+/i, '').trim()
  const url = Deno.env.get('SUPABASE_URL')
  const anonKey = configuredSecret('SUPABASE_ANON_KEY', 'SUPABASE_PUBLISHABLE_KEYS') || Deno.env.get('SUPABASE_PUBLISHABLE_KEY')
  if (!token || !url || !anonKey) return null

  const client = createClient(url, anonKey, { auth: { autoRefreshToken: false, persistSession: false } })
  const { data, error } = await client.auth.getUser(token)
  return error ? null : data.user
}

function isAuthorizedAdmin(user: User) {
  const configuredEmails = (Deno.env.get('EMAIL_ADMIN_EMAILS') || '')
    .split(',')
    .map((item) => item.trim().toLowerCase())
    .filter(Boolean)

  if (configuredEmails.length > 0) return Boolean(user.email && configuredEmails.includes(user.email.toLowerCase()))

  const appMetadata = user.app_metadata || {}
  if (appMetadata.role || appMetadata.is_admin !== undefined) {
    return appMetadata.role === 'admin' || appMetadata.is_admin === true
  }

  // The existing application authorizes its admin surface through Supabase
  // Auth/RLS rather than a separate admin table. Preserve that boundary when
  // no stricter allowlist has been configured.
  return true
}

type Candidate = {
  id: string
  candidate_id: string
  full_name: string
  email: string | null
  department_pref_1: string | null
  department_pref_2: string | null
  department_pref_3: string | null
  status: string | null
  updated_at: string | null
  interview_slots?: Array<Slot> | null
}

type Slot = {
  id: string
  application_id: string | null
  interview_date: string
  slot_time: string
  panel: string | null
  venue: string | null
  meeting_link: string | null
}

async function findCandidate(client: SupabaseClient, identifier: string) {
  const select = 'id, candidate_id, full_name, email, department_pref_1, department_pref_2, department_pref_3, status'
  const byCandidateId = await client
    .from('applications')
    .select(select)
    .eq('candidate_id', identifier)
    .maybeSingle()

  if (byCandidateId.error) throw byCandidateId.error
  if (byCandidateId.data) return await attachInterviewSlots(client, byCandidateId.data as Candidate)

  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(identifier)) {
    return null
  }

  const byId = await client
    .from('applications')
    .select(select)
    .eq('id', identifier)
    .maybeSingle()

  if (byId.error) throw byId.error
  return byId.data ? await attachInterviewSlots(client, byId.data as Candidate) : null
}

async function attachInterviewSlots(client: SupabaseClient, candidate: Candidate) {
  const { data, error } = await client
    .from('interview_slots')
    .select('id, application_id, interview_date, slot_time, panel, venue, meeting_link')
    .eq('application_id', candidate.id)
    .order('interview_date', { ascending: true })
    .order('slot_time', { ascending: true })

  if (error) throw error
  return { ...candidate, interview_slots: data as Slot[] }
}

async function findSlot(client: SupabaseClient, identifier: string, candidateId: string) {
  const { data, error } = await client
    .from('interview_slots')
    .select('id, application_id, interview_date, slot_time, panel, venue, meeting_link')
    .eq('id', identifier)
    .eq('application_id', candidateId)
    .maybeSingle()
  if (error) throw error
  return (data as Slot | null) || null
}

function formatDate(date: string | null | undefined) {
  if (!date) return null
  const parsed = new Date(`${date.slice(0, 10)}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return null
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed)
}

function formatTime(time: string | null | undefined) {
  if (!time) return null
  const [hours, minutes] = time.slice(0, 5).split(':').map(Number)
  if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null
  const parsed = new Date(Date.UTC(2000, 0, 1, hours, minutes))
  return new Intl.DateTimeFormat('en-US', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
    timeZone: 'UTC',
  }).format(parsed)
}

function variablesFor(candidate: Candidate, slot?: Slot | null) {
  const selectedSlot = slot || candidate.interview_slots?.[0] || null
  const departments = [candidate.department_pref_1, candidate.department_pref_2, candidate.department_pref_3]
    .filter(Boolean)
    .join(', ')

  return {
    candidate_name: candidate.full_name,
    application_id: candidate.candidate_id,
    interview_date: formatDate(selectedSlot?.interview_date),
    interview_time: formatTime(selectedSlot?.slot_time),
    venue: selectedSlot?.venue || (selectedSlot?.meeting_link ? selectedSlot.meeting_link : null),
    interview_type: selectedSlot?.meeting_link ? 'Online' : selectedSlot ? 'Offline' : null,
    team_or_department: departments || null,
  }
}

function fromAddress() {
  const email = Deno.env.get('EMAIL_FROM') || 'recruitment@alphafic.in'
  if (email.includes('<')) return email
  const name = Deno.env.get('EMAIL_FROM_NAME') || 'ALPHA Finance & Investment Cell'
  return `${name} <${email}>`
}

async function logEmail(
  client: SupabaseClient,
  values: {
    id?: string
    candidate_id: string
    recipient_email: string
    template: EmailTemplate
    subject: string
    status: 'sent' | 'failed'
    provider_message_id?: string | null
    dedupe_key?: string | null
    sent_at?: string | null
    error_message?: string | null
  },
) {
  if (values.id) {
    const { error } = await client.from('email_logs').update(values).eq('id', values.id)
    if (error) throw error
    return values.id
  }

  const { data, error } = await client.from('email_logs').insert(values).select('id').single()
  if (error) throw error
  return data.id as string
}

async function existingDedupe(client: SupabaseClient, dedupeKey: string | null) {
  if (!dedupeKey) return null
  const { data, error } = await client
    .from('email_logs')
    .select('id, status, provider_message_id')
    .eq('dedupe_key', dedupeKey)
    .maybeSingle()
  if (error) throw error
  return data
}

export async function sendEmailForCandidate({
  client,
  candidate,
  template,
  slot,
  dedupeKey = null,
  inputVariables = {},
}: {
  client: SupabaseClient
  candidate: Candidate
  template: string
  slot?: Slot | null
  dedupeKey?: string | null
  inputVariables?: Record<string, string | null | undefined>
}) {
  if (!candidate.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate.email)) {
    throw new Error('Candidate does not have a valid email address.')
  }

  const variables = { ...inputVariables, ...variablesFor(candidate, slot) }
  const rendered = renderEmailTemplate(template, variables)
  const typedTemplate = template as EmailTemplate
  const previous = await existingDedupe(client, dedupeKey)
  if (previous?.status === 'sent') {
    return { duplicate: true, provider_message_id: previous.provider_message_id || null, subject: rendered.subject }
  }

  let logId = previous?.id as string | undefined
  if (!logId && dedupeKey) {
    try {
      logId = await logEmail(client, {
        candidate_id: candidate.id,
        recipient_email: candidate.email,
        template: typedTemplate,
        subject: rendered.subject,
        status: 'failed',
        dedupe_key: dedupeKey,
      })
    } catch (error) {
      // A concurrent request may have created the unique dedupe row. Re-read
      // it and let a sent row win without sending twice.
      const concurrent = await existingDedupe(client, dedupeKey)
      if (concurrent?.status === 'sent') {
        return { duplicate: true, provider_message_id: concurrent.provider_message_id || null, subject: rendered.subject }
      }
      if (error instanceof Error && !String(error.message).toLowerCase().includes('duplicate')) throw error
    }
  }

  const apiKey = Deno.env.get('RESEND_API_KEY')
  if (!apiKey) {
    if (logId) {
      await logEmail(client, {
        id: logId,
        candidate_id: candidate.id,
        recipient_email: candidate.email,
        template: typedTemplate,
        subject: rendered.subject,
        status: 'failed',
        error_message: 'Email service is not configured.',
      })
    }
    throw new Error('Email service is not configured.')
  }

  let response: Response
  let responseBody: Record<string, unknown> = {}
  try {
    response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: fromAddress(),
        to: [candidate.email],
        subject: rendered.subject,
        html: rendered.html,
        text: rendered.text,
        ...(Deno.env.get('EMAIL_REPLY_TO') ? { reply_to: Deno.env.get('EMAIL_REPLY_TO') } : {}),
      }),
    })
    try {
      responseBody = await response.json()
    } catch {
      responseBody = {}
    }
  } catch {
    if (logId) await logEmail(client, { id: logId, candidate_id: candidate.id, recipient_email: candidate.email, template: typedTemplate, subject: rendered.subject, status: 'failed', error_message: 'Network failure while contacting the email provider.' })
    throw new Error('Unable to contact email service.')
  }

  if (!response.ok) {
    const safeMessage = response.status === 429 ? 'Email provider rate limit reached.' : 'Email provider rejected the request.'
    if (logId) await logEmail(client, { id: logId, candidate_id: candidate.id, recipient_email: candidate.email, template: typedTemplate, subject: rendered.subject, status: 'failed', error_message: safeMessage })
    else await logEmail(client, { candidate_id: candidate.id, recipient_email: candidate.email, template: typedTemplate, subject: rendered.subject, status: 'failed', error_message: safeMessage })
    throw new Error(safeMessage)
  }

  const providerMessageId = typeof responseBody.id === 'string' ? responseBody.id : null
  if (logId) {
    await logEmail(client, { id: logId, candidate_id: candidate.id, recipient_email: candidate.email, template: typedTemplate, subject: rendered.subject, status: 'sent', provider_message_id: providerMessageId, sent_at: new Date().toISOString(), error_message: null })
  } else {
    await logEmail(client, { candidate_id: candidate.id, recipient_email: candidate.email, template: typedTemplate, subject: rendered.subject, status: 'sent', provider_message_id: providerMessageId, sent_at: new Date().toISOString() })
  }

  return { duplicate: false, provider_message_id: providerMessageId, subject: rendered.subject }
}

export async function handleSendEmail(request: Request) {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) })

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return jsonResponse(request, { ok: false, error: 'Invalid JSON request.' }, 400)
  }

  const template = typeof body.template === 'string' ? body.template : ''
  const candidateIdentifier = typeof body.candidate_id === 'string' ? body.candidate_id : ''
  const slotIdentifier = typeof body.slot_id === 'string' ? body.slot_id : ''
  if (!template || !candidateIdentifier) return jsonResponse(request, { ok: false, error: 'Candidate and template are required.' }, 400)

  let client: SupabaseClient
  let candidate: Candidate | null
  try {
    client = serviceClient()
    candidate = await findCandidate(client, candidateIdentifier)
  } catch (error) {
    console.error('send-email candidate lookup failed', error)
    const message = error instanceof Error ? error.message : ''
    const safeError = message.includes('server configuration')
      ? 'Email backend is not configured.'
      : 'Unable to load candidate data.'
    return jsonResponse(request, { ok: false, error: safeError }, 502)
  }
  if (!candidate) return jsonResponse(request, { ok: false, error: 'Candidate not found.' }, 404)
  const slot = slotIdentifier ? await findSlot(client, slotIdentifier, candidate.id) : null
  if (slotIdentifier && !slot) return jsonResponse(request, { ok: false, error: 'Interview slot not found.' }, 404)

  const isApplicationReceived = template === 'application_received'
  if (!isApplicationReceived) {
    const user = await authenticatedUser(request)
    if (!user || !isAuthorizedAdmin(user)) return jsonResponse(request, { ok: false, error: 'Administrator authorization required.' }, 403)
  }

  const dedupeKey = typeof body.dedupe_key === 'string' && body.dedupe_key.trim()
    ? body.dedupe_key.trim()
    : isApplicationReceived
      ? `application_received:${candidate.id}`
      : null

  try {
    const result = await sendEmailForCandidate({
      client,
      candidate,
      template,
      slot,
      dedupeKey,
      inputVariables: typeof body.variables === 'object' && body.variables ? body.variables as Record<string, string> : {},
    })
    return jsonResponse(request, { ok: true, ...result })
  } catch (error) {
    console.error('send-email failed', error)
    const message = error instanceof Error ? error.message : 'Email could not be sent.'
    const safe = message.includes('required') || message.includes('valid email') || message.includes('configured') || message.includes('rate limit') || message.includes('contact email') || message.includes('rejected')
      ? message
      : 'Email could not be sent.'
    return jsonResponse(request, { ok: false, error: safe }, 502)
  }
}

export async function handleInterviewReminders(request: Request) {
  if (request.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders(request) })
  const cronSecret = Deno.env.get('EMAIL_CRON_SECRET')
  const suppliedSecret = request.headers.get('x-email-cron-secret')
  if (!cronSecret || suppliedSecret !== cronSecret) return jsonResponse(request, { ok: false, error: 'Unauthorized.' }, 401)

  const client = serviceClient()
  const today = new Date().toISOString().slice(0, 10)
  const tomorrow = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
  const { data, error } = await client
    .from('interview_slots')
    .select('id, application_id, interview_date, slot_time, panel, venue, meeting_link, applications(id, candidate_id, full_name, email, department_pref_1, department_pref_2, department_pref_3, status)')
    .gte('interview_date', today)
    .lte('interview_date', tomorrow)
    .not('application_id', 'is', null)
    .order('interview_date', { ascending: true })
    .order('slot_time', { ascending: true })
  if (error) throw error

  const results: Array<Record<string, unknown>> = []
  for (const row of data || []) {
    const candidate = row.applications as Candidate | null
    if (!candidate) continue
    try {
      const result = await sendEmailForCandidate({
        client,
        candidate,
        slot: row as Slot,
        template: 'interview_reminder',
        dedupeKey: `interview_reminder:${candidate.id}:${row.id}:${row.interview_date}:${row.slot_time}`,
      })
      results.push({ candidate_id: candidate.candidate_id, ...result })
    } catch (error) {
      console.error('interview reminder failed', error)
      results.push({ candidate_id: candidate.candidate_id, ok: false })
    }
  }

  return jsonResponse(request, { ok: true, processed: results.length, results })
}

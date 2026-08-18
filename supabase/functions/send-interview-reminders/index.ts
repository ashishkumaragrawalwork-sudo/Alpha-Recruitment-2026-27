import { handleInterviewReminders } from '../_shared/email.ts'

Deno.serve(async (request) => {
  try {
    return await handleInterviewReminders(request)
  } catch (error) {
    console.error('send-interview-reminders unhandled error', error)
    return new Response(JSON.stringify({ ok: false, error: 'Reminder service is temporarily unavailable.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

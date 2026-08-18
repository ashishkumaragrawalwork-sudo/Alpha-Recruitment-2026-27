import { handleSendEmail } from '../_shared/email.ts'

Deno.serve(async (request) => {
  try {
    return await handleSendEmail(request)
  } catch (error) {
    console.error('send-email unhandled error', error)
    return new Response(JSON.stringify({ ok: false, error: 'Email service is temporarily unavailable.' }), {
      status: 500,
      headers: { 'Content-Type': 'application/json' },
    })
  }
})

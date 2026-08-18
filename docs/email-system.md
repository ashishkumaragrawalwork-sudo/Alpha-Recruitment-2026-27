# ALPHA Recruitment email system

The email flow is:

```text
Admin/candidate workflow → Supabase Edge Function → Resend → candidate email
```

The browser never receives or calls Resend directly. `RESEND_API_KEY` is read only by the Edge Function.

## Supabase secrets

Set these in the Supabase project, not in `.env.local` or frontend code:

```text
RESEND_API_KEY=re_xxxxxxxxx
EMAIL_FROM=recruitment@alphafic.in
EMAIL_FROM_NAME=ALPHA Finance & Investment Cell
EMAIL_REPLY_TO=recruitment@alphafic.in
EMAIL_ALLOWED_ORIGINS=https://alphafic.in,https://www.alphafic.in
```

For stricter admin authorization, also set a comma-separated allowlist:

```text
EMAIL_ADMIN_EMAILS=admin1@example.com,admin2@example.com
```

The reminder worker additionally needs a private scheduler secret:

```text
EMAIL_CRON_SECRET=replace-with-a-long-random-value
```

Example CLI setup (run locally after `supabase login`):

```bash
supabase secrets set --project-ref iddpaekiglqfqekhmhto \
  RESEND_API_KEY=re_xxxxxxxxx \
  EMAIL_FROM=recruitment@alphafic.in \
  EMAIL_FROM_NAME="ALPHA Finance & Investment Cell" \
  EMAIL_REPLY_TO=recruitment@alphafic.in \
  EMAIL_ALLOWED_ORIGINS="https://alphafic.in,https://www.alphafic.in" \
  EMAIL_ADMIN_EMAILS="admin1@example.com,admin2@example.com" \
  EMAIL_CRON_SECRET="replace-with-a-long-random-value"
```

Do not commit the command with real values.

## Deploy

Apply the new email log migration, then deploy both functions:

```bash
supabase db push --project-ref iddpaekiglqfqekhmhto --linked
supabase functions deploy send-email --project-ref iddpaekiglqfqekhmhto --use-api
supabase functions deploy send-interview-reminders --project-ref iddpaekiglqfqekhmhto --use-api
```

The migration creates only `public.email_logs`, enables RLS, and grants no browser read/write access. The service role used inside the Edge Functions writes the log.

## Reminder schedule

Schedule an authenticated `POST` to:

```text
https://iddpaekiglqfqekhmhto.supabase.co/functions/v1/send-interview-reminders
```

with this header:

```text
x-email-cron-secret: <EMAIL_CRON_SECRET>
```

Run it at least once daily, preferably hourly. The function only processes assigned interviews today and tomorrow and uses a unique log key to prevent duplicate reminders.

## Testing

1. Deploy the migration and both functions.
2. Sign in to `/admin`.
3. Open a candidate with an email address.
4. Select **Send Email**, choose a template, review the preview, and confirm.
5. Verify the result in the dialog and in the candidate's inbox.
6. Change a candidate to `Shortlisted`, `Selected`, `Rejected`, or `Waitlisted` to test automatic status email behavior.
7. Assign an interview slot to test the scheduled-interview email.

Application-received emails are queued from the successful public application flow. The Edge Function reads the recipient from Supabase and deduplicates that event by application.

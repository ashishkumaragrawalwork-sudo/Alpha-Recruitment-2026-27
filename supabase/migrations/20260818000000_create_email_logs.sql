create table if not exists public.email_logs (
  id uuid primary key default gen_random_uuid(),
  candidate_id text not null,
  recipient_email text not null,
  template text not null,
  subject text not null,
  status text not null check (status in ('sent', 'failed')),
  provider_message_id text,
  dedupe_key text unique,
  sent_at timestamptz,
  error_message text,
  created_at timestamptz not null default timezone('utc', now())
);

create index if not exists email_logs_candidate_id_idx
  on public.email_logs (candidate_id, created_at desc);

alter table public.email_logs enable row level security;

revoke all on table public.email_logs from anon, authenticated;

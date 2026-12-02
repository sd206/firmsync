-- Contact support form (checklist item 3; design 2026-12-01-help-menu-support-form-design.md).
-- support_requests keeps every request sent from the app's Contact support page, so none is
-- lost when the email to the support mailbox fails. Rows are written only through
-- support_request_create (membership, lengths, rate limits) and support_request_finish (the
-- email outcome). Firm members have no direct access at all, not even to read: the requests
-- are read by the platform owner through the Supabase dashboard (service role).
-- No audit trigger: audit_log is readable by firm admins.

create table public.support_requests (
  id uuid primary key default gen_random_uuid(),
  firm_id uuid not null references public.firms (id) on delete cascade,
  user_id uuid references public.profiles (user_id) on delete set null,
  subject text not null,
  message text not null,
  from_path text,
  user_agent text,
  created_at timestamptz not null default now(),
  email_status text,
  constraint support_requests_subject_chk check (
    subject ~ '[^[:space:]]' and length(subject) <= 150 and subject !~ '[\r\n]'
  ),
  constraint support_requests_message_chk check (message ~ '[^[:space:]]' and length(message) <= 5000),
  constraint support_requests_from_path_chk check (
    from_path is null
    or (length(from_path) <= 500 and from_path ~ '^/f/[A-Za-z0-9/_.~%-]*$' and from_path !~ '//')
  ),
  constraint support_requests_user_agent_chk check (user_agent is null or length(user_agent) <= 500),
  constraint support_requests_email_status_chk check (email_status is null or email_status in ('sent', 'failed'))
);
create index support_requests_user_created_idx on public.support_requests (user_id, created_at);
create index support_requests_firm_created_idx on public.support_requests (firm_id, created_at);

alter table public.support_requests enable row level security;
revoke all on public.support_requests from anon, authenticated;

-- ---------------------------------------------------------------------------
-- Store a request. Any member of the firm (admin, manager or consultant).
-- Limits: 5 per user per rolling hour (across firms), 20 per firm per rolling day.
-- Returns the id, which the app also uses as the email's idempotency key.
-- ---------------------------------------------------------------------------
create function public.support_request_create(
  p_firm uuid,
  p_subject text,
  p_message text,
  p_from_path text,
  p_user_agent text
)
returns uuid
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  c_per_user_hour constant integer := 5;
  c_per_firm_day constant integer := 20;
  v_user uuid := auth.uid();
  v_subject text := regexp_replace(coalesce(p_subject, ''), '^[[:space:]]+|[[:space:]]+$', '', 'g');
  v_from text := p_from_path;
  v_id uuid;
begin
  if v_user is null or not public.is_member(p_firm) then
    raise exception 'permission denied' using errcode = '42501';
  end if;

  if length(v_subject) not between 1 and 150 or v_subject ~ '[\r\n]' then
    raise exception 'SUPPORT_SUBJECT_INVALID' using errcode = 'P0001';
  end if;
  if p_message is null or p_message !~ '[^[:space:]]' or length(p_message) > 5000 then
    raise exception 'SUPPORT_MESSAGE_INVALID' using errcode = 'P0001';
  end if;

  -- The page the user came from is a hint for support, not a requirement: drop anything odd.
  if v_from is not null and not (
    length(v_from) <= 500 and v_from ~ '^/f/[A-Za-z0-9/_.~%-]*$' and v_from !~ '//'
  ) then
    v_from := null;
  end if;

  -- Serialise per user, then per firm (always in this order), so the counts can't be raced.
  perform pg_advisory_xact_lock(hashtextextended('support_request_user:' || v_user::text, 0));
  perform pg_advisory_xact_lock(hashtextextended('support_request_firm:' || p_firm::text, 0));

  if (
    select count(*) from public.support_requests s
    where s.user_id = v_user and s.created_at > now() - interval '1 hour'
  ) >= c_per_user_hour then
    raise exception 'SUPPORT_LIMIT_USER' using errcode = 'P0001';
  end if;
  if (
    select count(*) from public.support_requests s
    where s.firm_id = p_firm and s.created_at > now() - interval '1 day'
  ) >= c_per_firm_day then
    raise exception 'SUPPORT_LIMIT_FIRM' using errcode = 'P0001';
  end if;

  insert into public.support_requests (firm_id, user_id, subject, message, from_path, user_agent)
  values (p_firm, v_user, v_subject, p_message, v_from, left(nullif(btrim(p_user_agent), ''), 500))
  returning id into v_id;

  return v_id;
end;
$$;

revoke execute on function public.support_request_create(uuid, text, text, text, text) from public, anon;
grant execute on function public.support_request_create(uuid, text, text, text, text) to authenticated;

-- ---------------------------------------------------------------------------
-- Record whether the email to the support mailbox went: once, by the request's own user.
-- Anyone else (including for an id that doesn't exist) gets the same 42501.
-- ---------------------------------------------------------------------------
create function public.support_request_finish(p_id uuid, p_sent boolean)
returns void
language plpgsql
volatile
security definer
set search_path = ''
as $$
declare
  v_status text;
begin
  select s.email_status into v_status
  from public.support_requests s
  where s.id = p_id and s.user_id = auth.uid()
  for update;
  if not found then
    raise exception 'permission denied' using errcode = '42501';
  end if;
  if v_status is not null then
    raise exception 'SUPPORT_STATE' using errcode = 'P0001';
  end if;

  update public.support_requests s
  set email_status = case when p_sent then 'sent' else 'failed' end
  where s.id = p_id;
end;
$$;

revoke execute on function public.support_request_finish(uuid, boolean) from public, anon;
grant execute on function public.support_request_finish(uuid, boolean) to authenticated;

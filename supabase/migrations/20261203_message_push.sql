begin;

create table if not exists public.couple_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (char_length(endpoint) between 20 and 2048),
  p256dh text not null,
  auth text not null,
  updated_at timestamptz not null default now()
);
create index if not exists couple_push_recipient_index on public.couple_push_subscriptions(couple_id, user_id);
alter table public.couple_push_subscriptions enable row level security;
revoke all on public.couple_push_subscriptions from anon, authenticated;
grant all on public.couple_push_subscriptions to service_role;

create or replace function public.register_couple_push(target uuid, subscription jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare address text := subscription->>'endpoint';
declare public_key text := subscription#>>'{keys,p256dh}';
declare auth_key text := subscription#>>'{keys,auth}';
begin
  if not public.is_couple_member(target) then raise exception 'Not a member'; end if;
  if address is null or char_length(address) > 2048 or address !~* '^https://(([a-z0-9-]+\.)*push\.apple\.com|fcm\.googleapis\.com|updates\.push\.services\.mozilla\.com|([a-z0-9-]+\.)*notify\.windows\.com)(:443)?/[^[:space:]]+$'
    or public_key is null or public_key !~ '^[A-Za-z0-9_-]{80,100}={0,2}$'
    or auth_key is null or auth_key !~ '^[A-Za-z0-9_-]{20,32}={0,2}$' then
    raise exception 'Unsupported notification subscription';
  end if;
  perform pg_advisory_xact_lock(hashtextextended(auth.uid()::text, 0));
  if exists(select 1 from public.couple_push_subscriptions where endpoint = address and user_id <> auth.uid()) then
    raise exception 'This notification device belongs to another account. Re-enable notifications.';
  end if;
  if not exists(select 1 from public.couple_push_subscriptions where endpoint = address)
    and (select count(*) from public.couple_push_subscriptions where user_id = auth.uid()) >= 10 then
    raise exception 'Too many notification devices. Remove an old device first.';
  end if;
  insert into public.couple_push_subscriptions(couple_id,user_id,endpoint,p256dh,auth)
  values(target,auth.uid(),address,public_key,auth_key)
  on conflict(endpoint) do update set couple_id=excluded.couple_id,p256dh=excluded.p256dh,auth=excluded.auth,updated_at=clock_timestamp()
  where public.couple_push_subscriptions.user_id=auth.uid();
end;
$$;

create or replace function public.has_couple_push(target uuid, address text) returns boolean
language sql stable security definer set search_path = '' as $$
  select public.is_couple_member(target) and exists(select 1 from public.couple_push_subscriptions where couple_id=target and user_id=auth.uid() and endpoint=address);
$$;

create or replace function public.unregister_couple_push(address text) returns void
language sql security definer set search_path = '' as $$
  delete from public.couple_push_subscriptions where endpoint=address and user_id=auth.uid();
$$;

create table if not exists public.message_push_deliveries (
  message_id uuid not null references public.couple_messages(id) on delete cascade,
  subscription_id uuid not null references public.couple_push_subscriptions(id) on delete cascade,
  claim_token uuid not null,
  lease_until timestamptz not null,
  attempts integer not null default 1,
  delivered_at timestamptz,
  primary key(message_id,subscription_id)
);
alter table public.message_push_deliveries enable row level security;
revoke all on public.message_push_deliveries from anon, authenticated;
grant all on public.message_push_deliveries to service_role;

create or replace function public.claim_message_push(note_id uuid, device_subscription uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare token uuid;
begin
  if not exists (
    select 1 from public.couple_messages as message
    join public.couples as couple on couple.id=message.couple_id
    join public.couple_push_subscriptions as subscription on subscription.id=device_subscription and subscription.couple_id=couple.id
    where message.id=note_id and message.deleted_at is null and message.read_at is null
      and message.sender_id in (couple.partner_a,couple.partner_b)
      and subscription.user_id=case when message.sender_id=couple.partner_a then couple.partner_b else couple.partner_a end
  ) then return null; end if;
  insert into public.message_push_deliveries(message_id,subscription_id,claim_token,lease_until)
  values(note_id,device_subscription,gen_random_uuid(),clock_timestamp()+interval '60 seconds')
  on conflict(message_id,subscription_id) do update
  set claim_token=excluded.claim_token,lease_until=excluded.lease_until,attempts=public.message_push_deliveries.attempts+1
  where public.message_push_deliveries.delivered_at is null
    and public.message_push_deliveries.lease_until < clock_timestamp()
    and public.message_push_deliveries.attempts < 3
  returning claim_token into token;
  return token;
end;
$$;

revoke all on function public.register_couple_push(uuid,jsonb),public.has_couple_push(uuid,text),public.unregister_couple_push(text),public.claim_message_push(uuid,uuid) from public;
grant execute on function public.register_couple_push(uuid,jsonb),public.has_couple_push(uuid,text),public.unregister_couple_push(text) to authenticated;
grant execute on function public.claim_message_push(uuid,uuid) to service_role;

commit;

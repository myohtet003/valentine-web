create table public.couples (
  id uuid primary key default gen_random_uuid(),
  partner_a uuid not null references auth.users(id),
  partner_b uuid not null references auth.users(id),
  name_a text not null default 'Mg',
  name_b text not null default 'Ma',
  start_date date not null default '2023-04-17',
  title text not null default 'Our Love Story' check (char_length(title) between 1 and 100),
  check (partner_a <> partner_b)
);

create table public.couple_photos (
  couple_id uuid not null references public.couples(id) on delete cascade,
  side text not null check (side in ('left', 'right')),
  image text not null check (image like 'data:image/jpeg;base64,%' and octet_length(image) < 1500000),
  updated_by uuid not null default auth.uid() references auth.users(id),
  updated_at timestamptz not null default now(),
  primary key (couple_id, side)
);

create table public.love_events (
  id uuid primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  actor_id uuid not null default auth.uid() references auth.users(id),
  kind text not null check (kind in ('love', 'pout')),
  created_at timestamptz not null default now()
);

create table public.couple_messages (
  id uuid primary key,
  couple_id uuid not null references public.couples(id) on delete cascade,
  sender_id uuid not null default auth.uid() references auth.users(id),
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now()
);

create index on public.love_events (couple_id, created_at desc);
create index on public.couple_messages (couple_id, created_at desc);
create index on public.couples (partner_a);
create index on public.couples (partner_b);

create function public.stamp_couple_write() returns trigger
language plpgsql set search_path = '' as $$
begin
  if tg_table_name = 'couple_photos' then
    new.updated_at = now();
  else
    new.created_at = now();
  end if;
  return new;
end;
$$;

create trigger stamp_photo before insert or update on public.couple_photos
  for each row execute function public.stamp_couple_write();
create trigger stamp_event before insert on public.love_events
  for each row execute function public.stamp_couple_write();
create trigger stamp_message before insert on public.couple_messages
  for each row execute function public.stamp_couple_write();

alter table public.couples enable row level security;
alter table public.couple_photos enable row level security;
alter table public.love_events enable row level security;
alter table public.couple_messages enable row level security;

create policy couple_members_read on public.couples for select to authenticated
  using (auth.uid() in (partner_a, partner_b));

create function public.is_couple_member(target uuid) returns boolean
language sql stable security invoker set search_path = '' as $$
  select exists (select 1 from public.couples where id = target and auth.uid() in (partner_a, partner_b));
$$;

create policy photos_read on public.couple_photos for select to authenticated
  using (public.is_couple_member(couple_id));
create policy photos_insert on public.couple_photos for insert to authenticated
  with check (public.is_couple_member(couple_id) and updated_by = auth.uid());
create policy photos_update on public.couple_photos for update to authenticated
  using (public.is_couple_member(couple_id))
  with check (public.is_couple_member(couple_id) and updated_by = auth.uid());
create policy events_read on public.love_events for select to authenticated
  using (public.is_couple_member(couple_id));
create policy events_insert on public.love_events for insert to authenticated
  with check (public.is_couple_member(couple_id) and actor_id = auth.uid());
create policy messages_read on public.couple_messages for select to authenticated
  using (public.is_couple_member(couple_id));
create policy messages_insert on public.couple_messages for insert to authenticated
  with check (public.is_couple_member(couple_id) and sender_id = auth.uid());

revoke all on public.couples, public.couple_photos, public.love_events, public.couple_messages from anon, authenticated;
grant select on public.couples to authenticated;
grant select, insert, update on public.couple_photos to authenticated;
grant select, insert on public.love_events, public.couple_messages to authenticated;

create function public.couple_score(target uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('good', count(*) filter (where kind = 'love'), 'bad', count(*) filter (where kind = 'pout'))
  from public.love_events where couple_id = target and public.is_couple_member(target);
$$;

create function public.update_couple_story(target uuid, new_date date, new_title text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_couple_member(target) then
    raise exception 'Not a member';
  end if;
  update public.couples set start_date = new_date, title = btrim(new_title) where id = target;
end;
$$;

revoke all on function public.is_couple_member(uuid), public.couple_score(uuid), public.update_couple_story(uuid, date, text) from public;
grant execute on function public.is_couple_member(uuid), public.couple_score(uuid), public.update_couple_story(uuid, date, text) to authenticated;

alter publication supabase_realtime add table public.couples, public.couple_photos, public.love_events, public.couple_messages;

begin;

alter table public.couple_messages add column if not exists edited_at timestamptz;
alter table public.couple_messages add column if not exists deleted_at timestamptz;

create or replace function public.edit_couple_message(message_id uuid, new_body text, expected_edited_at timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(btrim(new_body)) not between 1 and 2000 or new_body is null then
    raise exception 'Please write a message of 1–2000 characters.';
  end if;
  update public.couple_messages
  set body = btrim(new_body), edited_at = clock_timestamp()
  where id = message_id and sender_id = auth.uid()
    and public.is_couple_member(couple_id)
    and deleted_at is null
    and edited_at is not distinct from expected_edited_at;
  if not found then
    raise exception 'This note changed or is no longer available. Refresh before editing again.';
  end if;
end;
$$;

create or replace function public.delete_couple_message(message_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  update public.couple_messages
  set body = 'This note was deleted.', deleted_at = clock_timestamp()
  where id = message_id and sender_id = auth.uid()
    and public.is_couple_member(couple_id) and deleted_at is null;
  if not found and not exists (
    select 1 from public.couple_messages
    where id = message_id and sender_id = auth.uid()
      and public.is_couple_member(couple_id) and deleted_at is not null
  ) then
    raise exception 'You can only delete your own notes.';
  end if;
end;
$$;

create or replace function public.stamp_message_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at = now();
  new.edited_at = null;
  new.deleted_at = null;
  return new;
end;
$$;

drop trigger if exists stamp_message on public.couple_messages;
create trigger stamp_message before insert on public.couple_messages
  for each row execute function public.stamp_message_insert();

revoke all on function public.edit_couple_message(uuid, text, timestamptz), public.delete_couple_message(uuid) from public;
grant execute on function public.edit_couple_message(uuid, text, timestamptz), public.delete_couple_message(uuid) to authenticated;

commit;

begin;

alter table public.couples add column if not exists score_round uuid not null default gen_random_uuid();
alter table public.love_events add column if not exists round_id uuid;
update public.love_events as event set round_id = couple.score_round
from public.couples as couple where event.couple_id = couple.id and event.round_id is null;
alter table public.love_events alter column round_id set not null;
create index if not exists love_events_round_index on public.love_events (couple_id, round_id, created_at desc);

create or replace function public.stamp_love_round() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_couple_member(new.couple_id) or new.actor_id <> auth.uid() then
    raise exception 'Not a member';
  end if;
  select score_round into new.round_id from public.couples
  where id = new.couple_id for update;
  return new;
end;
$$;

drop trigger if exists stamp_love_round on public.love_events;
create trigger stamp_love_round before insert on public.love_events
  for each row execute function public.stamp_love_round();

create or replace function public.couple_score(target uuid) returns jsonb
language sql stable security invoker set search_path = '' as $$
  select jsonb_build_object('good', count(*) filter (where event.kind = 'love'), 'bad', count(*) filter (where event.kind = 'pout'))
  from public.love_events as event
  join public.couples as couple on couple.id = event.couple_id and couple.score_round = event.round_id
  where event.couple_id = target and public.is_couple_member(target);
$$;

create or replace function public.reset_couple_score(target uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_couple_member(target) then
    raise exception 'Not a member';
  end if;
  update public.couples set score_round = gen_random_uuid() where id = target;
end;
$$;

revoke all on function public.stamp_love_round(), public.reset_couple_score(uuid) from public;
grant execute on function public.reset_couple_score(uuid) to authenticated;

commit;

begin;

alter table public.couple_messages add column if not exists delivered_at timestamptz;
alter table public.couple_messages add column if not exists read_at timestamptz;

create or replace function public.acknowledge_couple_messages(target uuid, message_versions jsonb, mark_seen boolean default false) returns void
language plpgsql security definer set search_path = '' as $$
declare receipt_time timestamptz := clock_timestamp();
begin
  if not public.is_couple_member(target) then raise exception 'Not a member'; end if;
  if jsonb_typeof(message_versions) is distinct from 'array' then raise exception 'Expected message versions'; end if;
  if jsonb_array_length(message_versions) > 20 then raise exception 'Too many notes'; end if;
  update public.couple_messages as message
  set delivered_at = coalesce(message.delivered_at, receipt_time),
      read_at = case when mark_seen then coalesce(message.read_at, receipt_time) else message.read_at end
  from jsonb_to_recordset(message_versions) as receipt(id uuid, version timestamptz)
  where message.id = receipt.id and message.couple_id = target
    and message.sender_id <> auth.uid() and message.deleted_at is null
    and coalesce(message.edited_at, message.created_at) = receipt.version
    and (message.delivered_at is null or (mark_seen and message.read_at is null));
end;
$$;

create or replace function public.edit_couple_message(message_id uuid, new_body text, expected_edited_at timestamptz default null) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if char_length(btrim(new_body)) not between 1 and 2000 or new_body is null then
    raise exception 'Please write a message of 1–2000 characters.';
  end if;
  update public.couple_messages
  set body = btrim(new_body), edited_at = clock_timestamp(), delivered_at = null, read_at = null
  where id = message_id and sender_id = auth.uid()
    and public.is_couple_member(couple_id) and deleted_at is null
    and edited_at is not distinct from expected_edited_at;
  if not found then raise exception 'This note changed or is no longer available. Refresh before editing again.'; end if;
end;
$$;

create or replace function public.stamp_message_insert() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.created_at = now();
  new.edited_at = null;
  new.deleted_at = null;
  new.delivered_at = null;
  new.read_at = null;
  return new;
end;
$$;

create table if not exists public.couple_activity (
  couple_id uuid not null references public.couples(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  device_id uuid not null,
  sequence bigint not null check (sequence >= 0),
  is_active boolean not null,
  last_active_at timestamptz not null default now(),
  primary key (couple_id, user_id, device_id)
);
alter table public.couple_activity enable row level security;
revoke all on public.couple_activity from anon, authenticated;

create or replace function public.touch_couple_activity(target uuid, device uuid, active_now boolean, activity_sequence bigint) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_couple_member(target) then raise exception 'Not a member'; end if;
  if device is null or active_now is null or activity_sequence is null or activity_sequence < 0 then raise exception 'Invalid activity'; end if;
  insert into public.couple_activity (couple_id, user_id, device_id, sequence, is_active, last_active_at)
  values (target, auth.uid(), device, activity_sequence, active_now, clock_timestamp())
  on conflict (couple_id, user_id, device_id) do update
  set sequence = excluded.sequence, is_active = excluded.is_active, last_active_at = excluded.last_active_at
  where excluded.sequence > public.couple_activity.sequence;
  delete from public.couple_activity where couple_id = target and user_id = auth.uid()
    and last_active_at < clock_timestamp() - interval '7 days';
end;
$$;

create or replace function public.get_partner_activity(target uuid) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare server_time timestamptz := clock_timestamp();
begin
  if not public.is_couple_member(target) then raise exception 'Not a member'; end if;
  return (
    select jsonb_build_object(
      'online', coalesce(bool_or(is_active and last_active_at > server_time - interval '75 seconds'), false),
      'last_active_at', max(last_active_at), 'server_now', server_time
    ) from public.couple_activity where couple_id = target and user_id <> auth.uid()
  );
end;
$$;

revoke all on function public.acknowledge_couple_messages(uuid, jsonb, boolean), public.touch_couple_activity(uuid, uuid, boolean, bigint), public.get_partner_activity(uuid) from public;
grant execute on function public.acknowledge_couple_messages(uuid, jsonb, boolean), public.touch_couple_activity(uuid, uuid, boolean, bigint), public.get_partner_activity(uuid) to authenticated;

commit;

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

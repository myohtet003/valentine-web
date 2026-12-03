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

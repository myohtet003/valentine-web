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

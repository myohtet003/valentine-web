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

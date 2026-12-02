alter table public.cards add column if not exists available_at timestamptz;
alter table public.star_players add column if not exists available_at timestamptz;

create or replace function public._tang_challenge_opens_at() returns timestamptz
language sql immutable as $$ select timestamptz '2026-11-29 19:00:00+08' $$;
revoke all on function public._tang_challenge_opens_at() from public, anon, authenticated;

insert into public.star_players (id, name, available_at)
values ('tang-zhan', '汤霑', public._tang_challenge_opens_at())
on conflict (id) do update set name = excluded.name, available_at = excluded.available_at;

insert into public.cards (id, kind, name, team, number, ovr, rarity, art, manual, active, available_at)
values ('x-tang-zhan', 'player', '汤霑', 'g2-1', 13, 98, 'legend',
  '{"src":"players/cards/tang-zhan-lightning.webp","w":720,"h":991,"plate":[360,829,0.83]}',
  true, true, public._tang_challenge_opens_at())
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, manual = true, active = true,
  available_at = excluded.available_at;

alter policy star_players_read on public.star_players
  using (available_at is null or available_at <= now());

create or replace function public._check_player_release() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if exists (select 1 from star_players where id = new.player_id and available_at > now()) then
    raise exception 'player not yet available';
  end if;
  return new;
end $$;
revoke all on function public._check_player_release() from public, anon, authenticated;

drop trigger if exists check_player_release on public.player_ratings;
create trigger check_player_release before insert or update on public.player_ratings
for each row execute function public._check_player_release();

drop trigger if exists check_player_release on public.player_comments;
create trigger check_player_release before insert or update on public.player_comments
for each row execute function public._check_player_release();

create or replace function public._draw_legend_card() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  teacher constant text := 'x-liu-peihang';
  tang constant text := 'x-tang-zhan';
  teacher_active boolean;
  tang_active boolean;
  roll double precision := random();
  selected text;
begin
  select exists (
    select 1 from cards where id = teacher and active and rarity = 'legend' and art is not null
      and (available_at is null or available_at <= now())
  ) into teacher_active;
  select exists (
    select 1 from cards where id = tang and active and rarity = 'legend' and art is not null
      and (available_at is null or available_at <= now())
  ) into tang_active;

  if tang_active and roll < 0.0005 then return tang; end if;
  if teacher_active and roll < (case when tang_active then 0.003 else 0.0025 end) then
    return teacher;
  end if;

  select id into selected from cards
  where id not in (teacher, tang) and active and rarity = 'legend' and art is not null
    and (available_at is null or available_at <= now())
  order by random() limit 1;
  if selected is null and teacher_active then return teacher; end if;
  return selected;
end $$;
revoke all on function public._draw_legend_card() from public, anon, authenticated;

create table if not exists public.tang_challenge_winner (
  singleton boolean primary key default true check (singleton),
  name text not null,
  claimed_at timestamptz not null default clock_timestamp()
);
alter table public.tang_challenge_winner enable row level security;
revoke all on public.tang_challenge_winner from public, anon, authenticated;

create or replace function public._award_tang_challenge() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if now() < _tang_challenge_opens_at() then return new; end if;

  insert into tang_challenge_winner (name)
  values (coalesce(
    (select nullif(btrim(nick), '') from card_wallet where device = new.device),
    (select nullif(btrim(nick), '') from picks where device = new.device order by updated_at desc limit 1),
    (select name from accounts where device = new.device),
    '球迷 ' || upper(substr(md5(new.device), 1, 6))
  ))
  on conflict (singleton) do nothing;
  if found then
    insert into coin_grants (device, amount, reason) values (new.device, 1000, '寻找汤霑挑战首抽奖励');
  end if;
  return new;
end $$;
revoke all on function public._award_tang_challenge() from public, anon, authenticated;

drop trigger if exists award_tang_challenge on public.card_packs;
create trigger award_tang_challenge after insert on public.card_packs
for each row when ('x-tang-zhan' = any (new.cards))
execute function public._award_tang_challenge();

drop trigger if exists award_tang_challenge on public.legend_pack_receipts;
create trigger award_tang_challenge after insert on public.legend_pack_receipts
for each row when (new.card->>'id' = 'x-tang-zhan')
execute function public._award_tang_challenge();

create or replace function public.get_tang_challenge() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'opensAt', _tang_challenge_opens_at(),
    'open', now() >= _tang_challenge_opens_at(),
    'winner', (select json_build_object('name', name, 'at', claimed_at) from tang_challenge_winner)
  )
$$;
revoke all on function public.get_tang_challenge() from public;
grant execute on function public.get_tang_challenge() to anon, authenticated;

create or replace view public.player_stats as
with r as (
  select player_id, score,
         count(*) over (partition by player_id) as cnt,
         row_number() over (partition by player_id order by score, updated_at) as rk
  from public.player_ratings
)
select p.id as player_id,
       coalesce(max(r.cnt), 0)::int as cnt,
       coalesce(max(p.score_override), round(coalesce(avg(r.score) filter (
         where r.cnt < 20 or (r.rk > floor(r.cnt * 0.1) and r.rk <= r.cnt - floor(r.cnt * 0.1))
       ), 0) * 2, 1)) as score10,
       count(*) filter (where r.score = 5)::int as s5,
       count(*) filter (where r.score = 4)::int as s4,
       count(*) filter (where r.score = 3)::int as s3,
       count(*) filter (where r.score = 2)::int as s2,
       count(*) filter (where r.score = 1)::int as s1
from public.star_players p
left join r on r.player_id = p.id
where p.available_at is null or p.available_at <= now()
group by p.id;

create or replace view public.card_catalog as
select c.id, c.kind, c.name, c.team, c.number, c.ovr, c.rarity, c.art,
       (select count(*) from public.card_owned o where o.card_id = c.id)::int as owners
from public.cards c where c.active and (c.available_at is null or c.available_at <= now())
order by case c.rarity when 'legend' then 0 when 'epic' then 1 when 'rare' then 2 else 3 end, c.ovr desc, c.id;

create or replace function public.craft_card(p_device text, p_card text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); c record; cost int; old int; w record;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('cf:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  select * into c from cards where id = p_card and active and (available_at is null or available_at <= now());
  if not found then raise exception 'no card'; end if;
  cost := _craft_cost(c.rarity);
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  select * into w from card_wallet where device = p_device for update;
  if w.dust < cost then raise exception 'no dust %', w.dust; end if;
  select cnt into old from card_owned where device = p_device and card_id = p_card;
  if old >= 4 then raise exception 'maxed'; end if;
  update card_wallet set dust = dust - cost, updated_at = now() where device = p_device;
  insert into card_owned(device, card_id, cnt) values (p_device, p_card, 1)
  on conflict (device, card_id) do update set cnt = card_owned.cnt + 1;
  return my_cards(p_device);
end $$;

-- v17 五虎卡牌：虎币开卡包 → 收藏 / 升星 / 虎魄合成 → 组 5 人阵容，阵容里球员所在班赢球得分
--
-- 卡池（cards）：
--   球员卡 'p-<全明星候选人 id>'：得票 ≥ 3 的候选人自动生成（_cards_sync），票数决定稀有度和总评（75~95）；
--     用户做好卡面的球员把 manual 设为 true、填 art / rarity / ovr，自动同步不再改它
--   班级卡 't-<班级 id>'：24 个班，普通
-- 开包：40 虎币 3 张；前两张 传奇 2% / 史诗 8% / 稀有 25% / 普通 65%，第三张至少稀有（传奇 4% / 史诗 16% / 稀有 80%）；
--   连续 9 包没出传奇，第 10 包第三张必出传奇；每台设备每天 5 包、同一网络每天 30 包
-- 重复卡：升星（最多 ★3）并给虎魄；满星后再重复给双倍虎魄；虎魄可以合成指定的卡
-- 阵容：最多 5 张；卡放进阵容之后开始的比赛才算分；所属班级每赢一场 10 分 + 稀有度加成（稀有 2 / 史诗 4 / 传奇 6）+ 每颗星 1 分；
--   换下的卡已得的分存进 banked，不会丢
-- 虎币：新增 coin_spend 记录花费，_wallets 的 balance 扣掉花费；虎币榜改按「累计虎币」（余额 + 已花）排，花了也不掉名次

create table if not exists public.cards (
  id text primary key,
  kind text not null check (kind in ('player', 'team')),
  name text not null,
  team text not null,
  number int,
  ovr int not null,
  rarity text not null check (rarity in ('legend', 'epic', 'rare', 'common')),
  art jsonb,
  nominee_id bigint,
  manual boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.cards enable row level security;
revoke all on public.cards from anon, authenticated;

-- 不自动做卡的候选人（恶搞提名 / 本人没同意）
create table if not exists public.card_exclude (nominee_id bigint primary key, why text);
alter table public.card_exclude enable row level security;
revoke all on public.card_exclude from anon, authenticated;
insert into public.card_exclude(nominee_id, why) values
  (61, '恶搞提名（黑闪）'), (57, '恶搞提名（光头强）'), (30, '侯昆仑：先问本人')
on conflict do nothing;

create table if not exists public.card_owned (
  device text not null,
  card_id text not null references public.cards(id),
  cnt int not null default 1,
  first_at timestamptz not null default now(),
  primary key (device, card_id)
);
alter table public.card_owned enable row level security;
revoke all on public.card_owned from anon, authenticated;

create table if not exists public.card_wallet (
  device text primary key,
  dust int not null default 0,
  pity int not null default 0,
  packs int not null default 0,
  banked int not null default 0,
  nick text,
  team text,
  updated_at timestamptz not null default now()
);
alter table public.card_wallet enable row level security;
revoke all on public.card_wallet from anon, authenticated;

create table if not exists public.card_packs (
  id bigserial primary key,
  device text not null,
  ip text,
  at timestamptz not null default now(),
  cards text[] not null,
  cost int not null
);
create index if not exists card_packs_device_at on public.card_packs (device, at);
create index if not exists card_packs_ip_at on public.card_packs (ip, at);
alter table public.card_packs enable row level security;
revoke all on public.card_packs from anon, authenticated;

create table if not exists public.coin_spend (
  id bigserial primary key,
  device text not null,
  amount int not null check (amount > 0),
  reason text not null,
  ip text,
  at timestamptz not null default now()
);
create index if not exists coin_spend_device on public.coin_spend (device);
alter table public.coin_spend enable row level security;
revoke all on public.coin_spend from anon, authenticated;

create table if not exists public.lineup_slots (
  device text not null,
  slot int not null check (slot between 1 and 5),
  card_id text not null references public.cards(id),
  since timestamptz not null default now(),
  primary key (device, slot)
);
alter table public.lineup_slots enable row level security;
revoke all on public.lineup_slots from anon, authenticated;

-- ---------------- 虎币：扣掉花费 ----------------
create or replace view public._wallets as
with devs as (
  select device from public.picks union select device from public.coin_daily union select device from public.coin_spend
), n as (
  select device, sum(net)::int as net, count(*) filter (where settled)::int as settled, count(*) filter (where hit)::int as hits,
         coalesce(sum(stake) filter (where settled and not hit), 0)::int as lost, coalesce(sum(stake) filter (where not settled), 0)::int as locked
  from public._pick_net group by device
), d as (
  select device, count(*)::int as days from public.coin_daily group by device
), s as (
  select device, sum(amount)::int as spent from public.coin_spend group by device
)
select v.device,
       100 + coalesce(d.days, 0) * 20 + coalesce(n.net, 0) + coalesce(cb.bonus, 0) - coalesce(s.spent, 0) as balance,
       coalesce(n.settled, 0) as settled, coalesce(n.hits, 0) as hits, coalesce(n.lost, 0) as lost, coalesce(n.locked, 0) as locked,
       (select p.nick from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as nick,
       (select p.team from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as team,
       coalesce(s.spent, 0) as spent
from devs v left join n on n.device = v.device left join d on d.device = v.device
left join public._champ_bonus cb on cb.device = v.device left join s on s.device = v.device;
revoke all on public._wallets from anon, authenticated, public;

create or replace view public.pick_board as
select nick, team, settled, hits, balance + spent as coins, rank() over (order by balance + spent desc) as rk
from public._wallets where settled >= 1 and nick is not null
order by balance + spent desc, hits desc limit 30;
grant select on public.pick_board to anon, authenticated;

create or replace view public.pick_class_board as
select team, count(*)::int as fans, round(avg(balance + spent), 0)::int as avg_coins,
       round(sum(hits)::numeric / nullif(sum(settled), 0)::numeric * 100)::int as hit_rate
from public._wallets where team is not null and settled >= 1
group by team having count(*) >= 3
order by round(avg(balance + spent), 0)::int desc;
grant select on public.pick_class_board to anon, authenticated;

-- ---------------- 卡池同步 ----------------
create or replace function public._cards_sync() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into cards(id, kind, name, team, ovr, rarity, nominee_id)
  select 'p-' || n.id, 'player', n.name, n.team,
         75 + (least(v.cnt, 60) * 20 / 60),
         case when v.cnt >= 30 then 'epic' when v.cnt >= 10 then 'rare' else 'common' end,
         n.id
  from allstar_nominees n
  join (select nominee_id, count(*)::int as cnt from allstar_votes group by nominee_id) v on v.nominee_id = n.id
  where not n.hidden and v.cnt >= 3 and n.id not in (select nominee_id from card_exclude)
  on conflict (id) do update set
    name = case when cards.manual then cards.name else excluded.name end,
    team = case when cards.manual then cards.team else excluded.team end,
    ovr = case when cards.manual then cards.ovr else excluded.ovr end,
    rarity = case when cards.manual then cards.rarity else excluded.rarity end,
    active = true;
  update cards set active = false
  where kind = 'player' and not manual
    and (nominee_id in (select id from allstar_nominees where hidden) or nominee_id in (select nominee_id from card_exclude));
  insert into settings(key, value) values ('cards_synced_at', now()::text)
  on conflict (key) do update set value = excluded.value;
end $$;

-- 班级卡
insert into public.cards(id, kind, name, team, ovr, rarity)
select 't-' || g || '-' || c, 'team', (case g when 'g1' then '高一' else '高二' end) || c || '班', g || '-' || c, 80, 'common'
from unnest(array['g1', 'g2']) g, generate_series(1, 12) c
on conflict (id) do nothing;

-- 三张传奇球星卡（用户做的卡面）
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('p-3', 'player', '康睿', 'g2-5', null, 95, 'legend', '{"src":"players/cards/kang-rui.webp","w":720,"h":924,"logo":[617,805,52],"plate":[350,805]}', 3, true),
  ('p-4', 'player', '娄家皓', 'g2-9', null, 95, 'legend', '{"src":"players/cards/lou-jiahao.webp","w":720,"h":1055,"logo":[640,940,52],"plate":[345,940]}', 4, true),
  ('p-14', 'player', '杨轩雨', 'g2-9', 23, 100, 'legend', '{"src":"players/cards/yang-xuanyu.webp","w":720,"h":962,"logo":[622,822,52],"plate":[350,822]}', 14, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

select public._cards_sync();

-- ---------------- 公开视图 ----------------
create or replace view public.card_catalog as
select c.id, c.kind, c.name, c.team, c.number, c.ovr, c.rarity, c.art,
       (select count(*) from public.card_owned o where o.card_id = c.id)::int as owners
from public.cards c where c.active
order by case c.rarity when 'legend' then 0 when 'epic' then 1 when 'rare' then 2 else 3 end, c.ovr desc, c.id;
grant select on public.card_catalog to anon, authenticated;

create or replace function public._rarity_bonus(r text) returns int language sql immutable as $$
  select case r when 'legend' then 6 when 'epic' then 4 when 'rare' then 2 else 0 end
$$;
grant execute on function public._rarity_bonus(text) to anon, authenticated;

-- 某张卡从 since 到现在挣的分
create or replace function public._slot_points(p_card text, p_since timestamptz, p_stars int) returns int
language sql stable security definer set search_path = public as $$
  select coalesce(sum(10 + _rarity_bonus(c.rarity) + p_stars), 0)::int
  from cards c join pick_games g on (g.a = c.team or g.b = c.team)
  where c.id = p_card and g.a_score is not null and g.b_score is not null and g.a_score <> g.b_score and g.start_at > p_since
    and ((g.a = c.team and g.a_score > g.b_score) or (g.b = c.team and g.b_score > g.a_score))
$$;
grant execute on function public._slot_points(text, timestamptz, int) to anon, authenticated;

create or replace view public._lineup_points as
select w.device, w.nick, w.team, w.banked + coalesce(sum(_slot_points(s.card_id, s.since, least(o.cnt, 4) - 1)), 0)::int as pts,
       count(s.*)::int as size
from public.card_wallet w
left join public.lineup_slots s on s.device = w.device
left join public.card_owned o on o.device = s.device and o.card_id = s.card_id
group by w.device, w.nick, w.team, w.banked;
revoke all on public._lineup_points from anon, authenticated, public;

create or replace view public.lineup_board as
select p.nick, p.team, p.pts, rank() over (order by p.pts desc) as rk,
       (select array_agg(c.name order by s.slot) from public.lineup_slots s join public.cards c on c.id = s.card_id where s.device = p.device) as cards,
       (select count(*) from public.card_owned o where o.device = p.device)::int as uniq
from public._lineup_points p
where p.size > 0 and p.nick is not null
order by p.pts desc, uniq desc limit 50;
grant select on public.lineup_board to anon, authenticated;

create or replace view public.collection_board as
select coalesce(w.nick, (select p.nick from public.picks p where p.device = w.device order by p.updated_at desc limit 1)) as nick,
       coalesce(w.team, (select p.team from public.picks p where p.device = w.device order by p.updated_at desc limit 1)) as team,
       count(o.*)::int as uniq,
       count(o.*) filter (where c.rarity = 'legend')::int as legends,
       coalesce(sum(least(o.cnt, 4) - 1), 0)::int as stars
from public.card_wallet w join public.card_owned o on o.device = w.device join public.cards c on c.id = o.card_id
group by w.device, w.nick, w.team
having coalesce(w.nick, (select p.nick from public.picks p where p.device = w.device order by p.updated_at desc limit 1)) is not null
order by count(o.*) desc, count(o.*) filter (where c.rarity = 'legend') desc limit 30;
grant select on public.collection_board to anon, authenticated;

-- ---------------- RPC ----------------
create or replace function public._dust_for(r text, maxed boolean) returns int language sql immutable as $$
  select (case r when 'legend' then 100 when 'epic' then 40 when 'rare' then 15 else 5 end) * (case when maxed then 2 else 1 end)
$$;
create or replace function public._craft_cost(r text) returns int language sql immutable as $$
  select case r when 'legend' then 800 when 'epic' then 320 when 'rare' then 120 else 40 end
$$;

create or replace function public._pick_rarity(p_slot int, p_force_legend boolean) returns text language plpgsql volatile as $$
declare x float := random();
begin
  if p_force_legend then return 'legend'; end if;
  if p_slot < 3 then
    return case when x < 0.02 then 'legend' when x < 0.10 then 'epic' when x < 0.35 then 'rare' else 'common' end;
  end if;
  return case when x < 0.04 then 'legend' when x < 0.20 then 'epic' else 'rare' end;
end $$;

create or replace function public._draw_card(p_rarity text) returns text language plpgsql volatile security definer set search_path = public as $$
declare r text := p_rarity; v text; order_list text[] := array['legend', 'epic', 'rare', 'common']; i int;
begin
  i := array_position(order_list, r);
  while i <= 4 loop
    select id into v from cards where active and rarity = order_list[i] order by random() limit 1;
    if v is not null then return v; end if;
    i := i + 1;
  end loop;
  raise exception 'empty pool';
end $$;

create or replace function public.my_cards(p_device text) returns json
language plpgsql stable security definer set search_path = public as $$
declare w record; today timestamptz := date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai'; res json;
begin
  if not _valid_device(p_device) then
    return json_build_object('owned', '[]'::json, 'dust', 0, 'pity', 0, 'today', 0, 'balance', 100, 'lineup', '[]'::json, 'pts', 0);
  end if;
  select * into w from card_wallet where device = p_device;
  select json_build_object(
    'owned', coalesce((select json_agg(json_build_object('id', card_id, 'cnt', cnt)) from card_owned where device = p_device), '[]'::json),
    'dust', coalesce(w.dust, 0), 'pity', coalesce(w.pity, 0), 'packs', coalesce(w.packs, 0),
    'today', (select count(*) from card_packs where device = p_device and at >= today),
    'balance', _balance(p_device),
    'nick', w.nick, 'team', w.team,
    'lineup', coalesce((select json_agg(json_build_object('slot', slot, 'id', card_id, 'since', since) order by slot) from lineup_slots where device = p_device), '[]'::json),
    'pts', coalesce((select pts from _lineup_points where device = p_device), 0),
    'rk', (select rk from (select device, rank() over (order by pts desc) rk from _lineup_points where size > 0) x where x.device = p_device)
  ) into res;
  return res;
end $$;

create or replace function public.open_pack(p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); today timestamptz := date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai';
  cost int := 40; w record; got text[] := '{}'; out json[] := '{}'; r text; cid text; c record; old int; gain int; total_gain int := 0;
  legend_hit boolean := false; force boolean; i int; synced text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('op:m:' || p_device, interval '1 minute', 6, 1) = 0 then raise exception 'too fast'; end if;
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  select * into w from card_wallet where device = p_device for update;
  if (select count(*) from card_packs where device = p_device and at >= today) >= 5 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and (select count(*) from card_packs where ip = v_ip and at >= today) >= 30 then raise exception 'ip limit'; end if;
  if _balance(p_device) < cost then raise exception 'no coins %', _balance(p_device); end if;

  -- 卡池每 10 分钟跟全明星票数同步一次
  select value into synced from settings where key = 'cards_synced_at';
  if synced is null or synced::timestamptz < now() - interval '10 minutes' then perform _cards_sync(); end if;

  insert into coin_spend(device, amount, reason, ip) values (p_device, cost, 'pack', v_ip);

  for i in 1..3 loop
    force := (i = 3 and not legend_hit and w.pity >= 9);
    r := _pick_rarity(i, force);
    cid := _draw_card(r);
    select * into c from cards where id = cid;
    if c.rarity = 'legend' then legend_hit := true; end if;
    select cnt into old from card_owned where device = p_device and card_id = cid;
    if old is null then
      insert into card_owned(device, card_id, cnt) values (p_device, cid, 1);
      gain := 0;
    elsif old < 4 then
      update card_owned set cnt = cnt + 1 where device = p_device and card_id = cid;
      gain := _dust_for(c.rarity, false);
    else
      gain := _dust_for(c.rarity, true);
    end if;
    total_gain := total_gain + gain;
    got := got || cid;
    out := out || json_build_object('id', cid, 'rarity', c.rarity, 'isNew', old is null, 'stars', least(coalesce(old, 0) + 1, 4) - 1, 'dust', gain);
  end loop;

  update card_wallet set dust = dust + total_gain, packs = packs + 1,
    pity = case when legend_hit then 0 else pity + 1 end, updated_at = now()
  where device = p_device;
  insert into card_packs(device, ip, cards, cost) values (p_device, v_ip, got, cost);

  return json_build_object('cards', array_to_json(out), 'me', my_cards(p_device));
end $$;

create or replace function public.craft_card(p_device text, p_card text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); c record; cost int; old int; w record;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('cf:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  select * into c from cards where id = p_card and active;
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

create or replace function public.set_lineup(p_device text, p_nick text, p_team text, p_cards text[]) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_nick text := _clean(p_nick, 16); i int; cur record; n int := coalesce(array_length(p_cards, 1), 0); earned int;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('lu:m:' || p_device, interval '1 minute', 20, 1) = 0 then raise exception 'too fast'; end if;
  if n > 5 then raise exception 'too many'; end if;
  if (select count(distinct x) from unnest(p_cards) x) <> n then raise exception 'duplicate'; end if;
  if exists (select 1 from unnest(p_cards) x where x not in (select card_id from card_owned where device = p_device)) then raise exception 'not owned'; end if;
  if p_team <> '' and p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if char_length(v_nick) = 0 then raise exception 'empty'; end if;
  perform _check_text(v_nick, '');
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  update card_wallet set nick = v_nick, team = nullif(p_team, ''), updated_at = now() where device = p_device;
  -- 换下 / 撤下的卡：已得分存进 banked
  for cur in select s.slot, s.card_id, s.since, least(o.cnt, 4) - 1 as stars from lineup_slots s
             left join card_owned o on o.device = s.device and o.card_id = s.card_id where s.device = p_device loop
    if cur.slot > n or p_cards[cur.slot] is distinct from cur.card_id then
      earned := _slot_points(cur.card_id, cur.since, coalesce(cur.stars, 0));
      update card_wallet set banked = banked + earned where device = p_device;
      delete from lineup_slots where device = p_device and slot = cur.slot;
    end if;
  end loop;
  for i in 1..n loop
    insert into lineup_slots(device, slot, card_id, since) values (p_device, i, p_cards[i], now())
    on conflict (device, slot) do nothing;
  end loop;
  return my_cards(p_device);
end $$;

-- 首页统计加两项
create or replace view public.home_stats as select
  (select coalesce(sum(count), 0) from public.cheers)::bigint as cheers,
  (select count(*) from public.comments where not hidden and created_at >= date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai')::int as comments_today,
  (select count(*) from public.comments where not hidden)::int as comments,
  (select count(*) from public.picks)::int as picks,
  (select count(distinct device) from public.picks)::int as pickers,
  (select count(*) from public.allstar_nominees where not hidden)::int as allstars,
  (select count(*) from public.allstar_votes)::int as allstar_votes,
  (select count(*) from public.player_ratings)::int as ratings,
  (select count(*) from public.champ_picks)::int as champ_picks,
  (select count(*) from public.card_packs)::int as packs,
  (select count(distinct device) from public.card_packs)::int as collectors;
grant select on public.home_stats to anon, authenticated;

revoke all on function public._cards_sync() from public, anon, authenticated;
revoke all on function public._pick_rarity(int, boolean) from public, anon, authenticated;
revoke all on function public._draw_card(text) from public, anon, authenticated;
revoke all on function public._dust_for(text, boolean) from public, anon, authenticated;
revoke all on function public._craft_cost(text) from public, anon, authenticated;
revoke all on function public.my_cards(text) from public;
revoke all on function public.open_pack(text) from public;
revoke all on function public.craft_card(text, text) from public;
revoke all on function public.set_lineup(text, text, text, text[]) from public;
grant execute on function public.my_cards(text) to anon, authenticated;
grant execute on function public.open_pack(text) to anon, authenticated;
grant execute on function public.craft_card(text, text) to anon, authenticated;
grant execute on function public.set_lineup(text, text, text, text[]) to anon, authenticated;

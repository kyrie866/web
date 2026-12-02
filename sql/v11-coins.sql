-- =====================================================================
--  五虎杯 · v11 竞猜虎币（虚拟积分，不能兑换任何东西）
--  每台设备起始 100 虎币；每天签到 +20；押注 10–200 虎币
--  结算：彩池分钱——押对的人按押注比例分掉这场的全部虎币；分差也押对再奖押注的一半
--  押错 = 押的虎币没了；虎币不够就押不了，第二天签到再来
--  冠军竞猜押对：+200
-- =====================================================================
alter table public.picks add column if not exists stake int not null default 10;
alter table public.picks drop constraint if exists picks_stake_check;
alter table public.picks add constraint picks_stake_check check (stake between 10 and 200);

create table if not exists public.coin_daily (device text not null, day date not null, ip text, primary key (device, day));
alter table public.coin_daily enable row level security;
revoke all on public.coin_daily from anon, authenticated;

-- 每场每注的盈亏（未结算 = 押注被冻结，记为 -stake）
create or replace view public._pick_net as
with pool as (
  select game_no, sum(stake) as total, sum(stake) filter (where side = 'a') as a_pool, sum(stake) filter (where side = 'b') as b_pool
  from public.picks group by game_no
)
select p.device, p.game_no, p.side, p.margin, p.stake,
       (g.a_score is not null and g.b_score is not null and g.a_score <> g.b_score) as settled,
       (g.a_score is not null and p.side = case when g.a_score > g.b_score then 'a' else 'b' end) as hit,
       case
         when g.a_score is null or g.b_score is null or g.a_score = g.b_score then -p.stake
         when p.side = case when g.a_score > g.b_score then 'a' else 'b' end then
           floor(p.stake::numeric * pool.total / nullif(case when g.a_score > g.b_score then pool.a_pool else pool.b_pool end, 0))::int - p.stake
           + case when p.margin = public._margin_bucket(g.a_score - g.b_score) then p.stake / 2 else 0 end
         else -p.stake
       end as net
from public.picks p join public.pick_games g on g.no = p.game_no join pool on pool.game_no = p.game_no;
revoke all on public._pick_net from anon, authenticated, public;

-- 冠军竞猜奖励：决赛（26 高一、28 高二）结束后押中的 +200
create or replace view public._champ_bonus as
select c.device, count(*)::int * 200 as bonus
from public.champ_picks c join public.pick_games g on g.no = case c.grade when 'g1' then 26 else 28 end
where g.a_score is not null and g.b_score is not null and g.a_score <> g.b_score
  and c.team = case when g.a_score > g.b_score then g.a else g.b end
group by c.device;
revoke all on public._champ_bonus from anon, authenticated, public;

-- 每台设备的钱包（参与过竞猜或签到过的设备）
create or replace view public._wallets as
with devs as (select device from public.picks union select device from public.coin_daily),
n as (select device, sum(net)::int as net, count(*) filter (where settled)::int as settled, count(*) filter (where hit)::int as hits,
             coalesce(sum(stake) filter (where settled and not hit), 0)::int as lost, coalesce(sum(stake) filter (where not settled), 0)::int as locked
      from public._pick_net group by device),
d as (select device, count(*)::int as days from public.coin_daily group by device)
select v.device,
       100 + coalesce(d.days, 0) * 20 + coalesce(n.net, 0) + coalesce(cb.bonus, 0) as balance,
       coalesce(n.settled, 0) as settled, coalesce(n.hits, 0) as hits, coalesce(n.lost, 0) as lost, coalesce(n.locked, 0) as locked,
       (select nick from public.picks p where p.device = v.device order by updated_at desc limit 1) as nick,
       (select team from public.picks p where p.device = v.device order by updated_at desc limit 1) as team
from devs v left join n on n.device = v.device left join d on d.device = v.device left join public._champ_bonus cb on cb.device = v.device;
revoke all on public._wallets from anon, authenticated, public;

create or replace function public._balance(p_device text) returns int language sql stable as $$
  select coalesce((select balance from _wallets where device = p_device), 100)
$$;
revoke all on function public._balance(text) from public, anon, authenticated;

-- 签到：每天（北京时间）+20
create or replace function public.claim_daily(p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); today date := (now() at time zone 'Asia/Shanghai')::date;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if v_ip <> 'unknown' and _take('cd2:h:' || v_ip, interval '1 hour', 300, 1) = 0 then raise exception 'too busy'; end if;
  insert into coin_daily(device, day, ip) values (p_device, today, v_ip) on conflict do nothing;
  return my_wallet(p_device);
end $$;

create or replace function public.my_wallet(p_device text) returns json
language sql security definer set search_path = public stable as $$
  select json_build_object(
    'balance', coalesce(w.balance, 100), 'settled', coalesce(w.settled, 0), 'hits', coalesce(w.hits, 0),
    'lost', coalesce(w.lost, 0), 'locked', coalesce(w.locked, 0),
    'claimed', exists (select 1 from coin_daily where device = p_device and day = (now() at time zone 'Asia/Shanghai')::date),
    'rk', case when coalesce(w.settled, 0) >= 1 then (select count(*) + 1 from _wallets o where o.settled >= 1 and o.balance > w.balance) end,
    'total', (select count(*) from _wallets where settled >= 1))
  from (select 1) x left join _wallets w on w.device = p_device and _valid_device(p_device)
$$;

-- 押注（新版，带虎币）
create or replace function public.pick_game(p_no int, p_side text, p_margin int, p_stake int, p_nick text, p_team text, p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); gm record; nick text := _clean(p_nick, 16); old int; avail int; res json;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if p_side not in ('a', 'b') or p_margin not between 1 and 3 then raise exception 'bad pick'; end if;
  if p_stake is null or p_stake < 10 or p_stake > 200 then raise exception 'bad stake'; end if;
  if p_team <> '' and p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if char_length(nick) = 0 then raise exception 'empty'; end if;
  perform _check_text(nick, '');
  select * into gm from pick_games where no = p_no;
  if not found or gm.a is null or gm.b is null then raise exception 'not open'; end if;
  if now() >= gm.start_at or gm.a_score is not null or gm.live then raise exception 'locked'; end if;
  if _take('pk:m:' || p_device, interval '1 minute', 20, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('pki:m:' || v_ip, interval '1 minute', 400, 1) = 0 then raise exception 'too busy'; end if;
  -- 押注时顺手签到（当天没签的话）
  insert into coin_daily(device, day, ip) values (p_device, (now() at time zone 'Asia/Shanghai')::date, v_ip) on conflict do nothing;
  select stake into old from picks where device = p_device and game_no = p_no;
  avail := _balance(p_device) + coalesce(old, 0);
  if p_stake > avail then raise exception 'no coins %', avail; end if;
  insert into picks(device, game_no, side, margin, stake, nick, team, ip) values (p_device, p_no, p_side, p_margin, p_stake, nick, nullif(p_team, ''), v_ip)
  on conflict (device, game_no) do update set side = excluded.side, margin = excluded.margin, stake = excluded.stake, nick = excluded.nick,
    team = excluded.team, ip = excluded.ip, updated_at = now();
  select json_build_object('a', count(*) filter (where side = 'a'), 'b', count(*) filter (where side = 'b'),
         'a_pool', coalesce(sum(stake) filter (where side = 'a'), 0), 'b_pool', coalesce(sum(stake) filter (where side = 'b'), 0),
         'balance', _balance(p_device)) into res
  from picks where game_no = p_no;
  return res;
end $$;

-- 旧版接口（缓存里的旧页面还会调）：按 10 虎币押
create or replace function public.pick_game(p_no int, p_side text, p_margin int, p_nick text, p_team text, p_device text) returns json
language sql security definer set search_path = public as $$
  select pick_game(p_no, p_side, p_margin, 10, p_nick, p_team, p_device)
$$;

drop function if exists public.my_picks(text);
create or replace function public.my_picks(p_device text) returns table(game_no int, side char(1), margin smallint, stake int, net int, settled boolean)
language sql security definer set search_path = public stable as $$
  select n.game_no, n.side, n.margin, n.stake, n.net, n.settled from _pick_net n where n.device = p_device and _valid_device(p_device)
$$;

create or replace view public.pick_split as
select g.no as game_no,
       count(p.*) filter (where p.side = 'a')::int as a_cnt, count(p.*) filter (where p.side = 'b')::int as b_cnt,
       coalesce(sum(p.stake) filter (where p.side = 'a'), 0)::int as a_pool, coalesce(sum(p.stake) filter (where p.side = 'b'), 0)::int as b_pool
from public.pick_games g left join public.picks p on p.game_no = g.no
group by g.no;
grant select on public.pick_split to anon, authenticated;

-- 榜单：虎币榜（至少结算 1 场）、毒奶榜（输掉虎币最多）、班级榜（球迷平均虎币，至少 3 人）
drop view if exists public.pick_board;
create view public.pick_board as
select nick, team, settled, hits, balance as coins, rank() over (order by balance desc) as rk
from public._wallets where settled >= 1 and nick is not null
order by balance desc, hits desc limit 30;
grant select on public.pick_board to anon, authenticated;

drop view if exists public.pick_jinx_board;
create view public.pick_jinx_board as
select nick, team, settled, settled - hits as misses, lost
from public._wallets where settled >= 1 and nick is not null and hits * 2 <= settled and lost > 0
order by lost desc, settled - hits desc limit 20;
grant select on public.pick_jinx_board to anon, authenticated;

drop view if exists public.pick_class_board;
create view public.pick_class_board as
select team, count(*)::int as fans, round(avg(balance)::numeric, 0)::int as avg_coins,
       round(sum(hits)::numeric / nullif(sum(settled), 0) * 100)::int as hit_rate
from public._wallets where team is not null and settled >= 1
group by team having count(*) >= 3
order by avg_coins desc;
grant select on public.pick_class_board to anon, authenticated;

revoke all on function public.claim_daily(text) from public, anon, authenticated;
revoke all on function public.my_wallet(text) from public, anon, authenticated;
revoke all on function public.pick_game(int, text, int, int, text, text, text) from public, anon, authenticated;
revoke all on function public.pick_game(int, text, int, text, text, text) from public, anon, authenticated;
revoke all on function public.my_picks(text) from public, anon, authenticated;
grant execute on function public.claim_daily(text) to anon, authenticated;
grant execute on function public.my_wallet(text) to anon, authenticated;
grant execute on function public.pick_game(int, text, int, int, text, text, text) to anon, authenticated;
grant execute on function public.pick_game(int, text, int, text, text, text) to anon, authenticated;
grant execute on function public.my_picks(text) to anon, authenticated;

-- v31：管理员给指定账号发虎币（11-25 深夜，用户：「给南滨第一深情发 400 个虎币」）
-- 新表 coin_grants 记录发放；_wallets 余额加上发放额（新增 granted 列）。
-- 虎币榜 / 班级球迷榜按「余额 + 已花 - 管理员发的」排，发的虎币不算进排名。
create table if not exists public.coin_grants (
  id bigserial primary key,
  device text not null,
  amount int not null check (amount <> 0),
  reason text not null,
  at timestamptz not null default now()
);
create index if not exists coin_grants_device on public.coin_grants (device);
alter table public.coin_grants enable row level security;
revoke all on public.coin_grants from anon, authenticated;

create or replace view public._wallets as
with devs as (
  select device from public.picks union select device from public.coin_daily union select device from public.coin_spend union select device from public.coin_grants
), n as (
  select device, sum(net)::int as net, count(*) filter (where settled)::int as settled, count(*) filter (where hit)::int as hits,
         coalesce(sum(stake) filter (where settled and not hit), 0)::int as lost, coalesce(sum(stake) filter (where not settled), 0)::int as locked
  from public._pick_net group by device
), d as (
  select device, count(*)::int as days,
         sum(case when day >= date '2026-11-25' then 50 else 20 end)::int as daily
  from public.coin_daily group by device
), s as (
  select device, sum(amount)::int as spent from public.coin_spend group by device
), g as (
  select device, sum(amount)::int as granted from public.coin_grants group by device
)
select v.device,
       100 + coalesce(d.daily, 0) + coalesce(n.net, 0) + coalesce(cb.bonus, 0) - coalesce(s.spent, 0) + coalesce(g.granted, 0) as balance,
       coalesce(n.settled, 0) as settled, coalesce(n.hits, 0) as hits, coalesce(n.lost, 0) as lost, coalesce(n.locked, 0) as locked,
       (select p.nick from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as nick,
       (select p.team from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as team,
       coalesce(s.spent, 0) as spent,
       coalesce(g.granted, 0) as granted
from devs v left join n on n.device = v.device left join d on d.device = v.device
left join public._champ_bonus cb on cb.device = v.device left join s on s.device = v.device left join g on g.device = v.device;
revoke all on public._wallets from anon, authenticated, public;

create or replace view public.pick_board as
select nick, team, settled, hits, balance + spent - granted as coins, rank() over (order by balance + spent - granted desc) as rk
from public._wallets where settled >= 1 and nick is not null
order by balance + spent - granted desc, hits desc limit 30;
grant select on public.pick_board to anon, authenticated;

create or replace view public.pick_class_board as
select team, count(*)::int as fans, round(avg(balance + spent - granted), 0)::int as avg_coins,
       round(sum(hits)::numeric / nullif(sum(settled), 0)::numeric * 100)::int as hit_rate
from public._wallets where team is not null and settled >= 1
group by team having count(*) >= 3
order by round(avg(balance + spent - granted), 0)::int desc;
grant select on public.pick_class_board to anon, authenticated;

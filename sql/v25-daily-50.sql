-- v25：每天签到 +20 → +50（11-25 晚，用户：「以后每天签到的虎币给多一点，得五十吧」）
-- 只对 11-25 及以后的签到算 50（今天已经签过的也按 50 补上），之前的签到还是 20，不倒着补发。
-- 虎币余额是 _wallets 视图现算的，所以只改这里；押注时顺手签到（place_pick）也走同一张 coin_daily 表。
create or replace view public._wallets as
with devs as (
  select device from public.picks union select device from public.coin_daily union select device from public.coin_spend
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
)
select v.device,
       100 + coalesce(d.daily, 0) + coalesce(n.net, 0) + coalesce(cb.bonus, 0) - coalesce(s.spent, 0) as balance,
       coalesce(n.settled, 0) as settled, coalesce(n.hits, 0) as hits, coalesce(n.lost, 0) as lost, coalesce(n.locked, 0) as locked,
       (select p.nick from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as nick,
       (select p.team from public.picks p where p.device = v.device order by p.updated_at desc limit 1) as team,
       coalesce(s.spent, 0) as spent
from devs v left join n on n.device = v.device left join d on d.device = v.device
left join public._champ_bonus cb on cb.device = v.device left join s on s.device = v.device;
revoke all on public._wallets from anon, authenticated, public;

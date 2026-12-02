-- v32：虎币榜和班级球迷榜计入管理员发放的虎币。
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

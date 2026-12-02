-- =====================================================================
--  五虎杯 · v12 首页「一起来玩」的实时数字（一次请求拿全）
-- =====================================================================
create or replace view public.home_stats as
select
  (select coalesce(sum(count), 0) from public.cheers)::bigint as cheers,
  (select count(*) from public.comments where not hidden and created_at >= date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai')::int as comments_today,
  (select count(*) from public.comments where not hidden)::int as comments,
  (select count(*) from public.picks)::int as picks,
  (select count(distinct device) from public.picks)::int as pickers,
  (select count(*) from public.allstar_nominees where not hidden)::int as allstars,
  (select count(*) from public.allstar_votes)::int as allstar_votes,
  (select count(*) from public.player_ratings)::int as ratings,
  (select count(*) from public.champ_picks)::int as champ_picks;
grant select on public.home_stats to anon, authenticated;

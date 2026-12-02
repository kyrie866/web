-- =====================================================================
--  五虎杯 · v10 球员评分：组委会定分（score_override）+ 置顶短评（pinned）
--  11-22 用户要求：康睿评分显示 10.0；卡片上的短评换一条
-- =====================================================================
alter table public.star_players add column if not exists score_override numeric(3,1);
alter table public.player_comments add column if not exists pinned boolean not null default false;
grant select (pinned) on public.player_comments to anon, authenticated;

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
group by p.id;
grant select on public.player_stats to anon, authenticated;

update public.star_players set score_override = 10.0 where id = 'kang-rui';
-- 康睿卡片置顶短评：罗宾.范佩西「他是神，得分后吐舌头的样子让人印象深刻」
update public.player_comments set pinned = (id = 32) where player_id = 'kang-rui';

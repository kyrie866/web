-- =====================================================================
--  五虎杯 · 球员评分 v3（依赖 v2 的 _take / _client_ip / _valid_device）
--  - 每台设备对每名球员只有一个评分（1–5 星，可修改）
--  - 显示分 = 10 分制；评分人数 ≥ 20 时去掉最高、最低各 10% 再平均，防止刷分
--  - 短评：设备 20 秒 1 条、每天 20 条；点赞去重
-- =====================================================================

create table if not exists public.star_players (
  id text primary key check (id ~ '^[a-z0-9-]{2,40}$'),
  name text not null
);
alter table public.star_players enable row level security;
drop policy if exists star_players_read on public.star_players;
create policy star_players_read on public.star_players for select to anon, authenticated using (true);
grant select on public.star_players to anon, authenticated;

create table if not exists public.player_ratings (
  player_id text not null references public.star_players(id) on delete cascade,
  device text not null,
  score smallint not null check (score between 1 and 5),
  ip text,
  updated_at timestamptz not null default now(),
  primary key (player_id, device)
);
alter table public.player_ratings enable row level security;
revoke all on public.player_ratings from anon, authenticated;

create table if not exists public.player_comments (
  id bigserial primary key,
  player_id text not null references public.star_players(id) on delete cascade,
  created_at timestamptz not null default now(),
  nickname text not null check (char_length(nickname) between 1 and 16),
  content text not null check (char_length(content) between 1 and 80),
  score smallint,
  likes int not null default 0,
  hidden boolean not null default false,
  device text,
  ip text
);
create index if not exists player_comments_idx on public.player_comments (player_id, likes desc, id desc);
alter table public.player_comments enable row level security;
drop policy if exists player_comments_read on public.player_comments;
create policy player_comments_read on public.player_comments for select to anon, authenticated using (not hidden);
revoke all on public.player_comments from anon, authenticated;
grant select (id, player_id, created_at, nickname, content, score, likes) on public.player_comments to anon, authenticated;

create table if not exists public.player_comment_likes (
  comment_id bigint not null references public.player_comments(id) on delete cascade,
  device text not null,
  primary key (comment_id, device)
);
alter table public.player_comment_likes enable row level security;
revoke all on public.player_comment_likes from anon, authenticated;

-- 汇总视图（以视图所有者身份运行，匿名用户只能看到汇总，看不到明细）
create or replace view public.player_stats as
with r as (
  select player_id, score,
         count(*) over (partition by player_id) as cnt,
         row_number() over (partition by player_id order by score, updated_at) as rk
  from public.player_ratings
)
select p.id as player_id,
       coalesce(max(r.cnt), 0)::int as cnt,
       round(coalesce(avg(r.score) filter (
         where r.cnt < 20 or (r.rk > floor(r.cnt * 0.1) and r.rk <= r.cnt - floor(r.cnt * 0.1))
       ), 0) * 2, 1) as score10,
       count(*) filter (where r.score = 5)::int as s5,
       count(*) filter (where r.score = 4)::int as s4,
       count(*) filter (where r.score = 3)::int as s3,
       count(*) filter (where r.score = 2)::int as s2,
       count(*) filter (where r.score = 1)::int as s1
from public.star_players p
left join r on r.player_id = p.id
group by p.id;
grant select on public.player_stats to anon, authenticated;

-- 评分：设备每分钟最多 20 次；同一 IP 每分钟 200 次；同一 IP 对同一球员每天最多 300 个不同设备
create or replace function public.rate_player(p_player text, p_score int, p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); res json; existed boolean;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if p_score not between 1 and 5 then raise exception 'bad score'; end if;
  if not exists (select 1 from star_players where id = p_player) then raise exception 'bad player'; end if;
  if _take('rd:m:' || p_device, interval '1 minute', 20, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('ri:m:' || v_ip, interval '1 minute', 200, 1) = 0 then raise exception 'too fast'; end if;
  existed := exists (select 1 from player_ratings where player_id = p_player and device = p_device);
  if not existed and v_ip <> 'unknown' and _take('rp:d:' || p_player || ':' || v_ip, interval '1 day', 300, 1) = 0 then
    raise exception 'too many';
  end if;
  insert into player_ratings(player_id, device, score, ip) values (p_player, p_device, p_score, v_ip)
  on conflict (player_id, device) do update set score = excluded.score, ip = excluded.ip, updated_at = now();
  select row_to_json(s) into res from player_stats s where s.player_id = p_player;
  return res;
end $$;

-- 我自己打过的分（按设备）
create or replace function public.my_ratings(p_device text) returns table(player_id text, score smallint)
language sql security definer set search_path = public stable as $$
  select player_id, score from player_ratings where device = p_device and _valid_device(p_device)
$$;

create or replace function public.post_player_comment(p_player text, p_nick text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint; sc smallint;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if not exists (select 1 from star_players where id = p_player) then raise exception 'bad player'; end if;
  if _take('pd:s:' || p_device, interval '20 seconds', 1, 1) = 0 then raise exception 'too fast'; end if;
  if _take('qd:d:' || p_device, interval '1 day', 20, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('pi:m:' || v_ip, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pg:s', interval '10 seconds', 20, 1) = 0 then raise exception 'too busy'; end if;
  select score into sc from player_ratings where player_id = p_player and device = p_device;
  insert into player_comments(player_id, nickname, content, score, device, ip)
  values (p_player, left(btrim(p_nick), 16), left(btrim(p_content), 80), sc, p_device, v_ip)
  returning id into v;
  return v;
end $$;

create or replace function public.like_player_comment(p_id bigint, p_device text) returns int
language plpgsql security definer set search_path = public as $$
declare v int; v_ip text := _client_ip();
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if _take('ld:m:' || p_device, interval '1 minute', 30, 1) = 0
     or (v_ip <> 'unknown' and _take('li:m:' || v_ip, interval '1 minute', 300, 1) = 0) then
    select likes into v from player_comments where id = p_id; return v;
  end if;
  insert into player_comment_likes(comment_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update player_comments set likes = likes + 1 where id = p_id and not hidden returning likes into v;
  else
    select likes into v from player_comments where id = p_id;
  end if;
  return v;
end $$;

revoke all on function public.rate_player(text, int, text) from public;
revoke all on function public.my_ratings(text) from public;
revoke all on function public.post_player_comment(text, text, text, text) from public;
revoke all on function public.like_player_comment(bigint, text) from public;
grant execute on function public.rate_player(text, int, text) to anon, authenticated;
grant execute on function public.my_ratings(text) to anon, authenticated;
grant execute on function public.post_player_comment(text, text, text, text) to anon, authenticated;
grant execute on function public.like_player_comment(bigint, text) to anon, authenticated;

-- 球员名单（和前端 src/data/league.ts 的 stars 保持一致）
insert into public.star_players(id, name) values ('lou-jiahao', '娄家皓'), ('kang-rui', '康睿'), ('yang-xuanyu', '杨轩雨') on conflict (id) do update set name = excluded.name;

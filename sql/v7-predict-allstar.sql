-- =====================================================================
--  五虎杯 · v7 赛前竞猜 / 冠军竞猜 / 全明星投票
--  原则：开赛锁定按服务器时钟；每台设备每场 1 注（开赛前可改）；
--        全明星只能从提名名单里选，名字只允许 2–4 个汉字，执勤老师名字不能被提名
-- =====================================================================

-- ---------------- 比赛（开赛时间 + 对阵 + 比分；比分由管理员录入） ----------------
create table if not exists public.pick_games (
  no int primary key,
  grade text not null check (grade in ('g1', 'g2')),
  stage int not null,
  start_at timestamptz not null,
  a text check (a is null or a ~ '^g[12]-([1-9]|1[0-2])$'),
  b text check (b is null or b ~ '^g[12]-([1-9]|1[0-2])$'),
  a_score int,
  b_score int
);
alter table public.pick_games enable row level security;
drop policy if exists pick_games_read on public.pick_games;
create policy pick_games_read on public.pick_games for select to anon, authenticated using (true);
grant select on public.pick_games to anon, authenticated;

insert into public.pick_games(no, grade, stage, start_at, a, b, a_score, b_score) values
 (1,'g1',1,'2026-11-20 12:35+08','g1-2','g1-6',11,35),
 (2,'g2',1,'2026-11-20 12:35+08','g2-9','g2-5',26,4),
 (3,'g1',1,'2026-11-23 12:35+08','g1-11','g1-9',null,null),
 (4,'g2',1,'2026-11-23 12:35+08','g2-4','g2-8',null,null),
 (5,'g1',1,'2026-11-24 10:15+08','g1-7','g1-5',null,null),
 (6,'g2',1,'2026-11-24 12:35+08','g2-12','g2-6',null,null),
 (7,'g1',1,'2026-11-24 10:15+08','g1-12','g1-8',null,null),
 (8,'g2',1,'2026-11-24 12:35+08','g2-10','g2-11',null,null),
 (9,'g1',1,'2026-11-25 12:35+08','g1-3','g1-4',null,null),
 (10,'g2',1,'2026-11-25 10:15+08','g2-1','g2-7',null,null),
 (11,'g1',1,'2026-11-25 12:35+08','g1-1','g1-10',null,null),
 (12,'g2',1,'2026-11-25 10:15+08','g2-2','g2-3',null,null),
 (13,'g1',2,'2026-11-26 12:35+08',null,null,null,null),
 (14,'g2',2,'2026-11-26 12:35+08',null,null,null,null),
 (15,'g1',2,'2026-11-27 12:35+08',null,null,null,null),
 (16,'g2',2,'2026-11-27 12:35+08',null,null,null,null),
 (17,'g1',2,'2026-11-30 12:35+08',null,null,null,null),
 (18,'g2',2,'2026-11-30 12:35+08',null,null,null,null),
 (19,'g1',2,'2026-12-01 10:15+08',null,null,null,null),
 (20,'g2',2,'2026-12-01 10:15+08',null,null,null,null),
 (21,'g1',2,'2026-12-01 12:35+08',null,null,null,null),
 (22,'g2',2,'2026-12-01 12:35+08',null,null,null,null),
 (23,'g1',2,'2026-12-02 12:35+08',null,null,null,null),
 (24,'g2',2,'2026-12-02 10:15+08',null,null,null,null),
 (25,'g1',3,'2026-12-03 12:35+08',null,null,null,null),
 (26,'g1',3,'2026-12-03 12:35+08',null,null,null,null),
 (27,'g2',3,'2026-12-04 12:35+08',null,null,null,null),
 (28,'g2',3,'2026-12-04 12:35+08',null,null,null,null)
on conflict (no) do nothing;

-- 分差档位：1 = 1–5 分，2 = 6–10 分，3 = 11 分以上
create or replace function public._margin_bucket(d int) returns int language sql immutable as $$
  select case when abs(d) <= 5 then 1 when abs(d) <= 10 then 2 else 3 end
$$;

-- ---------------- 单场竞猜 ----------------
create table if not exists public.picks (
  device text not null,
  game_no int not null references public.pick_games(no),
  side char(1) not null check (side in ('a', 'b')),
  margin smallint not null check (margin between 1 and 3),
  nick text not null,
  team text,
  ip text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (device, game_no)
);
alter table public.picks enable row level security;
revoke all on public.picks from anon, authenticated;
create index if not exists picks_game_idx on public.picks (game_no);

create or replace function public.pick_game(p_no int, p_side text, p_margin int, p_nick text, p_team text, p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); gm record; nick text := _clean(p_nick, 16); res json;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if p_side not in ('a', 'b') or p_margin not between 1 and 3 then raise exception 'bad pick'; end if;
  if p_team <> '' and p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if char_length(nick) = 0 then raise exception 'empty'; end if;
  perform _check_text(nick, '');
  select * into gm from pick_games where no = p_no;
  if not found or gm.a is null or gm.b is null then raise exception 'not open'; end if;
  if now() >= gm.start_at or gm.a_score is not null then raise exception 'locked'; end if;
  if _take('pk:m:' || p_device, interval '1 minute', 20, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('pki:m:' || v_ip, interval '1 minute', 400, 1) = 0 then raise exception 'too busy'; end if;
  insert into picks(device, game_no, side, margin, nick, team, ip) values (p_device, p_no, p_side, p_margin, nick, nullif(p_team, ''), v_ip)
  on conflict (device, game_no) do update set side = excluded.side, margin = excluded.margin, nick = excluded.nick,
    team = excluded.team, ip = excluded.ip, updated_at = now();
  select json_build_object('a', count(*) filter (where side = 'a'), 'b', count(*) filter (where side = 'b')) into res
  from picks where game_no = p_no;
  return res;
end $$;

create or replace function public.my_picks(p_device text) returns table(game_no int, side char(1), margin smallint)
language sql security definer set search_path = public stable as $$
  select game_no, side, margin from picks where device = p_device and _valid_device(p_device)
$$;

-- 每场的支持人数（所有人可看）
create or replace view public.pick_split as
select g.no as game_no, count(p.*) filter (where p.side = 'a')::int as a_cnt, count(p.*) filter (where p.side = 'b')::int as b_cnt
from public.pick_games g left join public.picks p on p.game_no = g.no
group by g.no;
grant select on public.pick_split to anon, authenticated;

-- 每台设备的战绩（不暴露设备号）：猜中胜负 3 分，胜负 + 分差都中再加 2 分
create or replace view public._pick_scores as
select p.device,
       (array_agg(p.nick order by p.updated_at desc))[1] as nick,
       (array_agg(p.team order by p.updated_at desc))[1] as team,
       count(*)::int as settled,
       count(*) filter (where p.side = case when g.a_score > g.b_score then 'a' else 'b' end)::int as hits,
       sum(case when p.side = case when g.a_score > g.b_score then 'a' else 'b' end
                then 3 + case when p.margin = _margin_bucket(g.a_score - g.b_score) then 2 else 0 end
                else 0 end)::int as pts
from public.picks p join public.pick_games g on g.no = p.game_no
where g.a_score is not null and g.a_score <> g.b_score
group by p.device;
revoke all on public._pick_scores from anon, authenticated, public;

create or replace view public.pick_board as
select nick, team, settled, hits, pts,
       rank() over (order by pts desc, hits desc) as rk
from public._pick_scores where settled >= 2
order by pts desc, hits desc, settled asc
limit 30;
grant select on public.pick_board to anon, authenticated;

-- 班级预言榜：按球迷所选主队汇总（至少 3 人参与才上榜）
create or replace view public.pick_class_board as
select team, count(*)::int as fans, round(avg(pts)::numeric, 2) as avg_pts, round(sum(hits)::numeric / nullif(sum(settled), 0) * 100)::int as hit_rate
from public._pick_scores where team is not null
group by team having count(*) >= 3
order by avg_pts desc;
grant select on public.pick_class_board to anon, authenticated;

create or replace function public.my_pick_stats(p_device text) returns json
language sql security definer set search_path = public stable as $$
  select coalesce((select json_build_object('settled', settled, 'hits', hits, 'pts', pts,
           'rk', (select count(*) + 1 from _pick_scores o where o.settled >= 2 and (o.pts > s.pts or (o.pts = s.pts and o.hits > s.hits))),
           'total', (select count(*) from _pick_scores where settled >= 2))
         from _pick_scores s where s.device = p_device and _valid_device(p_device)), '{}'::json)
$$;

-- ---------------- 冠军竞猜（第二阶段开打前锁定） ----------------
create table if not exists public.champ_picks (
  device text not null,
  grade text not null check (grade in ('g1', 'g2')),
  team text not null check (team ~ '^g[12]-([1-9]|1[0-2])$'),
  ip text,
  updated_at timestamptz not null default now(),
  primary key (device, grade)
);
alter table public.champ_picks enable row level security;
revoke all on public.champ_picks from anon, authenticated;

create or replace function public.pick_champion(p_grade text, p_team text, p_device text) returns void
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip();
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if p_grade not in ('g1', 'g2') or p_team !~ ('^' || p_grade || '-([1-9]|1[0-2])$') then raise exception 'bad team'; end if;
  if now() >= '2026-11-26 12:35+08'::timestamptz then raise exception 'locked'; end if;
  -- 已经被淘汰的班不能押
  if exists (select 1 from pick_games where a_score is not null and stage = 1 and a_score <> b_score
             and (case when a_score > b_score then b else a end) = p_team) then raise exception 'eliminated'; end if;
  if _take('cp:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('cpi:m:' || v_ip, interval '1 minute', 300, 1) = 0 then raise exception 'too busy'; end if;
  insert into champ_picks(device, grade, team, ip) values (p_device, p_grade, p_team, v_ip)
  on conflict (device, grade) do update set team = excluded.team, ip = excluded.ip, updated_at = now();
end $$;

create or replace function public.my_champions(p_device text) returns table(grade text, team text)
language sql security definer set search_path = public stable as $$
  select grade, team from champ_picks where device = p_device and _valid_device(p_device)
$$;

create or replace view public.champ_split as
select grade, team, count(*)::int as cnt from public.champ_picks group by grade, team;
grant select on public.champ_split to anon, authenticated;

-- ---------------- 全明星：提名 + 投票 ----------------
create table if not exists public.allstar_nominees (
  id bigserial primary key,
  name text not null check (name ~ '^[一-龥·]{2,5}$'),
  team text not null check (team ~ '^g[12]-([1-9]|1[0-2])$'),
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  device text,
  ip text,
  unique (name, team)
);
alter table public.allstar_nominees enable row level security;
revoke all on public.allstar_nominees from anon, authenticated;

create table if not exists public.allstar_votes (
  device text not null,
  nominee_id bigint not null references public.allstar_nominees(id) on delete cascade,
  grade text not null,
  ip text,
  created_at timestamptz not null default now(),
  primary key (device, nominee_id)
);
alter table public.allstar_votes enable row level security;
revoke all on public.allstar_votes from anon, authenticated;
create index if not exists allstar_votes_nominee_idx on public.allstar_votes (nominee_id);

-- 不能被提名的名字（执勤老师等）
create table if not exists public.allstar_blocked_names (name text primary key);
alter table public.allstar_blocked_names enable row level security;
revoke all on public.allstar_blocked_names from anon, authenticated;
insert into public.allstar_blocked_names(name) values
 ('刘佩杭'),('陈世纪'),('张纬'),('刘慧娟'),('刘爽'),('王仙桃'),('张静'),('朱宁'),('于怀武'),('肖熠'),('王维')
on conflict do nothing;

create or replace view public.allstar_board as
select n.id, n.name, n.team, left(n.team, 2) as grade, count(v.device)::int as votes, n.created_at
from public.allstar_nominees n left join public.allstar_votes v on v.nominee_id = n.id
where not n.hidden
group by n.id;
grant select on public.allstar_board to anon, authenticated;

create or replace function public.allstar_nominate(p_name text, p_team text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); nm text := regexp_replace(coalesce(p_name, ''), '\s', '', 'g'); v bigint; h boolean;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if nm !~ '^[一-龥·]{2,5}$' then raise exception 'bad name'; end if;
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if exists (select 1 from allstar_blocked_names where name = nm) then raise exception 'bad name'; end if;
  perform _check_text(nm, nm);
  select id, hidden into v, h from allstar_nominees where name = nm and team = p_team;
  if found then
    if h then raise exception 'bad name'; end if;
    return v;
  end if;
  if _take('an:d:' || p_device, interval '1 day', 5, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('ani:h:' || v_ip, interval '1 hour', 40, 1) = 0 then raise exception 'too busy'; end if;
  if _take('an:g', interval '1 minute', 30, 1) = 0 then raise exception 'too busy'; end if;
  if (select count(*) from allstar_nominees) >= 400 then raise exception 'full'; end if;
  insert into allstar_nominees(name, team, device, ip) values (nm, p_team, p_device, v_ip) returning id into v;
  return v;
end $$;

-- 投票：每台设备每个年级最多选 5 人；p_on=false 表示取消
create or replace function public.allstar_vote(p_id bigint, p_on boolean, p_device text) returns int
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); gr text; n int;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  select left(team, 2) into gr from allstar_nominees where id = p_id and not hidden;
  if not found then raise exception 'gone'; end if;
  if _take('av:m:' || p_device, interval '1 minute', 30, 1) = 0 then
    perform _strike(p_device, v_ip); raise exception 'too fast';
  end if;
  if v_ip <> 'unknown' and _take('avi:m:' || v_ip, interval '1 minute', 600, 1) = 0 then raise exception 'too busy'; end if;
  if p_on then
    select count(*) into n from allstar_votes where device = p_device and grade = gr;
    if n >= 5 and not exists (select 1 from allstar_votes where device = p_device and nominee_id = p_id) then raise exception 'ballot full'; end if;
    insert into allstar_votes(device, nominee_id, grade, ip) values (p_device, p_id, gr, v_ip) on conflict do nothing;
  else
    delete from allstar_votes where device = p_device and nominee_id = p_id;
  end if;
  select count(*) into n from allstar_votes where nominee_id = p_id;
  return n;
end $$;

create or replace function public.my_allstar(p_device text) returns table(nominee_id bigint)
language sql security definer set search_path = public stable as $$
  select nominee_id from allstar_votes where device = p_device and _valid_device(p_device)
$$;

-- 举报（覆盖 v6）：加 'a' = 全明星提名，5 台设备举报后隐藏
alter table public.reports drop constraint if exists reports_kind_check;
alter table public.reports add constraint reports_kind_check check (kind in ('c', 'p', 'a'));
create or replace function public.report_item(p_kind text, p_id bigint, p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); n int; par bigint;
begin
  if p_kind not in ('c', 'p', 'a') then raise exception 'bad kind'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('rpd:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('rpi:h:' || v_ip, interval '1 hour', 60, 1) = 0 then raise exception 'too fast'; end if;
  insert into reports(kind, target_id, device, ip) values (p_kind, p_id, p_device, v_ip) on conflict do nothing;
  select count(*) into n from reports where kind = p_kind and target_id = p_id;
  if n >= 5 then
    if p_kind = 'c' then
      update comments set hidden = true where id = p_id and not hidden returning parent_id into par;
      if par is not null then update comments set replies = greatest(replies - 1, 0) where id = par; end if;
    elsif p_kind = 'p' then
      update player_comments set hidden = true where id = p_id and not hidden returning parent_id into par;
      if par is not null then update player_comments set replies = greatest(replies - 1, 0) where id = par; end if;
    else
      update allstar_nominees set hidden = true where id = p_id;
    end if;
    return true;
  end if;
  return false;
end $$;

-- ---------------- 本周神评（近 7 天点赞最高的留言 / 短评，至少 3 赞） ----------------
create or replace view public.hot_week as
(select 'c'::text as kind, id, nickname, content, likes, created_at, null::text as player_id
   from public.comments where not hidden and created_at > now() - interval '7 days' and likes >= 3
   order by likes desc, id desc limit 3)
union all
(select 'p', id, nickname, content, likes, created_at, player_id
   from public.player_comments where not hidden and created_at > now() - interval '7 days' and likes >= 3
   order by likes desc, id desc limit 3);
grant select on public.hot_week to anon, authenticated;

-- 权限：内部函数不对外
revoke all on function public._margin_bucket(int) from public;
grant execute on function public._margin_bucket(int) to anon, authenticated;  -- 纯计算函数，视图里要用
revoke all on function public.pick_game(int, text, int, text, text, text) from public, anon, authenticated;
revoke all on function public.my_picks(text) from public, anon, authenticated;
revoke all on function public.my_pick_stats(text) from public, anon, authenticated;
revoke all on function public.pick_champion(text, text, text) from public, anon, authenticated;
revoke all on function public.my_champions(text) from public, anon, authenticated;
revoke all on function public.allstar_nominate(text, text, text) from public, anon, authenticated;
revoke all on function public.allstar_vote(bigint, boolean, text) from public, anon, authenticated;
revoke all on function public.my_allstar(text) from public, anon, authenticated;
revoke all on function public.report_item(text, bigint, text) from public, anon, authenticated;
grant execute on function public.pick_game(int, text, int, text, text, text) to anon, authenticated;
grant execute on function public.my_picks(text) to anon, authenticated;
grant execute on function public.my_pick_stats(text) to anon, authenticated;
grant execute on function public.pick_champion(text, text, text) to anon, authenticated;
grant execute on function public.my_champions(text) to anon, authenticated;
grant execute on function public.allstar_nominate(text, text, text) to anon, authenticated;
grant execute on function public.allstar_vote(bigint, boolean, text) to anon, authenticated;
grant execute on function public.my_allstar(text) to anon, authenticated;
grant execute on function public.report_item(text, bigint, text) to anon, authenticated;

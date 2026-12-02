-- =====================================================================
--  五虎杯 · 互动后端 v2（防刷）
--  1. 所有写操作只能走函数；函数里按「设备 / IP / 班级」三层限速
--  2. 点赞去重：同一设备对同一条留言只能赞一次
--  3. 留言发言频率限制
--  4. 旧的 cheer(text,int) / like_comment(bigint) 撤销，防止旧接口被继续利用
-- =====================================================================

-- 限速计数桶：key + 时间窗口
create table if not exists public.rate_buckets (
  key text not null,
  win timestamptz not null,
  n int not null default 0,
  primary key (key, win)
);
alter table public.rate_buckets enable row level security;
revoke all on public.rate_buckets from anon, authenticated;

-- 加油审计（只记聚合，便于事后追查异常）
create table if not exists public.cheer_audit (
  win timestamptz not null,
  team_id text not null,
  ip text not null,
  device text not null,
  n int not null default 0,
  primary key (win, team_id, ip, device)
);
alter table public.cheer_audit enable row level security;
revoke all on public.cheer_audit from anon, authenticated;

-- 点赞去重
create table if not exists public.comment_likes (
  comment_id bigint not null references public.comments(id) on delete cascade,
  device text not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, device)
);
alter table public.comment_likes enable row level security;
revoke all on public.comment_likes from anon, authenticated;

alter table public.comments add column if not exists device text;
alter table public.comments add column if not exists ip text;
-- 留言的 device / ip 不对外公开
revoke select on public.comments from anon, authenticated;
grant select (id, created_at, nickname, team_id, content, likes) on public.comments to anon, authenticated;

-- 取客户端 IP（网关转发的请求头；拿不到时为 'unknown'）
create or replace function public._client_ip() returns text
language plpgsql stable as $$
declare h json; ip text;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::json;
  exception when others then h := null;
  end;
  if h is not null then
    ip := coalesce(h->>'x-real-ip', split_part(coalesce(h->>'x-forwarded-for', ''), ',', 1), h->>'x-client-ip');
  end if;
  ip := nullif(btrim(coalesce(ip, '')), '');
  return coalesce(left(ip, 64), 'unknown');
end $$;

-- 在某个限速桶里申请 want 个额度，返回实际批准的数量（0 表示已超限）
create or replace function public._take(p_key text, p_win interval, p_limit int, p_want int) returns int
language plpgsql as $$
declare w timestamptz := to_timestamp(floor(extract(epoch from now()) / extract(epoch from p_win)) * extract(epoch from p_win));
        used int; give int;
begin
  insert into rate_buckets(key, win, n) values (p_key, w, 0) on conflict do nothing;
  select n into used from rate_buckets where key = p_key and win = w for update;
  give := greatest(0, least(p_want, p_limit - used));
  if give > 0 then
    update rate_buckets set n = n + give where key = p_key and win = w;
  end if;
  return give;
end $$;

create or replace function public._valid_device(p text) returns boolean
language sql immutable as $$ select p ~ '^[A-Za-z0-9_-]{16,64}$' $$;

-- ---------------- 加油 ----------------
-- 每次最多 20 下；设备每分钟 ≤ 150、每天 ≤ 3000；
-- 同一 IP 每分钟 ≤ 1500（学校出口共用 IP，放宽）；每个班全站每分钟 ≤ 400、每小时 ≤ 12000
drop function if exists public.cheer(text, int);
create or replace function public.cheer(p_team text, p_n int, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_n int; v bigint;
begin
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  v_n := least(greatest(coalesce(p_n, 1), 1), 20);
  v_n := _take('cd:m:' || p_device, interval '1 minute', 150, v_n);
  if v_n > 0 then v_n := _take('cd:d:' || p_device, interval '1 day', 3000, v_n); end if;
  if v_n > 0 and v_ip <> 'unknown' then v_n := _take('ci:m:' || v_ip, interval '1 minute', 1500, v_n); end if;
  if v_n > 0 then v_n := _take('ct:m:' || p_team, interval '1 minute', 400, v_n); end if;
  if v_n > 0 then v_n := _take('ct:h:' || p_team, interval '1 hour', 12000, v_n); end if;

  if v_n > 0 then
    insert into cheers(team_id, count) values (p_team, v_n)
    on conflict (team_id) do update set count = cheers.count + excluded.count
    returning count into v;
    insert into cheer_audit(win, team_id, ip, device, n)
    values (date_trunc('hour', now()), p_team, v_ip, p_device, v_n)
    on conflict (win, team_id, ip, device) do update set n = cheer_audit.n + excluded.n;
  else
    select count into v from cheers where team_id = p_team;
  end if;
  -- 偶尔清理两天前的限速桶
  if random() < 0.005 then delete from rate_buckets where win < now() - interval '2 days'; end if;
  return coalesce(v, 0);
end $$;

-- ---------------- 留言 ----------------
-- 设备 20 秒 1 条、每天 30 条；同一 IP 每分钟 10 条；全站每 10 秒 20 条
drop function if exists public.post_comment(text, text, text);
create or replace function public.post_comment(p_nick text, p_team text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if _take('pd:s:' || p_device, interval '20 seconds', 1, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pd:d:' || p_device, interval '1 day', 30, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('pi:m:' || v_ip, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pg:s', interval '10 seconds', 20, 1) = 0 then raise exception 'too busy'; end if;
  insert into comments(nickname, team_id, content, device, ip)
  values (left(btrim(p_nick), 16), nullif(p_team, ''), left(btrim(p_content), 140), p_device, v_ip)
  returning id into v;
  return v;
end $$;

-- ---------------- 点赞 ----------------
-- 同一设备对同一条只算一次；设备每分钟最多点 30 个赞
drop function if exists public.like_comment(bigint);
create or replace function public.like_comment(p_id bigint, p_device text) returns int
language plpgsql security definer set search_path = public as $$
declare v int; v_ip text := _client_ip();
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if _take('ld:m:' || p_device, interval '1 minute', 30, 1) = 0 then
    select likes into v from comments where id = p_id; return v;
  end if;
  if v_ip <> 'unknown' and _take('li:m:' || v_ip, interval '1 minute', 300, 1) = 0 then
    select likes into v from comments where id = p_id; return v;
  end if;
  insert into comment_likes(comment_id, device) values (p_id, p_device) on conflict do nothing;
  if found then
    update comments set likes = likes + 1 where id = p_id and not hidden returning likes into v;
  else
    select likes into v from comments where id = p_id;
  end if;
  return v;
end $$;

revoke all on function public._client_ip() from public;
revoke all on function public._take(text, interval, int, int) from public;
revoke all on function public.cheer(text, int, text) from public;
revoke all on function public.post_comment(text, text, text, text) from public;
revoke all on function public.like_comment(bigint, text) from public;
grant execute on function public.cheer(text, int, text) to anon, authenticated;
grant execute on function public.post_comment(text, text, text, text) to anon, authenticated;
grant execute on function public.like_comment(bigint, text) to anon, authenticated;

-- =====================================================================
--  五虎杯 · 互动后端 v4（加固）
--  1. 总开关：settings.interact_open = false 时所有写操作立刻停止（不用重新部署）
--  2. 黑名单：按设备 / IP 封禁；连续撞限速的设备自动封 24 小时
--  3. 内容安全：服务端敏感词、禁止链接 / 手机号 / QQ 号、去掉不可见字符、禁止冒充官方昵称、
--     同一内容短时间内重复刷屏拒绝
--  4. 权限收紧：以后新建的表默认不给匿名用户任何权限；public 下所有表强制开启 RLS；
--     匿名角色语句超时 3 秒
-- =====================================================================

create table if not exists public.settings (key text primary key, value text not null);
alter table public.settings enable row level security;
revoke all on public.settings from anon, authenticated;
insert into public.settings values ('interact_open', 'true') on conflict do nothing;

create table if not exists public.blocklist (
  kind text not null check (kind in ('device', 'ip')),
  value text not null,
  reason text,
  until timestamptz not null,
  created_at timestamptz not null default now(),
  primary key (kind, value)
);
alter table public.blocklist enable row level security;
revoke all on public.blocklist from anon, authenticated;

create table if not exists public.banned_words (word text primary key);
alter table public.banned_words enable row level security;
revoke all on public.banned_words from anon, authenticated;
insert into public.banned_words(word) values
  ('傻逼'),('傻b'),('煞笔'),('沙比'),('操你'),('草你'),('cnm'),('nmsl'),('你妈'),('尼玛'),('他妈的'),('tmd'),('去死'),('滚蛋'),
  ('废物'),('智障'),('脑残'),('垃圾班'),('贱人'),('婊'),('畜生'),('杂种'),('白痴'),('弱智'),('sb'),('fuck'),('shit')
on conflict do nothing;

-- 写操作前的统一检查：总开关 + 黑名单
create or replace function public._guard(p_device text, p_ip text) returns void
language plpgsql as $$
begin
  if coalesce((select value from settings where key = 'interact_open'), 'true') <> 'true' then
    raise exception 'paused';
  end if;
  if exists (select 1 from blocklist where until > now()
             and ((kind = 'device' and value = p_device) or (kind = 'ip' and value = p_ip and p_ip <> 'unknown'))) then
    raise exception 'blocked';
  end if;
end $$;

-- 记一次「撞限速」；10 分钟内撞太多次就自动拉黑
create or replace function public._strike(p_device text, p_ip text) returns void
language plpgsql as $$
begin
  if _take('strike:d:' || p_device, interval '10 minutes', 600, 1) = 0 then
    insert into blocklist(kind, value, reason, until) values ('device', p_device, 'auto: rate limit abuse', now() + interval '24 hours')
    on conflict (kind, value) do update set until = greatest(blocklist.until, excluded.until), reason = excluded.reason;
  end if;
  -- 学校出口 IP 可能多人共用，所以 IP 阈值很高、只封 1 小时
  if p_ip <> 'unknown' and _take('strike:i:' || p_ip, interval '10 minutes', 5000, 1) = 0 then
    insert into blocklist(kind, value, reason, until) values ('ip', p_ip, 'auto: rate limit abuse', now() + interval '1 hour')
    on conflict (kind, value) do update set until = greatest(blocklist.until, excluded.until), reason = excluded.reason;
  end if;
end $$;

-- 文本清洗：去掉零宽 / 控制 / 方向控制字符，合并空白，最多 3 个换行
create or replace function public._clean(p text, p_max int) returns text
language plpgsql immutable as $$
declare s text := coalesce(p, '');
begin
  s := regexp_replace(s, '[\u0000-\u0008\u000B-\u001F\u007F​-‏‪-‮⁠-⁤﻿]', '', 'g');
  s := regexp_replace(s, '[ \t　]+', ' ', 'g');
  s := regexp_replace(s, '\n{3,}', E'\n\n', 'g');
  s := btrim(s, E' \n');
  return left(s, p_max);
end $$;

-- 内容检查：敏感词、链接、联系方式、冒充官方
create or replace function public._check_text(p_nick text, p_content text) returns void
language plpgsql stable as $$
declare flat text := lower(regexp_replace(coalesce(p_nick, '') || coalesce(p_content, ''), '[\s\.\-_·•*]+', '', 'g'));
begin
  if exists (select 1 from banned_words where position(word in flat) > 0) then raise exception 'uncivil'; end if;
  if p_content ~* '(https?://|www\.|[a-z0-9-]+\.(com|cn|net|top|xyz|cc|me|io|org|vip|club|site)\y)' then raise exception 'no links'; end if;
  if regexp_replace(p_content, '[\s-]', '', 'g') ~ '\d{7,}' then raise exception 'no contact'; end if;
  -- 微信号 / QQ：关键字后面隔几个字跟着一串字母数字
  if p_content ~* '(qq|vx|wx|v信|威信|微信|薇信|扣扣|加我)[^a-z0-9]{0,5}[a-z0-9_-]{4,}' then raise exception 'no contact'; end if;
  if p_nick ~* '(管理员|官方|组委会|裁判长|admin|系统|爸爸|爹|老子)' then raise exception 'reserved nick'; end if;
end $$;

-- 重复刷屏：同一设备 1 小时内同样内容只能发一次；全站 10 分钟内同样内容最多 5 次
create or replace function public._check_dup(p_device text, p_content text) returns void
language plpgsql as $$
declare h text := md5(lower(regexp_replace(p_content, '\s+', '', 'g')));
begin
  if _take('dup:d:' || p_device || ':' || h, interval '1 hour', 1, 1) = 0 then raise exception 'duplicate'; end if;
  if _take('dup:g:' || h, interval '10 minutes', 5, 1) = 0 then raise exception 'duplicate'; end if;
end $$;

-- ---------------- 加油（覆盖 v2：加总开关、黑名单、自动拉黑） ----------------
create or replace function public.cheer(p_team text, p_n int, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_n int; want int; v bigint;
begin
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  want := least(greatest(coalesce(p_n, 1), 1), 20);
  v_n := _take('cd:m:' || p_device, interval '1 minute', 150, want);
  if v_n > 0 then v_n := _take('cd:d:' || p_device, interval '1 day', 3000, v_n); end if;
  if v_n > 0 and v_ip <> 'unknown' then v_n := _take('ci:m:' || v_ip, interval '1 minute', 1500, v_n); end if;
  if v_n > 0 then v_n := _take('ct:m:' || p_team, interval '1 minute', 400, v_n); end if;
  if v_n > 0 then v_n := _take('ct:h:' || p_team, interval '1 hour', 12000, v_n); end if;
  if v_n < want then perform _strike(p_device, v_ip); end if;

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
  if random() < 0.005 then delete from rate_buckets where win < now() - interval '2 days'; end if;
  return coalesce(v, 0);
end $$;

-- ---------------- 留言（覆盖 v2） ----------------
create or replace function public.post_comment(p_nick text, p_team text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint; nick text := _clean(p_nick, 16); body text := _clean(p_content, 140);
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if char_length(nick) = 0 or char_length(body) = 0 then raise exception 'empty'; end if;
  if p_team <> '' and p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  perform _check_text(nick, body);
  if _take('pd:s:' || p_device, interval '20 seconds', 1, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pd:d:' || p_device, interval '1 day', 30, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('pi:m:' || v_ip, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pg:s', interval '10 seconds', 20, 1) = 0 then raise exception 'too busy'; end if;
  perform _check_dup(p_device, body);
  insert into comments(nickname, team_id, content, device, ip)
  values (nick, nullif(p_team, ''), body, p_device, v_ip)
  returning id into v;
  return v;
end $$;

create or replace function public.like_comment(p_id bigint, p_device text) returns int
language plpgsql security definer set search_path = public as $$
declare v int; v_ip text := _client_ip();
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('ld:m:' || p_device, interval '1 minute', 30, 1) = 0
     or (v_ip <> 'unknown' and _take('li:m:' || v_ip, interval '1 minute', 300, 1) = 0) then
    perform _strike(p_device, v_ip);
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

-- ---------------- 球员评分（覆盖 v3） ----------------
create or replace function public.rate_player(p_player text, p_score int, p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); res json; existed boolean;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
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

create or replace function public.post_player_comment(p_player text, p_nick text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint; sc smallint; nick text := _clean(p_nick, 16); body text := _clean(p_content, 80);
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if not exists (select 1 from star_players where id = p_player) then raise exception 'bad player'; end if;
  if char_length(nick) = 0 or char_length(body) = 0 then raise exception 'empty'; end if;
  perform _check_text(nick, body);
  if _take('pd:s:' || p_device, interval '20 seconds', 1, 1) = 0 then raise exception 'too fast'; end if;
  if _take('qd:d:' || p_device, interval '1 day', 20, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('pi:m:' || v_ip, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if _take('pg:s', interval '10 seconds', 20, 1) = 0 then raise exception 'too busy'; end if;
  perform _check_dup(p_device, body);
  select score into sc from player_ratings where player_id = p_player and device = p_device;
  insert into player_comments(player_id, nickname, content, score, device, ip)
  values (p_player, nick, body, sc, p_device, v_ip)
  returning id into v;
  return v;
end $$;

create or replace function public.like_player_comment(p_id bigint, p_device text) returns int
language plpgsql security definer set search_path = public as $$
declare v int; v_ip text := _client_ip();
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('ld:m:' || p_device, interval '1 minute', 30, 1) = 0
     or (v_ip <> 'unknown' and _take('li:m:' || v_ip, interval '1 minute', 300, 1) = 0) then
    perform _strike(p_device, v_ip);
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

-- 内部函数一律不对外
revoke all on function public._guard(text, text) from public;
revoke all on function public._strike(text, text) from public;
revoke all on function public._clean(text, int) from public;
revoke all on function public._check_text(text, text) from public;
revoke all on function public._check_dup(text, text) from public;
revoke all on function public._valid_device(text) from public;

-- ---------------- 权限收紧 ----------------
-- 以后新建的表 / 函数默认不给匿名和登录用户任何权限（需要时再显式授权）
alter default privileges in schema public revoke all on tables from anon, authenticated;
alter default privileges in schema public revoke all on sequences from anon, authenticated;
alter default privileges in schema public revoke execute on functions from public;
-- public 下每张表都强制开启 RLS（防止以后有表忘了开）
do $$ declare r record; begin
  for r in select tablename from pg_tables where schemaname = 'public' loop
    execute format('alter table public.%I enable row level security', r.tablename);
  end loop;
end $$;
-- 匿名用户不能写序列
revoke all on all sequences in schema public from anon, authenticated;

-- 内部函数显式收回匿名执行权（CloudBase 会直接授权给 anon，光收回 public 不够）
revoke all on function public._take(text, interval, int, int), public._guard(text, text), public._strike(text, text),
  public._clean(text, int), public._check_text(text, text), public._check_dup(text, text), public._client_ip(),
  public._valid_device(text) from anon, authenticated, public;
insert into public.banned_words(word) values ('司马'),('死妈'),('nmd'),('sima') on conflict do nothing;

insert into public.banned_words(word) values ('扎啤'),('死🐴'),('你🐴'),('乐子逼'),('有微信'),('微信多少'),('联系方式'),('性感') on conflict do nothing;

insert into public.banned_words(word) values ('肚脐'),('诱惑'),('微信号'),('身材') on conflict do nothing;

-- v14 反作弊加强（11-23 晚，用户要求「狠狠制裁和防止脚本刷票」）
--
-- 防：
--   1. 设备登记：第一次加油的设备记进 devices；同一 IP 每小时最多登记 20 台新设备，超出的这一小时不计
--   2. 新设备额度：登记不满 24 小时的设备，给同一个班每小时合计最多 3000、每天 10000
--      （脚本靠不停换新设备号刷，这一条直接把它卡死；老用户不受影响）
--   3. 沿用 v13：设备号必须是前端生成的 24 位、机房 IP 不计、每班每小时 6000
-- 罚（自动，命中就执行，不用人工）：
--   - 设备号格式不对（只有脚本会这样）或同一 IP 一小时冒出 ≥ 60 台设备
--     → 该 IP 封禁 7 天（加油、评论、竞猜、投票、评分全部不能用）
--     → 该 IP 过去 48 小时的所有加油全部作废（扣回人气，明细进 cheer_audit_removed）
--     → 记进 cheat_bans
-- 公示：anticheat_stats / anticheat_teams 视图，网站「为班级打 CALL」下面显示作废和拦截的数量

create table if not exists public.devices (
  device text primary key,
  ip text,
  first_seen timestamptz not null default now()
);
alter table public.devices enable row level security;
revoke all on public.devices from anon, authenticated;

-- 回填：已经在网站上活动过的真实设备算老设备
insert into public.devices(device, first_seen)
select device, min(t) from (
  select device, win as t from public.cheer_audit
  union all select device, created_at from public.comments
  union all select device, created_at from public.picks
  union all select device, created_at from public.allstar_votes
  union all select device, created_at from public.allstar_nominees
  union all select device, created_at from public.player_comments
  union all select device, now() - interval '1 day' from public.player_ratings
  union all select device, now() - interval '1 day' from public.champ_picks
  union all select device, now() - interval '1 day' from public.coin_daily
) x
where device ~ '^[A-Za-z0-9_-]{24}$'
group by device
on conflict (device) do nothing;

-- 每小时每个 IP 出现过的设备（含没登记上的），用来数「一个 IP 冒出多少台设备」
create table if not exists public.device_seen (
  win timestamptz not null,
  ip text not null,
  device text not null,
  primary key (win, ip, device)
);
alter table public.device_seen enable row level security;
revoke all on public.device_seen from anon, authenticated;

create table if not exists public.cheat_bans (
  id bigserial primary key,
  at timestamptz not null default now(),
  ip text not null,
  device text,
  reason text not null,
  voided bigint not null default 0
);
alter table public.cheat_bans enable row level security;
revoke all on public.cheat_bans from anon, authenticated;

-- 设备号格式：前端固定生成 24 位 base64url
create or replace function public._cheer_bot_reason(p_device text, p_ip text) returns text
language sql immutable as $$
  select case
    when p_device !~ '^[A-Za-z0-9_-]{24}$' then 'device'
    when p_ip ~ '^(120\.48|180\.76|106\.12|115\.190|101\.126|8\.149)\.' then 'dc-ip'
  end
$$;

-- 制裁：封 IP 7 天 + 作废该 IP 48 小时内的全部加油
create or replace function public._cheat_punish(p_ip text, p_device text, p_reason text) returns void
language plpgsql security definer set search_path = public as $$
declare v bigint := 0;
begin
  if p_ip is null or p_ip = 'unknown' then return; end if;
  if exists (select 1 from blocklist where kind = 'ip' and value = p_ip and until > now() and reason like 'cheat:%') then return; end if;
  insert into blocklist(kind, value, reason, until) values ('ip', p_ip, 'cheat: ' || p_reason, now() + interval '7 days')
  on conflict (kind, value) do update set until = greatest(blocklist.until, excluded.until), reason = excluded.reason;
  with moved as (
    delete from cheer_audit where ip = p_ip and win > now() - interval '48 hours' returning *
  ), ins as (
    insert into cheer_audit_removed(win, team_id, ip, device, n, why)
    select win, team_id, ip, device, n, 'auto: ' || p_reason from moved returning team_id, n
  ), agg as (
    select team_id, sum(n) s from ins group by team_id
  ), upd as (
    update cheers c set count = greatest(0, c.count - a.s) from agg a where c.team_id = a.team_id returning a.s
  )
  select coalesce(sum(s), 0) into v from upd;
  insert into cheat_bans(ip, device, reason, voided) values (p_ip, p_device, p_reason, v);
end $$;

create or replace function public.cheer(p_team text, p_n int, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_n int; want int; v bigint; why text; fs timestamptz; devs int;
  w timestamptz := date_trunc('hour', now());
begin
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  want := least(greatest(coalesce(p_n, 1), 1), 20);

  why := _cheer_bot_reason(p_device, v_ip);
  if why = 'device' then
    perform _cheat_punish(v_ip, p_device, 'fake device id');
  end if;

  if why is null and v_ip <> 'unknown' then
    insert into device_seen(win, ip, device) values (w, v_ip, p_device) on conflict do nothing;
    select count(*) into devs from device_seen where win = w and ip = v_ip;
    if devs >= 60 then
      perform _cheat_punish(v_ip, p_device, 'too many devices on one ip');
      why := 'ip-devices';
    end if;
  end if;

  if why is null then
    select first_seen into fs from devices where device = p_device;
    if not found then
      if v_ip <> 'unknown' and devs > 20 then
        why := 'ip-devices';
      else
        insert into devices(device, ip) values (p_device, v_ip) on conflict (device) do nothing;
        fs := now();
      end if;
    end if;
  end if;

  if why is not null then
    insert into cheer_dropped(win, team_id, reason, n, calls) values (w, p_team, why, want, 1)
    on conflict (win, team_id, reason) do update set n = cheer_dropped.n + excluded.n, calls = cheer_dropped.calls + 1;
    select count into v from cheers where team_id = p_team;
    return coalesce(v, 0);
  end if;

  v_n := _take('cd:m:' || p_device, interval '1 minute', 150, want);
  if v_n > 0 then v_n := _take('cd:d:' || p_device, interval '1 day', 3000, v_n); end if;
  if v_n > 0 and v_ip <> 'unknown' then v_n := _take('ci:m:' || v_ip, interval '1 minute', 1500, v_n); end if;
  if v_n > 0 then v_n := _take('ct:m:' || p_team, interval '1 minute', 400, v_n); end if;
  if v_n > 0 then v_n := _take('ct:h:' || p_team, interval '1 hour', 6000, v_n); end if;
  -- 新设备（登记不满 24 小时）给同一个班的额度
  if v_n > 0 and fs > now() - interval '24 hours' then
    v_n := _take('cty:h:' || p_team, interval '1 hour', 3000, v_n);
    if v_n > 0 then v_n := _take('cty:d:' || p_team, interval '1 day', 10000, v_n); end if;
    if v_n < want then
      insert into cheer_dropped(win, team_id, reason, n, calls) values (w, p_team, 'new-device-cap', want - v_n, 1)
      on conflict (win, team_id, reason) do update set n = cheer_dropped.n + excluded.n, calls = cheer_dropped.calls + 1;
    end if;
  elsif v_n < want then
    perform _strike(p_device, v_ip);
  end if;

  if v_n > 0 then
    insert into cheers(team_id, count) values (p_team, v_n)
    on conflict (team_id) do update set count = cheers.count + excluded.count
    returning count into v;
    insert into cheer_audit(win, team_id, ip, device, n)
    values (w, p_team, v_ip, p_device, v_n)
    on conflict (win, team_id, ip, device) do update set n = cheer_audit.n + excluded.n;
  else
    select count into v from cheers where team_id = p_team;
  end if;
  if random() < 0.005 then
    delete from rate_buckets where win < now() - interval '2 days';
    delete from device_seen where win < now() - interval '2 days';
  end if;
  return coalesce(v, 0);
end $$;

-- 公示（只给数字，不给 IP / 设备号）
create or replace view public.anticheat_stats as select
  (select coalesce(sum(n), 0) from public.cheer_audit_removed)::bigint as voided,
  (select coalesce(sum(n), 0) from public.cheer_dropped)::bigint as blocked,
  (select coalesce(sum(calls), 0) from public.cheer_dropped)::bigint as blocked_calls,
  (select coalesce(sum(n), 0) from public.cheer_dropped where win >= date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai')::bigint as blocked_today,
  (select count(*) from public.cheat_bans)::int as bans,
  (select count(*) from public.blocklist where until > now() and reason like 'cheat:%')::int as banned_now;
create or replace view public.anticheat_teams as
select team_id, sum(v)::bigint as n from (
  select team_id, n as v from public.cheer_audit_removed
  union all select team_id, n from public.cheer_dropped
) x group by team_id having sum(v) > 0 order by 2 desc;
grant select on public.anticheat_stats, public.anticheat_teams to anon, authenticated;

revoke all on function public._cheer_bot_reason(text, text) from public, anon, authenticated;
revoke all on function public._cheat_punish(text, text, text) from public, anon, authenticated;
revoke all on function public.cheer(text, int, text) from public;
grant execute on function public.cheer(text, int, text) to anon, authenticated;

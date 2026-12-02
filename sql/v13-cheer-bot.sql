-- v13：拦截加油刷票脚本（11-22 ~ 11-23 发现）
-- 现象：高一1班的人气几乎全部来自脚本——每次随机造一个 16 位设备号、一次点满 20 下就换号，
--       来源是百度云 / 火山引擎 / 阿里云等机房 IP，被每班每小时 12000 的上限卡住（所以每小时正好 12000）。
--       网站前端生成的设备号固定 24 位，真实用户从来没有 16 位的。
-- 处理：
--   1. 设备号不是 24 位、或来自机房 IP 段 → 静默丢弃（照常返回当前人气，不报错，脚本察觉不到），记到 cheer_dropped 方便观察
--   2. 同一 IP 每小时最多 60 台不同设备加油（学校一个出口 IP 一个班也就几十人；11-22 早上有一个 IP 一小时换了 809 台设备）
--   3. 每班每小时上限 12000 → 6000（真实用户最高的一小时是 3797）
--   这样脚本也不会再占满班级的每小时上限、挡住真同学加油。

create table if not exists public.cheer_dropped (
  win timestamptz not null,
  team_id text not null,
  reason text not null,
  n bigint not null default 0,
  calls bigint not null default 0,
  primary key (win, team_id, reason)
);
alter table public.cheer_dropped enable row level security;
revoke all on public.cheer_dropped from anon, authenticated;

-- 机房 IP 段（只用于加油）：百度云 120.48 / 180.76 / 106.12，火山引擎 115.190 / 101.126，阿里云 8.149
create or replace function public._cheer_bot_reason(p_device text, p_ip text) returns text
language sql immutable as $$
  select case
    when length(p_device) <> 24 then 'device'
    when p_ip ~ '^(120\.48|180\.76|106\.12|115\.190|101\.126|8\.149)\.' then 'dc-ip'
  end
$$;

create or replace function public.cheer(p_team text, p_n int, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_n int; want int; v bigint; why text;
  w timestamptz := date_trunc('hour', now());
begin
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  want := least(greatest(coalesce(p_n, 1), 1), 20);

  why := _cheer_bot_reason(p_device, v_ip);
  -- 同一 IP 这一小时第一次出现的设备，占一个名额；超过 60 台就丢弃
  if why is null and v_ip <> 'unknown'
     and not exists (select 1 from cheer_audit where win = w and ip = v_ip and device = p_device)
     and _take('cn:h:' || v_ip, interval '1 hour', 60, 1) = 0 then
    why := 'ip-devices';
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
  if v_n < want then perform _strike(p_device, v_ip); end if;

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
  if random() < 0.005 then delete from rate_buckets where win < now() - interval '2 days'; end if;
  return coalesce(v, 0);
end $$;

revoke all on function public._cheer_bot_reason(text, text) from public, anon, authenticated;
revoke all on function public.cheer(text, int, text) from public;
grant execute on function public.cheer(text, int, text) to anon, authenticated;

create index if not exists cheer_audit_win_ip_device on public.cheer_audit (win, ip, device);

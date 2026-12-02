-- =====================================================================
--  五虎杯 · v8 记分后台：管理员口令只存 sha256，不进前端源码
--  录入比分后全站（赛程、晋级图、竞猜结算）立刻更新，不用重新上传网站
-- =====================================================================
alter table public.pick_games add column if not exists live boolean not null default false;
alter table public.pick_games add column if not exists live_a int;
alter table public.pick_games add column if not exists live_b int;
alter table public.pick_games add column if not exists updated_at timestamptz;

create table if not exists public.admin_tokens (hash text primary key, note text, created_at timestamptz not null default now());
alter table public.admin_tokens enable row level security;
revoke all on public.admin_tokens from anon, authenticated;
-- 记分口令：只存 sha256，真实口令不进仓库。设置方法：
-- insert into public.admin_tokens(hash, note) values (encode(sha256(convert_to('<你的口令>', 'UTF8')), 'hex'), '组委会记分口令') on conflict do nothing;

create table if not exists public.admin_log (id bigserial primary key, at timestamptz not null default now(), ip text, action text, detail jsonb);
alter table public.admin_log enable row level security;
revoke all on public.admin_log from anon, authenticated;

-- 口令校验：不抛异常（抛异常会回滚失败计数），返回 null = 通过，否则返回错误原因
create or replace function public._admin_err(p_token text) returns text
language plpgsql as $$
declare v_ip text := _client_ip(); w timestamptz := date_trunc('hour', now());
begin
  if coalesce((select n from rate_buckets where key = 'adm:f:' || v_ip and win = w), 0) >= 10 then return 'locked out'; end if;
  if exists (select 1 from admin_tokens where hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')) then return null; end if;
  insert into rate_buckets(key, win, n) values ('adm:f:' || v_ip, w, 1) on conflict (key, win) do update set n = rate_buckets.n + 1;
  insert into admin_log(ip, action) values (v_ip, 'bad token');
  return 'bad token';
end $$;
revoke all on function public._admin_err(text) from public, anon, authenticated;

-- 录比分：p_mode = 'live'（比赛中）| 'final'（终场）| 'clear'（清除）
create or replace function public.admin_set_score(p_token text, p_no int, p_a int, p_b int, p_mode text) returns json
language plpgsql security definer set search_path = public as $$
declare r json; err text := _admin_err(p_token);
begin
  if err is not null then return json_build_object('error', err); end if;
  if p_mode not in ('live', 'final', 'clear') then raise exception 'bad mode'; end if;
  if p_mode <> 'clear' and (p_a is null or p_b is null or p_a < 0 or p_b < 0 or p_a > 300 or p_b > 300) then raise exception 'bad score'; end if;
  if p_mode = 'final' and p_a = p_b then raise exception 'no draw'; end if;
  update pick_games set
    live = (p_mode = 'live'),
    live_a = case when p_mode = 'live' then p_a end,
    live_b = case when p_mode = 'live' then p_b end,
    a_score = case when p_mode = 'final' then p_a end,
    b_score = case when p_mode = 'final' then p_b end,
    updated_at = now()
  where no = p_no;
  if not found then raise exception 'no game'; end if;
  insert into admin_log(ip, action, detail) values (_client_ip(), 'score', json_build_object('no', p_no, 'a', p_a, 'b', p_b, 'mode', p_mode));
  select row_to_json(g) into r from pick_games g where no = p_no;
  return r;
end $$;

-- 填对阵（第二、三阶段的对阵由前面比赛结果决定，后台页面会自动算好再提交）
create or replace function public.admin_set_teams(p_token text, p_no int, p_a text, p_b text) returns json
language plpgsql security definer set search_path = public as $$
declare err text := _admin_err(p_token);
begin
  if err is not null then return json_build_object('error', err); end if;
  if p_a !~ '^g[12]-([1-9]|1[0-2])$' or p_b !~ '^g[12]-([1-9]|1[0-2])$' or p_a = p_b then raise exception 'bad team'; end if;
  update pick_games set a = p_a, b = p_b, updated_at = now() where no = p_no and a_score is null;
  insert into admin_log(ip, action, detail) values (_client_ip(), 'teams', json_build_object('no', p_no, 'a', p_a, 'b', p_b));
  return json_build_object('ok', true);
end $$;

create or replace function public.admin_check(p_token text) returns json
language plpgsql security definer set search_path = public as $$
declare err text := _admin_err(p_token);
begin
  return json_build_object('ok', err is null, 'error', err);
end $$;

revoke all on function public.admin_set_score(text, int, int, int, text) from public, anon, authenticated;
revoke all on function public.admin_set_teams(text, int, text, text) from public, anon, authenticated;
revoke all on function public.admin_check(text) from public, anon, authenticated;
grant execute on function public.admin_set_score(text, int, int, int, text) to anon, authenticated;
grant execute on function public.admin_set_teams(text, int, text, text) to anon, authenticated;
grant execute on function public.admin_check(text) to anon, authenticated;

-- 毒奶榜（反向明灯）：猜错最多的人，至少猜过 2 场、命中率不过半
create or replace view public.pick_jinx_board as
select nick, team, settled, settled - hits as misses
from public._pick_scores
where settled >= 2 and hits * 2 <= settled
order by settled - hits desc, hits asc, settled desc
limit 20;
grant select on public.pick_jinx_board to anon, authenticated;

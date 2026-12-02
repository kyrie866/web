-- v23：虎币账号（11-25，用户反馈「每次登的虎币数不一样」）
-- 原因：网站没有账号，身份 = 浏览器里存的随机设备号。换浏览器（微信里 ↔ Safari / 系统浏览器）、清缓存、换手机，
--       都会变成一个新设备，从 100 虎币重新开始；回到原来的浏览器又是原来的数。数据里 27 个昵称各自出现在 2~10 台设备上。
-- 解决：给设备绑一个「账号名 + 数字密码」。在别的浏览器 / 手机上登录，就把那边的设备号换成绑定的那个，虎币、卡、竞猜全部跟过去。
--   * 一台设备只能绑一个账号；账号名不分大小写、全站唯一；密码 4~8 位数字，只存加盐哈希
--   * 防撞库：同一账号 10 分钟最多试 6 次、一天 30 次；同一 IP 10 分钟最多 40 次
create table if not exists public.accounts (
  name_key text primary key,          -- 小写的账号名，用来查重和登录
  name text not null,                 -- 显示用
  device text not null unique,
  salt text not null,
  pin_hash text not null,
  created_at timestamptz not null default now(),
  last_login timestamptz
);
alter table public.accounts enable row level security;
revoke all on public.accounts from anon, authenticated;

create or replace function public._pin_hash(p_salt text, p_pin text) returns text
language sql immutable as $$ select encode(sha256(convert_to(p_salt || ':' || p_pin, 'UTF8')), 'hex') $$;
revoke all on function public._pin_hash(text, text) from public, anon, authenticated;

-- 这台设备绑的账号（没绑返回 name = null）
create or replace function public.account_me(p_device text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  return json_build_object('name', (select name from accounts where device = p_device));
end $$;

-- 绑定：给当前设备起账号名 + 设密码；已经绑过的设备再调用 = 改密码（账号名要一致）
create or replace function public.account_bind(p_device text, p_name text, p_pin text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_name text := _clean(p_name, 16); v_key text; cur record; v_salt text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('ab:d:' || p_device, interval '1 hour', 10, 1) = 0 then raise exception 'too fast'; end if;
  if char_length(v_name) < 2 then raise exception 'name short'; end if;
  if v_name !~ '^[A-Za-z0-9_一-龥]+$' then raise exception 'name chars'; end if;
  perform _check_text(v_name, '');
  if coalesce(p_pin, '') !~ '^[0-9]{4,8}$' then raise exception 'bad pin'; end if;
  v_key := lower(v_name);
  select * into cur from accounts where device = p_device;
  if found then
    if cur.name_key <> v_key then raise exception 'already bound %', cur.name; end if;
    v_salt := md5(random()::text || clock_timestamp()::text);
    update accounts set salt = v_salt, pin_hash = _pin_hash(v_salt, p_pin) where device = p_device;
    return json_build_object('name', cur.name, 'changed', true);
  end if;
  if exists (select 1 from accounts where name_key = v_key) then raise exception 'name taken'; end if;
  v_salt := md5(random()::text || clock_timestamp()::text);
  insert into accounts(name_key, name, device, salt, pin_hash) values (v_key, v_name, p_device, v_salt, _pin_hash(v_salt, p_pin));
  return json_build_object('name', v_name, 'changed', false);
end $$;

-- 登录：账号名 + 密码对了，返回绑定的设备号（前端换成这个设备号再刷新）
create or replace function public.account_login(p_name text, p_pin text, p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v_key text := lower(_clean(p_name, 16)); a record;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if v_ip <> 'unknown' and _take('al:i:' || v_ip, interval '10 minutes', 40, 1) = 0 then raise exception 'too fast'; end if;
  if _take('al:n:' || v_key, interval '10 minutes', 6, 1) = 0 then raise exception 'too fast'; end if;
  if _take('al:nd:' || v_key, interval '1 day', 30, 1) = 0 then raise exception 'too fast'; end if;
  select * into a from accounts where name_key = v_key;
  if not found or a.pin_hash <> _pin_hash(a.salt, coalesce(p_pin, '')) then raise exception 'login failed'; end if;
  update accounts set last_login = now() where name_key = v_key;
  return json_build_object('name', a.name, 'device', a.device);
end $$;

grant execute on function public.account_me(text), public.account_bind(text, text, text), public.account_login(text, text, text) to anon, authenticated;

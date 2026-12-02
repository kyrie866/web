create table if not exists public.daily_score_keys (hash text primary key);
alter table public.daily_score_keys enable row level security;
revoke all on public.daily_score_keys from public, anon, authenticated;

create or replace function public.submit_daily_result(p_token text, p_no int, p_a int, p_b int)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_ip text := _client_ip();
  today date := (now() at time zone 'Asia/Shanghai')::date;
  g pick_games%rowtype;
begin
  if _take('daily-score:' || v_ip, interval '1 minute', 6, 1) = 0 then
    return json_build_object('error', 'too fast');
  end if;
  if not exists (select 1 from daily_score_keys where hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')) then
    return json_build_object('error', 'bad token');
  end if;
  if p_a is null or p_b is null or p_a not between 0 and 300 or p_b not between 0 and 300 or p_a = p_b then
    return json_build_object('error', 'bad score');
  end if;
  select * into g from pick_games where no = p_no for update;
  if not found or (g.start_at at time zone 'Asia/Shanghai')::date is distinct from today
    or g.start_at > now() or g.a is null or g.b is null then
    return json_build_object('error', 'unavailable game');
  end if;
  if g.a_score is not null and g.b_score is not null then
    if (g.a_score, g.b_score) = (p_a, p_b) then return json_build_object('ok', true); end if;
    return json_build_object('error', 'already final');
  end if;
  update pick_games set a_score = p_a, b_score = p_b, live = false, live_a = null, live_b = null, updated_at = now()
  where no = p_no;
  insert into admin_log(ip, action, detail)
  values (v_ip, 'daily-score', json_build_object('no', p_no, 'a', p_a, 'b', p_b));
  return json_build_object('ok', true);
end $$;

create table if not exists public.coin_bonus_draws (
  device text not null,
  day date not null,
  choice int not null check (choice between 1 and 3),
  amount int not null check (amount in (20, 35, 50, 75, 120)),
  primary key (device, day)
);
alter table public.coin_bonus_draws enable row level security;
revoke all on public.coin_bonus_draws from public, anon, authenticated;

create or replace function public.get_coin_bonus(p_device text) returns json
language sql stable security definer set search_path = public as $$
  select json_build_object('choice', choice, 'amount', amount)
  from coin_bonus_draws where _valid_device(p_device) and device = p_device
    and day = (now() at time zone 'Asia/Shanghai')::date
$$;

create or replace function public.draw_coin_bonus(p_device text, p_choice int) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_ip text := _client_ip();
  today date := (now() at time zone 'Asia/Shanghai')::date;
  roll float;
  prize int;
  awarded int;
begin
  if p_device is null or not _valid_device(p_device) then raise exception 'bad device'; end if;
  if p_choice is null or p_choice not between 1 and 3 then raise exception 'bad choice'; end if;
  perform _guard(p_device, v_ip);
  if _take('coin-bonus:' || v_ip, interval '1 minute', 30, 1) = 0 then raise exception 'too fast'; end if;
  roll := random();
  prize := case when roll < 0.35 then 20 when roll < 0.65 then 35 when roll < 0.85 then 50 when roll < 0.97 then 75 else 120 end;
  insert into coin_bonus_draws(device, day, choice, amount) values (p_device, today, p_choice, prize)
  on conflict (device, day) do nothing returning amount into awarded;
  if awarded is not null then
    insert into coin_grants(device, amount, reason) values (p_device, awarded, '每日虎币宝箱');
  end if;
  return json_build_object('draw', get_coin_bonus(p_device), 'me', my_cards(p_device));
end $$;

revoke all on function public.submit_daily_result(text,int,int,int), public.get_coin_bonus(text), public.draw_coin_bonus(text,int) from public;
grant execute on function public.submit_daily_result(text,int,int,int), public.get_coin_bonus(text), public.draw_coin_bonus(text,int) to anon, authenticated;

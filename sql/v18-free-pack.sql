-- v18 卡包降价：每天第一包免费，之后每包 30 虎币（原来 40、没有免费包）
-- 用户反馈：只靠每日签到 +20 根本抽不起。签到奖励不改（改了会让以前所有签到都补发，打乱竞猜的虎币榜）。
-- 注意：create or replace 会保留函数现有权限（卡牌下线期间 open_pack 对 anon 没有执行权限）。

create or replace function public.my_cards(p_device text) returns json
language plpgsql stable security definer set search_path = public as $$
declare w record; today timestamptz := date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai'; res json;
begin
  if not _valid_device(p_device) then
    return json_build_object('owned', '[]'::json, 'dust', 0, 'pity', 0, 'today', 0, 'balance', 100, 'lineup', '[]'::json, 'pts', 0);
  end if;
  select * into w from card_wallet where device = p_device;
  select json_build_object(
    'owned', coalesce((select json_agg(json_build_object('id', card_id, 'cnt', cnt)) from card_owned where device = p_device), '[]'::json),
    'dust', coalesce(w.dust, 0), 'pity', coalesce(w.pity, 0), 'packs', coalesce(w.packs, 0),
    'today', (select count(*) from card_packs where device = p_device and at >= today),
    'free', not exists (select 1 from card_packs where device = p_device and at >= today and cost = 0),
    'balance', _balance(p_device),
    'nick', w.nick, 'team', w.team,
    'lineup', coalesce((select json_agg(json_build_object('slot', slot, 'id', card_id, 'since', since) order by slot) from lineup_slots where device = p_device), '[]'::json),
    'pts', coalesce((select pts from _lineup_points where device = p_device), 0),
    'rk', (select rk from (select device, rank() over (order by pts desc) rk from _lineup_points where size > 0) x where x.device = p_device)
  ) into res;
  return res;
end $$;

create or replace function public.open_pack(p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); today timestamptz := date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai';
  cost int := 30; w record; got text[] := '{}'; out json[] := '{}'; r text; cid text; c record; old int; gain int; total_gain int := 0;
  legend_hit boolean := false; force boolean; i int; synced text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('op:m:' || p_device, interval '1 minute', 6, 1) = 0 then raise exception 'too fast'; end if;
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  select * into w from card_wallet where device = p_device for update;
  if (select count(*) from card_packs where device = p_device and at >= today) >= 5 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and (select count(*) from card_packs where ip = v_ip and at >= today) >= 30 then raise exception 'ip limit'; end if;
  -- 每天第一包免费
  if not exists (select 1 from card_packs cp where cp.device = p_device and cp.at >= today and cp.cost = 0) then cost := 0; end if;
  if cost > 0 and _balance(p_device) < cost then raise exception 'no coins %', _balance(p_device); end if;

  -- 卡池每 10 分钟跟全明星票数同步一次
  select value into synced from settings where key = 'cards_synced_at';
  if synced is null or synced::timestamptz < now() - interval '10 minutes' then perform _cards_sync(); end if;

  if cost > 0 then insert into coin_spend(device, amount, reason, ip) values (p_device, cost, 'pack', v_ip); end if;

  for i in 1..3 loop
    force := (i = 3 and not legend_hit and w.pity >= 9);
    r := _pick_rarity(i, force);
    cid := _draw_card(r);
    select * into c from cards where id = cid;
    if c.rarity = 'legend' then legend_hit := true; end if;
    select cnt into old from card_owned where device = p_device and card_id = cid;
    if old is null then
      insert into card_owned(device, card_id, cnt) values (p_device, cid, 1);
      gain := 0;
    elsif old < 4 then
      update card_owned set cnt = cnt + 1 where device = p_device and card_id = cid;
      gain := _dust_for(c.rarity, false);
    else
      gain := _dust_for(c.rarity, true);
    end if;
    total_gain := total_gain + gain;
    got := got || cid;
    out := out || json_build_object('id', cid, 'rarity', c.rarity, 'isNew', old is null, 'stars', least(coalesce(old, 0) + 1, 4) - 1, 'dust', gain);
  end loop;

  update card_wallet set dust = dust + total_gain, packs = packs + 1,
    pity = case when legend_hit then 0 else pity + 1 end, updated_at = now()
  where device = p_device;
  insert into card_packs(device, ip, cards, cost) values (p_device, v_ip, got, cost);

  return json_build_object('cards', array_to_json(out), 'me', my_cards(p_device));
end $$;

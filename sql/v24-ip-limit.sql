-- v24：开包的「同一网络每天 30 包」放宽到 300 包（11-25）
-- 原因：学校 / 家里的网络是很多人共用一个出口 IP。11-25 晚 60.29.197.80 这个 IP 上 10 台设备一共开了 30 包就触顶，
--       后面同一网络的人（包括管理员自己）开第一包就被拦，提示「这个网络今天开包太多了」。
-- 每台设备每天 5 包、每天 1 包免费、每分钟 6 次的限制不变。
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
  if v_ip <> 'unknown' and (select count(*) from card_packs where ip = v_ip and at >= today) >= 300 then raise exception 'ip limit'; end if;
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

create or replace function public._draw_legend_card() returns text
language plpgsql volatile security definer set search_path = public as $$
declare
  teacher constant text := 'x-liu-peihang';
  teacher_active boolean;
  selected text;
begin
  select exists(select 1 from cards where id=teacher and active and rarity='legend' and art is not null) into teacher_active;
  if teacher_active and random() < 0.0025 then return teacher; end if;
  select id into selected from cards
  where id<>teacher and active and rarity='legend' and art is not null
  order by random() limit 1;
  if selected is null and teacher_active then return teacher; end if;
  return selected;
end $$;
revoke all on function public._draw_legend_card() from public,anon,authenticated;

create or replace function public._draw_card(p_rarity text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare selected text; tiers text[] := array['legend','epic','rare','common']; tier_index int;
begin
  tier_index := array_position(tiers,p_rarity);
  while tier_index <= 4 loop
    if tier_index = 1 then
      selected := _draw_legend_card();
    else
      select id into selected from cards where active and rarity=tiers[tier_index] order by random() limit 1;
    end if;
    if selected is not null then return selected; end if;
    tier_index := tier_index + 1;
  end loop;
  raise exception 'empty pool';
end $$;

create or replace function public.open_pack(p_device text) returns json
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); today timestamptz := date_trunc('day', now() at time zone 'Asia/Shanghai') at time zone 'Asia/Shanghai';
  cost int := 20; w record; got text[] := '{}'; out json[] := '{}'; r text; cid text; c record; old int; gain int; total_gain int := 0;
  legend_hit boolean := false; force boolean; i int; synced text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('op:m:' || p_device, interval '1 minute', 6, 1) = 0 then raise exception 'too fast'; end if;
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  select * into w from card_wallet where device = p_device for update;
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

create or replace function public.open_legend_pack(p_device text, p_request text) returns json
language plpgsql security definer set search_path = public as $$
declare
  v_ip text := _client_ip();
  cid text;
  old int;
  gain int := 0;
  receipt jsonb;
  balance int;
begin
  if p_device is null or not _valid_device(p_device) then raise exception 'bad device'; end if;
  if p_request is null or p_request !~ '^[a-f0-9]{32}$' then raise exception 'bad request'; end if;
  perform _guard(p_device, v_ip);
  insert into card_wallet(device) values (p_device) on conflict do nothing;
  perform 1 from card_wallet where device = p_device for update;
  select card into receipt from legend_pack_receipts where device = p_device and request_id = p_request;
  if found then return json_build_object('cards', jsonb_build_array(receipt), 'me', my_cards(p_device)); end if;
  if _take('legend-pack:' || p_device, interval '1 minute', 6, 1) = 0 then raise exception 'too fast'; end if;
  balance := _balance(p_device);
  if balance < 150 then raise exception 'no coins %', balance; end if;

  cid := _draw_legend_card();
  if cid is null then raise exception 'empty pool'; end if;
  insert into coin_spend(device, amount, reason, ip) values (p_device, 150, 'legend_pack', v_ip);
  select cnt into old from card_owned where device = p_device and card_id = cid;
  if old is null then
    insert into card_owned(device, card_id, cnt) values (p_device, cid, 1);
  elsif old < 4 then
    update card_owned set cnt = cnt + 1 where device = p_device and card_id = cid;
    gain := _dust_for('legend', false);
  else
    gain := _dust_for('legend', true);
  end if;
  update card_wallet set dust = dust + gain, packs = packs + 1, updated_at = now() where device = p_device;
  receipt := jsonb_build_object('id', cid, 'rarity', 'legend', 'isNew', old is null, 'stars', least(coalesce(old, 0) + 1, 4) - 1, 'dust', gain);
  insert into legend_pack_receipts(device, request_id, card) values (p_device, p_request, receipt);
  return json_build_object('cards', jsonb_build_array(receipt), 'me', my_cards(p_device));
end $$;


update public.star_players set name='刘佩杭' where id='liu-peihang';
update public.cards set name='刘佩杭' where id='x-liu-peihang';

update public.cards set ovr=85, art='{"src":"players/cards/chen-yue-scene-85.webp","w":720,"h":1008}' where id='x-chen-yue';

insert into public.star_players(id,name) values('wang-zexuan','王泽暄')
on conflict (id) do update set name=excluded.name;
insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active)
values ('x-wang-zexuan','player','王泽暄','g2-7',23,94,'legend','{"src":"players/cards/wang-zexuan-splash.webp","w":720,"h":908,"plate":[359,805,0.86]}',null,true,true)
on conflict (id) do update set name=excluded.name,team=excluded.team,number=excluded.number,ovr=excluded.ovr,rarity=excluded.rarity,art=excluded.art,manual=true,active=true;

update public.cards set ovr=94,rarity='legend',art=jsonb_set(art,'{src}','"players/cards/liang-shaohua-season-94.webp"'),manual=true where id='x-liang-shaohua';

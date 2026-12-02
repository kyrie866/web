create table if not exists public.legend_pack_receipts (
  device text not null,
  request_id text not null,
  card jsonb not null,
  primary key (device, request_id)
);
alter table public.legend_pack_receipts enable row level security;
revoke all on public.legend_pack_receipts from public, anon, authenticated;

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

  select id into cid from cards where active and rarity = 'legend' and art is not null order by random() limit 1;
  if not found then raise exception 'empty pool'; end if;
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

revoke all on function public.open_legend_pack(text,text) from public;
grant execute on function public.open_legend_pack(text,text) to anon, authenticated;

create or replace function public._pick_rarity(p_slot int, p_force_legend boolean) returns text
language plpgsql volatile as $$
declare x float := random();
begin
  if p_force_legend then return 'legend'; end if;
  if p_slot < 3 then
    return case when x < 0.02 then 'legend' when x < 0.10 then 'epic' when x < 0.18 then 'common' else 'rare' end;
  end if;
  return case when x < 0.04 then 'legend' when x < 0.20 then 'epic' when x < 0.36 then 'common' else 'rare' end;
end $$;

insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,active,manual) values
  ('x-pang-shuo','player','庞硕','g2-11',null,61,'common','{"src":"players/cards/pang-shuo.webp","w":720,"h":1008}',null,true,true),
  ('x-wei-yanhe','player','韦岩赫','g2-11',null,83,'rare','{"src":"players/cards/wei-yanhe.webp","w":720,"h":1008}',null,true,true)
on conflict (id) do update set name=excluded.name,team=excluded.team,ovr=excluded.ovr,rarity=excluded.rarity,art=excluded.art,active=true,manual=true;

update public.cards set name='李峻熙', art=jsonb_set(art,'{src}','"players/cards/li-junxi-corrected.webp"')
where id='x-li-junxi';
update public.cards set team='g2-8' where id='x-sun-zhe';
update public.cards set art=jsonb_set(art,'{src}','"players/cards/lai-yuming-stadium.webp"') where id='x-lai-yuming';

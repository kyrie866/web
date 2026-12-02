-- v19：卡池只放有卡面的卡 + 第一批图卡 + 付鸿茁进球星卡评分
--   1. 卡池只保留有卡面图（art）的卡：没图的球员卡、班级卡全部下架（active = false），以后补了图再上
--   2. _draw_card：抽到的稀有度卡池里没有时，先往下顺延、再往上顺延（原来只往下，没有普通卡时会报错）
--   3. 新卡：付鸿茁（传奇 96，用户做的卡面）；曹凌岳 / 吴润洲 / 高靖淋（稀有 82，tools/make-card.mjs 生成）
--   4. 付鸿茁加进球星卡评分（star_players）

insert into public.star_players(id, name) values ('fu-hongzhuo', '付鸿茁') on conflict (id) do update set name = excluded.name;

insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('p-24', 'player', '付鸿茁', 'g2-4', 67, 96, 'legend', '{"src":"players/cards/fu-hongzhuo.webp","w":720,"h":913,"logo":[598,634,30],"plate":[390,720,0.85]}', 24, true),
  ('p-18', 'player', '曹凌岳', 'g2-4', 28, 82, 'rare', '{"src":"players/cards/cao-lingyue.webp","w":720,"h":1008}', 18, true),
  ('p-19', 'player', '吴润洲', 'g2-4', 30, 82, 'rare', '{"src":"players/cards/wu-runzhou.webp","w":720,"h":1008}', 19, true),
  ('x-gao-jinglin', 'player', '高靖淋', 'g2-4', 11, 82, 'rare', '{"src":"players/cards/gao-jinglin.webp","w":720,"h":1008}', null, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

create or replace function public._cards_sync() returns void
language plpgsql security definer set search_path = public as $$
begin
  insert into cards(id, kind, name, team, ovr, rarity, nominee_id)
  select 'p-' || n.id, 'player', n.name, n.team,
         75 + (least(v.cnt, 60) * 20 / 60),
         case when v.cnt >= 30 then 'epic' when v.cnt >= 10 then 'rare' else 'common' end,
         n.id
  from allstar_nominees n
  join (select nominee_id, count(*)::int as cnt from allstar_votes group by nominee_id) v on v.nominee_id = n.id
  where not n.hidden and v.cnt >= 3 and n.id not in (select nominee_id from card_exclude)
  on conflict (id) do update set
    name = case when cards.manual then cards.name else excluded.name end,
    team = case when cards.manual then cards.team else excluded.team end,
    ovr = case when cards.manual then cards.ovr else excluded.ovr end,
    rarity = case when cards.manual then cards.rarity else excluded.rarity end,
    active = true;
  update cards set active = false
  where kind = 'player' and not manual
    and (nominee_id in (select id from allstar_nominees where hidden) or nominee_id in (select nominee_id from card_exclude));
  -- 卡包里只放有卡面图的卡
  update cards set active = false where art is null and active;
  insert into settings(key, value) values ('cards_synced_at', now()::text)
  on conflict (key) do update set value = excluded.value;
end $$;
revoke all on function public._cards_sync() from public, anon, authenticated;

create or replace function public._draw_card(p_rarity text) returns text language plpgsql volatile security definer set search_path = public as $$
declare order_list text[] := array['legend', 'epic', 'rare', 'common']; i int; j int; v text;
begin
  i := coalesce(array_position(order_list, p_rarity), 4);
  -- 先往下找（没有史诗就给稀有），再往上找（没有普通卡就给稀有）
  for j in i..4 loop
    select id into v from cards where active and rarity = order_list[j] order by random() limit 1;
    if v is not null then return v; end if;
  end loop;
  for j in reverse i - 1..1 loop
    select id into v from cards where active and rarity = order_list[j] order by random() limit 1;
    if v is not null then return v; end if;
  end loop;
  raise exception 'empty pool';
end $$;
revoke all on function public._draw_card(text) from public, anon, authenticated;

select public._cards_sync();

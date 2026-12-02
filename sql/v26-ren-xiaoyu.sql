-- v26：任萧宇（高二4班 #23，史诗 86，tools/make-card.mjs 生成）进卡池
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('x-ren-xiaoyu', 'player', '任萧宇', 'g2-4', 23, 86, 'epic', '{"src":"players/cards/ren-xiaoyu.webp","w":720,"h":1008}', null, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;
select public._cards_sync();

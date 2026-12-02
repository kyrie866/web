-- 高二4班加入两张稀有卡，吴润洲沿用原卡牌 ID 更新总评。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, manual, active) values
  ('x-yu-zihan', 'player', '于子涵', 'g2-4', null, 83, 'rare', '{"src":"players/cards/yu-zihan-scene.webp","w":720,"h":1008}'::jsonb, true, true),
  ('x-xing-yifei', 'player', '邢逸飞', 'g2-4', 24, 84, 'rare', '{"src":"players/cards/xing-yifei-scene.webp","w":720,"h":1008}'::jsonb, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, manual = true, active = true;

update public.cards
set ovr = 87, art = art || '{"src":"players/cards/wu-runzhou-87.webp"}'::jsonb
where id = 'p-19' and name = '吴润洲' and active;

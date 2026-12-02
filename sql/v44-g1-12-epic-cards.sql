-- 吕政轩、关昊泽的史诗卡使用新卡牌 ID，沿用已有全明星提名的关联。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active)
values
  ('x-lv-zhengxuan', 'player', '吕政轩', 'g1-12', null, 88, 'epic', '{"src":"players/cards/lv-zhengxuan.webp","w":720,"h":1008}'::jsonb, 87, true, true),
  ('x-guan-haoze', 'player', '关昊泽', 'g1-12', null, 88, 'epic', '{"src":"players/cards/guan-haoze.webp","w":720,"h":1008}'::jsonb, 64, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

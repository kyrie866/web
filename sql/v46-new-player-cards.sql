-- 这批球员只加入抽卡池。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active) values
  ('x-li-junxi', 'player', '李俊熙', 'g2-8', null, 91, 'epic', '{"w":720,"h":1008,"src":"players/cards/li-junxi.webp"}'::jsonb, null, true, true),
  ('x-wang-zican', 'player', '王子璨', 'g2-6', null, 91, 'epic', '{"w":720,"h":1008,"src":"players/cards/wang-zican.webp"}'::jsonb, null, true, true),
  ('x-xie-yongbo', 'player', '谢咏博', 'g2-4', 10, 91, 'epic', '{"w":720,"h":1008,"src":"players/cards/xie-yongbo.webp"}'::jsonb, null, true, true),
  ('x-liu-shuo', 'player', '刘朔', 'g1-10', null, 93, 'epic', '{"w":720,"h":1008,"src":"players/cards/liu-shuo.webp"}'::jsonb, null, true, true),
  ('x-wang-fengchi', 'player', '王凤篪', 'g2-3', 7, 91, 'epic', '{"w":720,"h":1008,"src":"players/cards/wang-fengchi.webp"}'::jsonb, 28, true, true),
  ('x-wei-fangzhou', 'player', '魏方洲', 'g2-12', null, 84, 'rare', '{"w":720,"h":1008,"src":"players/cards/wei-fangzhou.webp"}'::jsonb, null, true, true),
  ('x-wang-zihe', 'player', '王子赫', 'g2-12', null, 83, 'rare', '{"w":720,"h":1008,"src":"players/cards/wang-zihe.webp"}'::jsonb, null, true, true),
  ('x-li-peiliang', 'player', '李沛良', 'g2-12', null, 82, 'rare', '{"w":720,"h":1008,"src":"players/cards/li-peiliang.webp"}'::jsonb, null, true, true),
  ('x-zhang-gaorui', 'player', '张高睿', 'g2-12', null, 85, 'epic', '{"w":720,"h":1008,"src":"players/cards/zhang-gaorui.webp"}'::jsonb, null, true, true),
  ('x-tian-haowen', 'player', '田皓文', 'g2-8', null, 90, 'epic', '{"w":720,"h":1008,"src":"players/cards/tian-haowen.webp"}'::jsonb, null, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

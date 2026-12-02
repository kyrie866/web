-- 高二10班的 10 张球星卡，仅加入抽卡卡池。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active) values
  ('x-lu-xinyan', 'player', '卢昕言', 'g2-10', null, 82, 'rare', '{"w":720,"h":1008,"src":"players/cards/lu-xinyan.webp"}'::jsonb, null, true, true),
  ('x-guo-fengyuan', 'player', '郭丰源', 'g2-10', 41, 84, 'rare', '{"w":720,"h":1008,"src":"players/cards/guo-fengyuan.webp"}'::jsonb, 11, true, true),
  ('x-chen-yue', 'player', '陈岳', 'g2-10', 48, 83, 'rare', '{"w":720,"h":1008,"src":"players/cards/chen-yue.webp"}'::jsonb, 12, true, true),
  ('x-tian-yayun', 'player', '田亚运', 'g2-10', null, 91, 'epic', '{"w":720,"h":1008,"src":"players/cards/tian-yayun.webp"}'::jsonb, 8, true, true),
  ('x-hao-chenshuo', 'player', '郝晨朔', 'g2-10', null, 82, 'rare', '{"w":720,"h":1008,"src":"players/cards/hao-chenshuo.webp"}'::jsonb, null, true, true),
  ('x-lai-yuming', 'player', '赖禹铭', 'g2-10', 35, 86, 'epic', '{"w":720,"h":1008,"src":"players/cards/lai-yuming.webp"}'::jsonb, 39, true, true),
  ('x-shao-yibo', 'player', '邵艺博', 'g2-10', null, 83, 'rare', '{"w":720,"h":1008,"src":"players/cards/shao-yibo.webp"}'::jsonb, null, true, true),
  ('x-yin-zhaorui', 'player', '尹兆睿', 'g2-10', null, 84, 'rare', '{"w":720,"h":1008,"src":"players/cards/yin-zhaorui.webp"}'::jsonb, null, true, true),
  ('x-zhao-jiaye', 'player', '赵枷烨', 'g2-10', 38, 85, 'epic', '{"w":720,"h":1008,"src":"players/cards/zhao-jiaye.webp"}'::jsonb, 9, true, true),
  ('x-guo-hongyou', 'player', '郭宏佑', 'g2-10', null, 88, 'epic', '{"w":720,"h":1008,"src":"players/cards/guo-hongyou.webp"}'::jsonb, null, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id,
  manual = true, active = true;

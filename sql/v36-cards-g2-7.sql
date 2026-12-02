-- 高二7班的 8 张球星卡。仅更新卡池定义，首次上线使用全新的卡牌 ID。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active) values
  ('x-wang-zexuan', 'player', '王泽暄', 'g2-7', 23, 84, 'rare', '{"w":720,"h":1008,"src":"players/cards/wang-zexuan.webp"}'::jsonb, 46, true, true),
  ('x-zhang-mingjun', 'player', '张明郡', 'g2-7', 14, 82, 'rare', '{"w":720,"h":1008,"src":"players/cards/zhang-mingjun.webp"}'::jsonb, null, true, true),
  ('x-zhang-junwei', 'player', '张峻玮', 'g2-7', 7, 83, 'rare', '{"w":720,"h":1008,"src":"players/cards/zhang-junwei.webp"}'::jsonb, null, true, true),
  ('x-liang-shaohua', 'player', '梁绍华', 'g2-7', 13, 88, 'epic', '{"w":720,"h":1008,"src":"players/cards/liang-shaohua.webp"}'::jsonb, null, true, true),
  ('x-huang-chengrui', 'player', '黄成睿', 'g2-7', 3, 81, 'rare', '{"w":720,"h":1008,"src":"players/cards/huang-chengrui.webp"}'::jsonb, null, true, true),
  ('x-guo-wuxuan', 'player', '郭武轩', 'g2-7', 30, 84, 'rare', '{"w":720,"h":1008,"src":"players/cards/guo-wuxuan.webp"}'::jsonb, null, true, true),
  ('x-xu-ruiling', 'player', '徐瑞玲', 'g2-7', 88, 82, 'rare', '{"w":720,"h":1008,"src":"players/cards/xu-ruiling.webp"}'::jsonb, null, true, true),
  ('x-li-shijia', 'player', '李世嘉', 'g2-7', 11, 83, 'rare', '{"w":720,"h":1008,"src":"players/cards/li-shijia.webp"}'::jsonb, null, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id,
  manual = true, active = true;

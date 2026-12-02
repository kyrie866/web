-- v20：第二批图卡（高二11班）+ 李茂嘉进球星卡评分
--   李茂嘉（传奇 96，用户做的卡面）；王潇 / 谢峻箫 / 王俊涵 / 姚书源 / 申瀚宇（稀有 82，tools/make-card.mjs 生成）
insert into public.star_players(id, name) values ('li-maojia', '李茂嘉') on conflict (id) do update set name = excluded.name;

insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('x-li-maojia', 'player', '李茂嘉', 'g2-11', null, 96, 'legend', '{"src":"players/cards/li-maojia.webp","w":720,"h":978,"logo":[604,737,42],"plate":[370,815,0.95]}', null, true),
  ('p-25', 'player', '王潇', 'g2-11', null, 82, 'rare', '{"src":"players/cards/wang-xiao.webp","w":720,"h":1008}', 25, true),
  ('p-21', 'player', '谢峻箫', 'g2-11', null, 82, 'rare', '{"src":"players/cards/xie-junxiao.webp","w":720,"h":1008}', 21, true),
  ('x-wang-junhan', 'player', '王俊涵', 'g2-11', null, 82, 'rare', '{"src":"players/cards/wang-junhan.webp","w":720,"h":1008}', null, true),
  ('x-yao-shuyuan', 'player', '姚书源', 'g2-11', null, 82, 'rare', '{"src":"players/cards/yao-shuyuan.webp","w":720,"h":1008}', null, true),
  ('x-shen-hanyu', 'player', '申瀚宇', 'g2-11', null, 82, 'rare', '{"src":"players/cards/shen-hanyu.webp","w":720,"h":1008}', null, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

select public._cards_sync();

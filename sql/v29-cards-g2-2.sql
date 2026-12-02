-- v29：高二2班 8 张卡（11-25 深夜，用户发合影 + 从左到右的名字；中间红框 7 号用户自己做）
--   刘智杰 史诗 85；其余稀有：代之瀚 84、赵灿辰 83（全明星候选人 26）、何邢言 82、李炯溯 81、滕奕辰 80、王钟瑞 79、杜玉炜 78
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('x-liu-zhijie', 'player', '刘智杰', 'g2-2', 20, 85, 'epic', '{"src":"players/cards/liu-zhijie.webp","w":720,"h":1008}', null, true),
  ('x-dai-zhihan', 'player', '代之瀚', 'g2-2', 5, 84, 'rare', '{"src":"players/cards/dai-zhihan.webp","w":720,"h":1008}', null, true),
  ('p-26', 'player', '赵灿辰', 'g2-2', 1, 83, 'rare', '{"src":"players/cards/zhao-canchen.webp","w":720,"h":1008}', 26, true),
  ('x-he-xingyan', 'player', '何邢言', 'g2-2', 8, 82, 'rare', '{"src":"players/cards/he-xingyan.webp","w":720,"h":1008}', null, true),
  ('x-li-jiongsu', 'player', '李炯溯', 'g2-2', 17, 81, 'rare', '{"src":"players/cards/li-jiongsu.webp","w":720,"h":1008}', null, true),
  ('x-teng-yichen', 'player', '滕奕辰', 'g2-2', 11, 80, 'rare', '{"src":"players/cards/teng-yichen.webp","w":720,"h":1008}', null, true),
  ('x-wang-zhongrui', 'player', '王钟瑞', 'g2-2', 23, 79, 'rare', '{"src":"players/cards/wang-zhongrui.webp","w":720,"h":1008}', null, true),
  ('x-du-yuwei', 'player', '杜玉炜', 'g2-2', 13, 78, 'rare', '{"src":"players/cards/du-yuwei.webp","w":720,"h":1008}', null, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;
select public._cards_sync();

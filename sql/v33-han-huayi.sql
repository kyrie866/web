-- v33：韩华懿（高一12班，SF/SG 射手，传奇 96，用户做的卡面）进球星卡评分和卡池
insert into public.star_players(id, name) values ('han-huayi', '韩华懿') on conflict (id) do update set name = excluded.name;
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('p-79', 'player', '韩华懿', 'g1-12', null, 96, 'legend', '{"src":"players/cards/han-huayi.webp","w":720,"h":966,"plate":[420,835,0.9]}', 79, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;
select public._cards_sync();

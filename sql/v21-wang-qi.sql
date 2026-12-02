-- v21：汪奇（高二11班，内线，传奇 96，用户做的卡面）进球星卡评分和卡池
insert into public.star_players(id, name) values ('wang-qi', '汪奇') on conflict (id) do update set name = excluded.name;
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('p-16', 'player', '汪奇', 'g2-11', null, 96, 'legend', '{"src":"players/cards/wang-qi.webp","w":720,"h":972,"logo":[614,718,36],"plate":[371,798]}', 16, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;
select public._cards_sync();

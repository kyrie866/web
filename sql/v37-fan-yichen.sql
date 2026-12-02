-- 樊一辰（高二8班）88 分史诗卡，加入抽卡卡池。
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active)
values ('x-fan-yichen', 'player', '樊一辰', 'g2-8', null, 88, 'epic',
  '{"w":720,"h":1008,"src":"players/cards/fan-yichen.webp"}'::jsonb, 146, true, true)
on conflict (id) do update set name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id,
  manual = true, active = true;

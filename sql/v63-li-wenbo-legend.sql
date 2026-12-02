insert into public.star_players(id, name)
values ('li-wenbo', '李文博')
on conflict (id) do update set name = excluded.name;

insert into public.cards(id, kind, name, team, ovr, rarity, art, manual, active)
values (
  'x-li-wenbo', 'player', '李文博', 'g2-3', 96, 'legend',
  '{"src":"players/cards/li-wenbo-alumni.webp","w":500,"h":709,"plate":[255,595,0.73]}',
  true, true
)
on conflict (id) do update set name = excluded.name, team = excluded.team,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art,
  manual = true, active = true;

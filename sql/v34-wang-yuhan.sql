-- 王喻涵（高二1班）加入球员评分和传奇卡池，沿用全明星候选人 13 的卡牌 ID。
with player as (
  insert into public.star_players(id, name)
  values ('wang-yuhan', '王喻涵')
  on conflict (id) do update set name = excluded.name
  returning name
)
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual, active)
select 'p-13', 'player', name, 'g2-1', null, 100, 'legend',
  '{"src":"players/cards/wang-yuhan.webp","w":720,"h":927,"plate":[360,830,0.62],"ovrLabel":["GOAT",545,112]}'::jsonb,
  13, true, true
from player
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number,
  ovr = excluded.ovr, rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

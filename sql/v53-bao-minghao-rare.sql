insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active)
values ('x-bao-minghao','player','包明昊','g2-3',34,84,'rare','{"src":"players/cards/bao-minghao.webp","w":720,"h":1008}',null,true,true)
on conflict (id) do update set name=excluded.name, team=excluded.team, number=excluded.number, ovr=excluded.ovr,
  rarity=excluded.rarity, art=excluded.art, manual=true, active=true;

insert into public.star_players(id,name) values ('yi-haotong','伊浩铜')
on conflict(id) do update set name=excluded.name;

update public.star_players set name='樊一宸' where id='fan-yichen';
update public.cards set name='樊一宸' where id='x-fan-yichen';
update public.cards set art='{"src":"players/cards/lan-zetian-prime-gold.webp","w":720,"h":960}' where id='p-33';

insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active)
values('x-yi-haotong','player','伊浩铜','g2-6',null,95,'legend','{"src":"players/cards/yi-haotong-season3.webp","w":720,"h":947}',null,true,true)
on conflict (id) do update set name=excluded.name,team=excluded.team,ovr=excluded.ovr,rarity=excluded.rarity,art=excluded.art,manual=true,active=true;

insert into public.star_players(id,name) values
  ('liu-peihang','刘佩航'),
  ('fan-yichen','樊一辰'),
  ('xu-langjun','徐朗珺'),
  ('cui-liming','崔立铭'),
  ('xing-xuanhao','邢轩昊'),
  ('cao-jingxi','曹景淅')
on conflict (id) do update set name=excluded.name;

insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active) values
  ('x-fan-yichen','player','樊一辰','g2-8',67,94,'legend','{"src":"players/cards/fan-yichen-glow.webp","w":720,"h":1001}',146,true,true),
  ('p-29','player','徐朗珺','g2-3',0,94,'legend','{"src":"players/cards/xu-langjun-heat.webp","w":720,"h":870,"plate":[354,767,0.82]}',29,true,true),
  ('p-5','player','崔立铭','g2-6',88,96,'legend','{"src":"players/cards/cui-liming-battlegrounds.webp","w":720,"h":960,"plate":[360,808,0.95]}',5,true,true),
  ('x-liu-peihang','player','刘佩航','teachers',7,100,'legend','{"src":"players/cards/liu-peihang-goat.webp","w":720,"h":962,"ratingLabel":"GOAT"}',null,true,true)
on conflict (id) do update set name=excluded.name,team=excluded.team,number=excluded.number,ovr=excluded.ovr,rarity=excluded.rarity,art=excluded.art,nominee_id=excluded.nominee_id,manual=true,active=true;

update public.cards set art='{"src":"players/cards/wang-fengchi-calf.webp","w":720,"h":1008}',manual=true where id='x-wang-fengchi';

update public.cards set ovr=88,art='{"src":"players/cards/li-peiliang-drive-88.webp","w":720,"h":1008}',manual=true where id='x-li-peiliang';

update public.cards set name='庞朔',art='{"src":"players/cards/pang-shuo-corrected.webp","w":720,"h":1008}',manual=true where id='x-pang-shuo';

update public.cards set name='郭泓佑',ovr=90,art='{"src":"players/cards/guo-hongyou-corrected-90.webp","w":720,"h":1008}',manual=true where id='x-guo-hongyou';

update public.cards set name='谢峻箫',ovr=91,art='{"src":"players/cards/xie-junxiao-prime.webp","w":720,"h":949,"plate":[343,819,0.84]}',manual=true where id='p-21';

insert into public.card_exclude(nominee_id,why)
select id, '只参加球员评分' from public.allstar_nominees where name='邢轩昊' and team in ('g1-6','g1-7')
on conflict (nominee_id) do nothing;

update public.cards set active=false,manual=true where name='邢轩昊' and team in ('g1-6','g1-7');

update public.cards set art='{"src":"players/cards/han-huayi-pink.webp","w":720,"h":971,"plate":[352,861,0.82]}',manual=true where id='p-79';

update public.cards set name='曹景淅',ovr=94,rarity='legend',art='{"src":"players/cards/cao-jingxi-battlegrounds.webp","w":720,"h":931,"plate":[360,811,0.92]}',active=true,manual=true where id='p-22';

update public.cards set art='{"src":"players/cards/zhang-gaorui-hair.webp","w":720,"h":1008}',manual=true where id='x-zhang-gaorui';

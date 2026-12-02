-- 孙喆、李海威加入球员评分和传奇卡池，汪奇及梁少华沿用原卡牌。
insert into public.star_players(id,name) values ('sun-zhe','孙喆'), ('li-haiwei','李海威')
on conflict (id) do update set name = excluded.name;

insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active) values
  ('x-sun-zhe','player','孙喆','g2-9',null,94,'legend','{"src":"players/cards/sun-zhe.webp","w":720,"h":926,"plate":[330,822]}'::jsonb,null,true,true),
  ('x-li-haiwei','player','李海威','g2-9',null,94,'legend','{"src":"players/cards/li-haiwei.webp","w":720,"h":926,"plate":[360,824,0.9]}'::jsonb,56,true,true)
on conflict (id) do update set name = excluded.name, team = excluded.team, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

update public.cards set name='梁少华', ovr=91, active=true, art='{"src":"players/cards/liang-shaohua-season-91.webp","w":720,"h":900,"plate":[360,795,0.92]}'::jsonb
where id='x-liang-shaohua';
update public.cards set art='{"src":"players/cards/wang-qi-void.webp","w":720,"h":926,"logo":[610,805,50],"plate":[344,799]}'::jsonb
where id='p-16' and name='汪奇';

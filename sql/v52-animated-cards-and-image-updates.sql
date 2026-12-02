alter table public.cards drop constraint if exists cards_rarity_check;
alter table public.cards add constraint cards_rarity_check check(rarity in ('animated','legend','epic','rare','common'));

create or replace function public._pick_rarity(p_slot int,p_force_legend boolean) returns text
language plpgsql volatile as $$
declare x float := random();
begin
  if p_force_legend then return 'legend'; end if;
  if x >= 0.9995 then return 'animated'; end if;
  if p_slot < 3 then
    return case when x < 0.02 then 'legend' when x < 0.10 then 'epic' when x < 0.18 then 'common' else 'rare' end;
  end if;
  return case when x < 0.04 then 'legend' when x < 0.20 then 'epic' when x < 0.36 then 'common' else 'rare' end;
end $$;

create or replace function public._draw_card(p_rarity text) returns text
language plpgsql volatile security definer set search_path = public as $$
declare selected text; tiers text[] := array['legend','epic','rare','common']; tier_index int;
begin
  if p_rarity = 'animated' then
    select id into selected from cards where active and rarity='animated' and art is not null order by random() limit 1;
    if selected is not null then return selected; end if;
    tier_index := array_position(tiers,'rare');
  else
    tier_index := array_position(tiers,p_rarity);
  end if;
  while tier_index <= 4 loop
    if tier_index = 1 then
      selected := _draw_legend_card();
    else
      select id into selected from cards where active and rarity=tiers[tier_index] order by random() limit 1;
    end if;
    if selected is not null then return selected; end if;
    tier_index := tier_index + 1;
  end loop;
  raise exception 'empty pool';
end $$;

create or replace function public._dust_for(r text,maxed boolean) returns int
language sql immutable as $$
  select (case r when 'animated' then 150 when 'legend' then 100 when 'epic' then 40 when 'rare' then 15 else 5 end)
    * (case when maxed then 2 else 1 end)
$$;
create or replace function public._craft_cost(r text) returns int
language sql immutable as $$
  select case r when 'animated' then 1600 when 'legend' then 800 when 'epic' then 320 when 'rare' then 120 else 40 end
$$;
create or replace function public._rarity_bonus(r text) returns int
language sql immutable as $$
  select case r when 'animated' then 6 when 'legend' then 6 when 'epic' then 4 when 'rare' then 2 else 0 end
$$;

insert into public.star_players(id,name) values ('tian-weiqi','田伟棋')
on conflict (id) do update set name=excluded.name;

insert into public.cards(id,kind,name,team,number,ovr,rarity,art,nominee_id,manual,active)
values
  ('p-15','player','田伟棋','g2-6',null,98,'legend','{"src":"players/cards/tian-weiqi-flash-solo.webp","w":720,"h":955,"plate":[360,836,0.88]}',15,true,true),
  ('x-zhao-shihan','player','赵世涵','g2-9',30,97,'animated','{"src":"players/cards/zhao-shihan.webp","w":720,"h":1008}',null,true,true),
  ('x-xing-yifei-seated','player','邢逸飞','g2-3',null,83,'rare','{"src":"players/cards/xing-yifei-seated.webp","w":720,"h":1008}',null,true,true)
on conflict (id) do update set name=excluded.name,team=excluded.team,number=excluded.number,ovr=excluded.ovr,
  rarity=excluded.rarity,art=excluded.art,manual=true,active=true;

-- Retain the existing card ID and ownership while correcting the person shown.
update public.cards set name='王锦森',art='{"src":"players/cards/wang-jinsen-corrected.webp","w":720,"h":1008}',manual=true where id='x-xing-yifei';
update public.cards set name='张洺郡',art='{"src":"players/cards/zhang-mingjun-corrected.webp","w":720,"h":1008}',manual=true where id='x-zhang-mingjun';
update public.cards set art='{"src":"players/cards/li-junxi-glow.webp","w":720,"h":1006,"plate":[364,878,0.9]}',manual=true where id='x-li-junxi';

update public.cards set art=jsonb_set(art,'{src}','"players/cards/yan-yuchen-jumpshot.webp"') where id='x-yan-yuchen';

update public.cards set name='蓝泽天',team='g2-8',number=31,ovr=96,rarity='legend',art='{"src":"players/cards/lan-zetian-prime.webp","w":720,"h":960}',active=true,manual=true where id='p-33';

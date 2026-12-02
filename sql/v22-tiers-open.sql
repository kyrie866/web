-- v22：用户分档 + 闫予辰 + 卡牌重新开放（11-24 深夜，用户：「整完之后就把抽奖系统打开」）
--   史诗：谢峻箫 89、曹凌岳 88、闫予辰 87（新卡，用户补好的照片）
--   稀有（同档总评拉开）：吴润洲 84、王潇 83、申瀚宇 82、高靖淋 81、王俊涵 80、姚书源 79
insert into public.cards(id, kind, name, team, number, ovr, rarity, art, nominee_id, manual) values
  ('x-yan-yuchen', 'player', '闫予辰', 'g2-11', null, 87, 'epic', '{"src":"players/cards/yan-yuchen.webp","w":720,"h":1008}', null, true)
on conflict (id) do update set kind = excluded.kind, name = excluded.name, team = excluded.team, number = excluded.number, ovr = excluded.ovr,
  rarity = excluded.rarity, art = excluded.art, nominee_id = excluded.nominee_id, manual = true, active = true;

update public.cards c set rarity = v.r, ovr = v.o, manual = true
from (values ('p-21', 'epic', 89), ('p-18', 'epic', 88),
             ('p-19', 'rare', 84), ('p-25', 'rare', 83), ('x-shen-hanyu', 'rare', 82),
             ('x-gao-jinglin', 'rare', 81), ('x-wang-junhan', 'rare', 80), ('x-yao-shuyuan', 'rare', 79)) as v(id, r, o)
where c.id = v.id;

select public._cards_sync();

-- 重新开放开包 / 合成 / 阵容
grant execute on function public.open_pack(text), public.craft_card(text, text), public.set_lineup(text, text, text, text[]) to anon, authenticated;

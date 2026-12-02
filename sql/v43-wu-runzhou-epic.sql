-- 吴润洲改为史诗卡，沿用 87 分和原卡牌 ID。
update public.cards
set rarity = 'epic', art = art || '{"src":"players/cards/wu-runzhou-87-epic.webp"}'::jsonb
where id = 'p-19' and name = '吴润洲' and ovr = 87 and active;

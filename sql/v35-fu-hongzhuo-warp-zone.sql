-- 更新付鸿茁的卡面，沿用已发放的 p-24 卡牌。
update public.cards
set art = '{"src":"players/cards/fu-hongzhuo-warp-zone.webp","w":720,"h":960,"logo":[593,682,49],"plate":[374,744,0.85],"plateCover":[260,710,235,86]}'::jsonb
where id = 'p-24';

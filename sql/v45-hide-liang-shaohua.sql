-- 暂停梁绍华的卡包抽取和合成，保留历史持有记录。
update public.cards set active = false where id = 'x-liang-shaohua' and name = '梁绍华';

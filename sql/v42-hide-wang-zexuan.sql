-- 暂停王泽暄的卡包抽取和合成，保留历史持有记录。
update public.cards set active = false where id = 'x-wang-zexuan';

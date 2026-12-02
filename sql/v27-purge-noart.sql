-- v27：把没有卡面图的卡从大家手里清掉（11-25 深夜，用户：「有人说有只有名字、没图片的卡，没图片的先删掉」）
-- 这些是 11-24 晚第一次上线时抽到的自动生成卡（名字大字 / 班级卡），v19 起已经不在卡池里，但 17 台设备手里还有 78 张，9 张放在阵容里。
-- 处理：阵容里的先把已经拿到的积分存进 banked（不让人白丢分），再从阵容和收藏里删掉。卡池表里的卡保持下架，不删（开包记录还引用它们）。
with s as (
  select s.device, s.slot, s.card_id, s.since, least(coalesce(o.cnt, 1), 4) - 1 as stars
  from lineup_slots s join cards c on c.id = s.card_id
  left join card_owned o on o.device = s.device and o.card_id = s.card_id
  where c.art is null
), pts as (
  select device, sum(_slot_points(card_id, since, stars))::int as earned from s group by device
)
update card_wallet w set banked = banked + pts.earned, updated_at = now() from pts where w.device = pts.device;

delete from lineup_slots s using cards c where c.id = s.card_id and c.art is null;
delete from card_owned o using cards c where c.id = o.card_id and c.art is null;

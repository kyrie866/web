-- 更新这批球星卡的合照取景，沿用原卡牌 ID。
update public.cards as card
set art = card.art || jsonb_build_object('src', artwork.src)
from (values
  ('x-wang-zexuan', 'players/cards/wang-zexuan-scene.webp'),
  ('x-zhang-mingjun', 'players/cards/zhang-mingjun-scene.webp'),
  ('x-zhang-junwei', 'players/cards/zhang-junwei-scene.webp'),
  ('x-liang-shaohua', 'players/cards/liang-shaohua-scene.webp'),
  ('x-huang-chengrui', 'players/cards/huang-chengrui-scene.webp'),
  ('x-guo-wuxuan', 'players/cards/guo-wuxuan-scene.webp'),
  ('x-xu-ruiling', 'players/cards/xu-ruiling-scene.webp'),
  ('x-li-shijia', 'players/cards/li-shijia-scene.webp'),
  ('x-fan-yichen', 'players/cards/fan-yichen-scene.webp'),
  ('x-lu-xinyan', 'players/cards/lu-xinyan-scene.webp'),
  ('x-guo-fengyuan', 'players/cards/guo-fengyuan-scene.webp'),
  ('x-chen-yue', 'players/cards/chen-yue-scene.webp'),
  ('x-tian-yayun', 'players/cards/tian-yayun-scene.webp'),
  ('x-hao-chenshuo', 'players/cards/hao-chenshuo-scene.webp'),
  ('x-lai-yuming', 'players/cards/lai-yuming-scene.webp'),
  ('x-shao-yibo', 'players/cards/shao-yibo-scene.webp'),
  ('x-yin-zhaorui', 'players/cards/yin-zhaorui-scene.webp'),
  ('x-zhao-jiaye', 'players/cards/zhao-jiaye-scene.webp'),
  ('x-guo-hongyou', 'players/cards/guo-hongyou-scene.webp')
) as artwork(id, src)
where card.id = artwork.id and card.active;

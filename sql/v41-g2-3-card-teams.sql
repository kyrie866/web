-- 于子涵、邢逸飞的班级更正为高二3班。
update public.cards as card
set team = 'g2-3', art = card.art || jsonb_build_object('src', correction.src)
from (values
  ('x-yu-zihan', 'players/cards/yu-zihan-scene-g2-3.webp'),
  ('x-xing-yifei', 'players/cards/xing-yifei-scene-g2-3.webp')
) as correction(id, src)
where card.id = correction.id;

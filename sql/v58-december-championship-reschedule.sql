-- 两场冠亚军决赛分别使用全馆，三四名赛保留原场次。
do $finals$
declare
  updated_count int;
begin
  if exists (
    select 1 from public.pick_games
    where (start_at at time zone 'Asia/Shanghai')::date in (date '2026-12-08', date '2026-12-09')
      and no not in (26, 28)
  ) then
    raise exception 'Another game is already scheduled on a championship day';
  end if;

  update public.pick_games as g
    set start_at = finals.new_start, updated_at = now()
    from (values
      (26, 'g1', timestamptz '2026-12-03 12:35:00+08', timestamptz '2026-12-08 12:35:00+08'),
      (28, 'g2', timestamptz '2026-12-04 12:35:00+08', timestamptz '2026-12-09 12:35:00+08')
    ) as finals(no, grade, old_start, new_start)
    where g.no = finals.no and g.grade = finals.grade and g.stage = 3
      and g.start_at in (finals.old_start, finals.new_start)
      and g.a_score is null and g.b_score is null and not g.live;
  get diagnostics updated_count = row_count;
  if updated_count <> 2 then
    raise exception 'Championship schedule no longer matches the expected unplayed games';
  end if;
end $finals$;

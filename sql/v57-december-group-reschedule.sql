-- 周二未开赛的高二 B 组第 20 场顺延；保留场次、对阵和原有竞猜。
do $schedule$
begin
  update public.pick_games
    set start_at = timestamptz '2026-12-03 12:35:00+08', updated_at = now()
    where no = 20 and grade = 'g2' and stage = 2
      and a = 'g2-1' and b = 'g2-2' and a_score is null and b_score is null and not live
      and start_at in (timestamptz '2026-12-01 10:15:00+08', timestamptz '2026-12-03 12:35:00+08');
  if not found then raise exception 'Game 20 no longer matches the expected unplayed matchup'; end if;
end $schedule$;

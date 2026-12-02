-- 周四、周五赛果延迟更新补偿。发放时已在后台留有记录的用户每人 200 虎币。
do $compensation$
begin
  lock table public.coin_grants in share row exclusive mode;
  if exists (select 1 from public.coin_grants where reason = 'score_delay_2026_11_27') then
    return;
  end if;

  insert into public.coin_grants (device, amount, reason)
  select device, 200, 'score_delay_2026_11_27'
  from (
    select device from public.accounts
    union select device from public.devices
    union select device from public._wallets
    union select device from public.card_wallet
    union select device from public.card_owned
    union select device from public.card_packs
    union select device from public.lineup_slots
    union select device from public.champ_picks
    union select device from public.allstar_nominees
    union select device from public.allstar_votes
    union select device from public.comments
    union select device from public.comment_likes
    union select device from public.player_comments
    union select device from public.player_comment_likes
    union select device from public.player_ratings
    union select device from public.reports
  ) as recipients
  where public._valid_device(device);
end
$compensation$;

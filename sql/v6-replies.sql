-- =====================================================================
--  五虎杯 · v6 追评：看台留言、球员短评都可以「回复」
--  两层结构：主评论 + 回复（回复里可以 @ 某条回复，但不再往下嵌套）
--  防护：与发帖同样的内容检查 / 黑名单 / 去重；回复单独限速
--    设备 10 秒 1 条、每天 60 条；同一设备在同一楼每天 15 条；
--    同一 IP 每分钟 20 条；全站每 10 秒 30 条；每楼最多 300 条回复
-- =====================================================================

alter table public.comments        add column if not exists parent_id bigint references public.comments(id) on delete cascade;
alter table public.comments        add column if not exists reply_to  text;
alter table public.comments        add column if not exists replies   int not null default 0;
alter table public.player_comments add column if not exists parent_id bigint references public.player_comments(id) on delete cascade;
alter table public.player_comments add column if not exists reply_to  text;
alter table public.player_comments add column if not exists replies   int not null default 0;

create index if not exists comments_parent_idx        on public.comments (parent_id, id) where parent_id is not null;
create index if not exists player_comments_parent_idx on public.player_comments (parent_id, id) where parent_id is not null;

grant select (parent_id, reply_to, replies) on public.comments        to anon, authenticated;
grant select (parent_id, reply_to, replies) on public.player_comments to anon, authenticated;

-- 回复的通用限速（两个区共用一套额度）
create or replace function public._reply_limits(p_device text, p_ip text, p_thread text) returns void
language plpgsql as $$
begin
  if _take('cr:s:' || p_device, interval '10 seconds', 1, 1) = 0 then raise exception 'reply too fast'; end if;
  if _take('cr:d:' || p_device, interval '1 day', 60, 1) = 0 then raise exception 'daily limit'; end if;
  if _take('cr:t:' || p_thread || ':' || p_device, interval '1 day', 15, 1) = 0 then raise exception 'daily limit'; end if;
  if p_ip <> 'unknown' and _take('cri:m:' || p_ip, interval '1 minute', 20, 1) = 0 then raise exception 'reply too fast'; end if;
  if _take('pg:r', interval '10 seconds', 30, 1) = 0 then raise exception 'too busy'; end if;
end $$;
revoke all on function public._reply_limits(text, text, text) from public, anon, authenticated;

-- ---------------- 看台留言的回复 ----------------
-- p_parent：主评论 id；p_target：被回复的那条（主评论本身或楼里的某条回复）
create or replace function public.reply_comment(p_parent bigint, p_target bigint, p_nick text, p_team text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint; nick text := _clean(p_nick, 16); body text := _clean(p_content, 140);
        par record; tgt record; who text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if char_length(nick) = 0 or char_length(body) = 0 then raise exception 'empty'; end if;
  if p_team <> '' and p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  select id, parent_id, hidden, replies into par from comments where id = p_parent;
  if not found or par.hidden or par.parent_id is not null then raise exception 'gone'; end if;
  if par.replies >= 300 then raise exception 'thread full'; end if;
  if p_target is not null and p_target <> p_parent then
    select nickname, parent_id, hidden into tgt from comments where id = p_target;
    if not found or tgt.hidden or tgt.parent_id is distinct from p_parent then raise exception 'gone'; end if;
    who := tgt.nickname;
  end if;
  perform _check_text(nick, body);
  perform _reply_limits(p_device, v_ip, 'c' || p_parent);
  perform _check_dup(p_device, body);
  insert into comments(nickname, team_id, content, device, ip, parent_id, reply_to)
  values (nick, nullif(p_team, ''), body, p_device, v_ip, p_parent, who)
  returning id into v;
  update comments set replies = replies + 1 where id = p_parent;
  return v;
end $$;

-- ---------------- 球员短评的回复 ----------------
create or replace function public.reply_player_comment(p_parent bigint, p_target bigint, p_nick text, p_content text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); v bigint; nick text := _clean(p_nick, 16); body text := _clean(p_content, 80);
        par record; tgt record; who text;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if char_length(nick) = 0 or char_length(body) = 0 then raise exception 'empty'; end if;
  select id, player_id, parent_id, hidden, replies into par from player_comments where id = p_parent;
  if not found or par.hidden or par.parent_id is not null then raise exception 'gone'; end if;
  if par.replies >= 300 then raise exception 'thread full'; end if;
  if p_target is not null and p_target <> p_parent then
    select nickname, parent_id, hidden into tgt from player_comments where id = p_target;
    if not found or tgt.hidden or tgt.parent_id is distinct from p_parent then raise exception 'gone'; end if;
    who := tgt.nickname;
  end if;
  perform _check_text(nick, body);
  perform _reply_limits(p_device, v_ip, 'p' || p_parent);
  perform _check_dup(p_device, body);
  insert into player_comments(player_id, nickname, content, score, device, ip, parent_id, reply_to)
  values (par.player_id, nick, body, null, p_device, v_ip, p_parent, who)
  returning id into v;
  update player_comments set replies = replies + 1 where id = p_parent;
  return v;
end $$;

revoke all on function public.reply_comment(bigint, bigint, text, text, text, text) from public, anon, authenticated;
revoke all on function public.reply_player_comment(bigint, bigint, text, text, text) from public, anon, authenticated;
grant execute on function public.reply_comment(bigint, bigint, text, text, text, text) to anon, authenticated;
grant execute on function public.reply_player_comment(bigint, bigint, text, text, text) to anon, authenticated;

-- ---------------- 举报（覆盖 v5）：回复被隐藏时，主评论的回复数减 1 ----------------
create or replace function public.report_item(p_kind text, p_id bigint, p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); n int; par bigint;
begin
  if p_kind not in ('c', 'p') then raise exception 'bad kind'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('rpd:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('rpi:h:' || v_ip, interval '1 hour', 60, 1) = 0 then raise exception 'too fast'; end if;
  insert into reports(kind, target_id, device, ip) values (p_kind, p_id, p_device, v_ip) on conflict do nothing;
  select count(*) into n from reports where kind = p_kind and target_id = p_id;
  if n >= 5 then
    if p_kind = 'c' then
      update comments set hidden = true where id = p_id and not hidden returning parent_id into par;
      if par is not null then update comments set replies = greatest(replies - 1, 0) where id = par; end if;
    else
      update player_comments set hidden = true where id = p_id and not hidden returning parent_id into par;
      if par is not null then update player_comments set replies = greatest(replies - 1, 0) where id = par; end if;
    end if;
    return true;
  end if;
  return false;
end $$;
revoke all on function public.report_item(text, bigint, text) from public, anon, authenticated;
grant execute on function public.report_item(text, bigint, text) to anon, authenticated;

-- 11-22：「XX 是我儿子」类点名羞辱
insert into public.banned_words(word) values ('我儿子'),('是我儿'),('我孙子'),('我大儿'),('乖儿子') on conflict do nothing;

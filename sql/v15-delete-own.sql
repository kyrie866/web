-- v15 删除自己的评论（看台留言 / 回复、球员短评 / 回复）
-- 没有登录，用「发评论的那台设备」认人：设备号对得上才能删。
-- 删除 = 隐藏（hidden = true）并标记 self_deleted，后台仍可查；删主楼时楼里的回复一起不再显示。

alter table public.comments add column if not exists self_deleted boolean not null default false;
alter table public.player_comments add column if not exists self_deleted boolean not null default false;

-- 本机发过、还在显示的评论 id（前端据此在自己的评论上显示「删除」）
create or replace function public.my_comment_ids(p_device text) returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not _valid_device(p_device) then return json_build_object('c', '[]'::json, 'p', '[]'::json); end if;
  return json_build_object(
    'c', coalesce((select json_agg(id) from comments where device = p_device and not hidden), '[]'::json),
    'p', coalesce((select json_agg(id) from player_comments where device = p_device and not hidden), '[]'::json)
  );
end $$;

create or replace function public.delete_my_comment(p_kind text, p_id bigint, p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
declare par bigint;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  if _take('del:m:' || p_device, interval '1 minute', 20, 1) = 0 then raise exception 'too fast'; end if;
  if p_kind = 'c' then
    update comments set hidden = true, self_deleted = true where id = p_id and device = p_device and not hidden returning parent_id into par;
    if not found then return false; end if;
    if par is not null then
      update comments set replies = (select count(*) from comments r where r.parent_id = par and not r.hidden) where id = par;
    end if;
  elsif p_kind = 'p' then
    update player_comments set hidden = true, self_deleted = true where id = p_id and device = p_device and not hidden returning parent_id into par;
    if not found then return false; end if;
    if par is not null then
      update player_comments set replies = (select count(*) from player_comments r where r.parent_id = par and not r.hidden) where id = par;
    end if;
  else
    raise exception 'bad kind';
  end if;
  return true;
end $$;

revoke all on function public.my_comment_ids(text) from public;
revoke all on function public.delete_my_comment(text, bigint, text) from public;
grant execute on function public.my_comment_ids(text) to anon, authenticated;
grant execute on function public.delete_my_comment(text, bigint, text) to anon, authenticated;

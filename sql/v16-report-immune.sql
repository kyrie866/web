-- v16 管理员确认过的内容不再被举报自动隐藏
-- 起因：11-24 全明星「刘印一」（68 票）被 5 台设备举报后自动隐藏，用户要求恢复
alter table public.allstar_nominees add column if not exists report_immune boolean not null default false;
alter table public.comments add column if not exists report_immune boolean not null default false;
alter table public.player_comments add column if not exists report_immune boolean not null default false;

create or replace function public.report_item(p_kind text, p_id bigint, p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); n int; par bigint;
begin
  if p_kind not in ('c', 'p', 'a') then raise exception 'bad kind'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('rpd:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('rpi:h:' || v_ip, interval '1 hour', 60, 1) = 0 then raise exception 'too fast'; end if;
  insert into reports(kind, target_id, device, ip) values (p_kind, p_id, p_device, v_ip) on conflict do nothing;
  select count(*) into n from reports where kind = p_kind and target_id = p_id;
  if n >= 5 then
    if p_kind = 'c' then
      update comments set hidden = true where id = p_id and not hidden and not report_immune returning parent_id into par;
      if not found then return false; end if;
      if par is not null then update comments set replies = greatest(replies - 1, 0) where id = par; end if;
    elsif p_kind = 'p' then
      update player_comments set hidden = true where id = p_id and not hidden and not report_immune returning parent_id into par;
      if not found then return false; end if;
      if par is not null then update player_comments set replies = greatest(replies - 1, 0) where id = par; end if;
    else
      update allstar_nominees set hidden = true where id = p_id and not hidden and not report_immune;
      if not found then return false; end if;
    end if;
    return true;
  end if;
  return false;
end $$;

-- 恢复刘印一
update public.allstar_nominees set hidden = false, report_immune = true where id = 42;
insert into public.admin_log(ip, action, detail) values ('ops', 'allstar-restore', json_build_object('id', 42, 'name', '刘印一', 'why', 'hidden by 5 reports, owner asked to restore'));

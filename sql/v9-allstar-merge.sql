-- =====================================================================
--  五虎杯 · v9 全明星：同名合并、不许重名、常见错字自动纠正（11-22 用户要求）
-- =====================================================================
-- 错字 → 正确名字（提名时自动换成正确名字）
create table if not exists public.allstar_alias (alias text primary key, name text not null);
alter table public.allstar_alias enable row level security;
revoke all on public.allstar_alias from anon, authenticated;
insert into public.allstar_alias(alias, name) values ('康瑞', '康睿'), ('娄嘉皓', '娄家皓') on conflict (alias) do update set name = excluded.name;

-- 把 p_from 的票并到 p_to（同一台设备两边都投过只算 1 票），然后删掉 p_from
create or replace function public._allstar_merge(p_from bigint, p_to bigint) returns void
language plpgsql as $$
begin
  if p_from = p_to then return; end if;
  insert into allstar_votes(device, nominee_id, grade, ip, created_at)
  select v.device, p_to, (select left(team, 2) from allstar_nominees where id = p_to), v.ip, v.created_at
  from allstar_votes v where v.nominee_id = p_from
  on conflict (device, nominee_id) do nothing;
  delete from allstar_nominees where id = p_from;
end $$;
revoke all on function public._allstar_merge(bigint, bigint) from public, anon, authenticated;

-- 1) 康瑞 → 康睿（高二5班）
update public.allstar_nominees set name = '康睿' where id = 3;
-- 2) 娄嘉皓 / 娄家皓 合并为「娄家皓」（保留票多的 4 号）
select public._allstar_merge(20, 4);
update public.allstar_nominees set name = '娄家皓' where id = 4;
-- 3) 汤霑：高二1班那条是写错班的，并到高二6班
select public._allstar_merge(7, 6);
-- 4) 其余同名：并到票最多（同票取最早）的那条
do $$ declare r record; keep bigint; begin
  for r in select name from public.allstar_nominees group by name having count(*) > 1 loop
    select n.id into keep from public.allstar_nominees n left join public.allstar_votes v on v.nominee_id = n.id
      where n.name = r.name group by n.id order by n.hidden, count(v.*) desc, n.id limit 1;
    perform public._allstar_merge(x.id, keep) from public.allstar_nominees x where x.name = r.name and x.id <> keep;
  end loop;
end $$;

-- 以后不许重名（全站唯一，不分班）
alter table public.allstar_nominees drop constraint if exists allstar_nominees_name_team_key;
create unique index if not exists allstar_nominees_name_uniq on public.allstar_nominees (name);

-- 提名（覆盖 v7）：先纠错字；同名已存在就直接返回那个人（前端会自动投给他）
create or replace function public.allstar_nominate(p_name text, p_team text, p_device text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); nm text := regexp_replace(coalesce(p_name, ''), '\s', '', 'g'); v bigint; h boolean;
begin
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  nm := coalesce((select name from allstar_alias where alias = nm), nm);
  if nm !~ '^[一-龥·]{2,5}$' then raise exception 'bad name'; end if;
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  if exists (select 1 from allstar_blocked_names where name = nm) then raise exception 'bad name'; end if;
  perform _check_text(nm, nm);
  select id, hidden into v, h from allstar_nominees where name = nm;
  if found then
    if h then raise exception 'bad name'; end if;
    return v;
  end if;
  if _take('an:d:' || p_device, interval '1 day', 5, 1) = 0 then raise exception 'daily limit'; end if;
  if v_ip <> 'unknown' and _take('ani:h:' || v_ip, interval '1 hour', 40, 1) = 0 then raise exception 'too busy'; end if;
  if _take('an:g', interval '1 minute', 30, 1) = 0 then raise exception 'too busy'; end if;
  if (select count(*) from allstar_nominees) >= 400 then raise exception 'full'; end if;
  insert into allstar_nominees(name, team, device, ip) values (nm, p_team, p_device, v_ip) returning id into v;
  return v;
end $$;
revoke all on function public.allstar_nominate(text, text, text) from public, anon, authenticated;
grant execute on function public.allstar_nominate(text, text, text) to anon, authenticated;

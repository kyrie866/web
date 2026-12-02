-- =====================================================================
--  五虎杯 · v5 举报：同一条留言 / 短评被 5 台不同设备举报后自动隐藏
--  设备每分钟最多举报 10 次；同一 IP 每小时最多 60 次（防止恶意批量举报）
-- =====================================================================
create table if not exists public.reports (
  kind text not null check (kind in ('c', 'p')),
  target_id bigint not null,
  device text not null,
  ip text,
  created_at timestamptz not null default now(),
  primary key (kind, target_id, device)
);
alter table public.reports enable row level security;
revoke all on public.reports from anon, authenticated;

create or replace function public.report_item(p_kind text, p_id bigint, p_device text) returns boolean
language plpgsql security definer set search_path = public as $$
declare v_ip text := _client_ip(); n int;
begin
  if p_kind not in ('c', 'p') then raise exception 'bad kind'; end if;
  if not _valid_device(p_device) then raise exception 'bad device'; end if;
  perform _guard(p_device, v_ip);
  if _take('rpd:m:' || p_device, interval '1 minute', 10, 1) = 0 then raise exception 'too fast'; end if;
  if v_ip <> 'unknown' and _take('rpi:h:' || v_ip, interval '1 hour', 60, 1) = 0 then raise exception 'too fast'; end if;
  insert into reports(kind, target_id, device, ip) values (p_kind, p_id, p_device, v_ip) on conflict do nothing;
  select count(*) into n from reports where kind = p_kind and target_id = p_id;
  if n >= 5 then
    if p_kind = 'c' then update comments set hidden = true where id = p_id;
    else update player_comments set hidden = true where id = p_id; end if;
    return true;
  end if;
  return false;
end $$;
revoke all on function public.report_item(text, bigint, text) from public, anon, authenticated;
grant execute on function public.report_item(text, bigint, text) to anon, authenticated;

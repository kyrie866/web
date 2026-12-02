begin;
create table if not exists public.cheer_audit_removed (like public.cheer_audit, removed_at timestamptz not null default now(), why text);
alter table public.cheer_audit_removed enable row level security;
revoke all on public.cheer_audit_removed from anon, authenticated;
with moved as (
  delete from public.cheer_audit where team_id = 'g1-1' and length(device) <> 24 returning *
), ins as (
  insert into public.cheer_audit_removed(win, team_id, ip, device, n, why)
  select win, team_id, ip, device, n, 'bot 16-char device, datacenter IPs (11-22~11-23)' from moved returning n
), s as (select coalesce(sum(n), 0) total, count(*) rows from ins)
update public.cheers set count = greatest(0, count - (select total from s)) where team_id = 'g1-1'
returning count, (select total from s) as removed, (select rows from s) as rows;
commit;

create table if not exists public.cheers (
  team_id text primary key check (team_id ~ '^g[12]-([1-9]|1[0-2])$'),
  count bigint not null default 0
);
create table if not exists public.comments (
  id bigserial primary key,
  created_at timestamptz not null default now(),
  nickname text not null check (char_length(nickname) between 1 and 16),
  team_id text check (team_id is null or team_id ~ '^g[12]-([1-9]|1[0-2])$'),
  content text not null check (char_length(content) between 1 and 140),
  likes int not null default 0,
  hidden boolean not null default false
);
create index if not exists comments_created_idx on public.comments (created_at desc);
alter table public.cheers enable row level security;
alter table public.comments enable row level security;
drop policy if exists cheers_read on public.cheers;
create policy cheers_read on public.cheers for select to anon, authenticated using (true);
drop policy if exists comments_read on public.comments;
create policy comments_read on public.comments for select to anon, authenticated using (not hidden);
grant usage on schema public to anon, authenticated;
grant select on public.cheers to anon, authenticated;
grant select on public.comments to anon, authenticated;

create or replace function public.cheer(p_team text, p_n int) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint;
begin
  if p_team !~ '^g[12]-([1-9]|1[0-2])$' then raise exception 'bad team'; end if;
  insert into cheers(team_id, count) values (p_team, least(greatest(coalesce(p_n,1),1),30))
  on conflict (team_id) do update set count = cheers.count + excluded.count
  returning count into v;
  return v;
end $$;

create or replace function public.post_comment(p_nick text, p_team text, p_content text) returns bigint
language plpgsql security definer set search_path = public as $$
declare v bigint; recent int;
begin
  select count(*) into recent from comments where created_at > now() - interval '10 seconds';
  if recent > 20 then raise exception 'too busy'; end if;
  insert into comments(nickname, team_id, content)
  values (left(btrim(p_nick),16), nullif(p_team,''), left(btrim(p_content),140))
  returning id into v;
  return v;
end $$;

create or replace function public.like_comment(p_id bigint) returns int
language plpgsql security definer set search_path = public as $$
declare v int;
begin
  update comments set likes = likes + 1 where id = p_id and not hidden returning likes into v;
  return v;
end $$;

revoke all on function public.cheer(text,int) from public;
revoke all on function public.post_comment(text,text,text) from public;
revoke all on function public.like_comment(bigint) from public;
grant execute on function public.cheer(text,int) to anon, authenticated;
grant execute on function public.post_comment(text,text,text) to anon, authenticated;
grant execute on function public.like_comment(bigint) to anon, authenticated;

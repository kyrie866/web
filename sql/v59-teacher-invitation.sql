create table if not exists public.teacher_entries (
  receipt uuid primary key default gen_random_uuid(),
  request_id uuid not null unique,
  teacher_name text not null,
  department text not null,
  submitted_at timestamptz not null default now()
);
alter table public.teacher_entries enable row level security;
revoke all on public.teacher_entries from public, anon, authenticated;
insert into public.settings(key,value)
values ('teacher_invite_2026',upper(substr(replace(gen_random_uuid()::text,'-',''),1,10)))
on conflict do nothing;

create or replace function public.teacher_signup(p_code text,p_name text,p_department text,p_request uuid)
returns json language plpgsql security definer set search_path=public as $$
declare ticket uuid;
begin
  if _take('teacher:' || _client_ip(),interval '1 minute',40,1)=0 then
    return json_build_object('error','操作频繁，请稍后再试');
  end if;
  if not exists(select 1 from settings where key='teacher_invite_2026' and value=upper(trim(p_code))) then
    return json_build_object('error','邀请码有误，请核对后再试');
  end if;
  if coalesce(length(trim(p_name)),0) not between 2 and 30 or coalesce(length(trim(p_department)),0) not between 1 and 50 or p_request is null then
    return json_build_object('error','请填写姓名和教研组或部门');
  end if;
  select receipt into ticket from teacher_entries where request_id=p_request;
  if ticket is null then
    if now() >= timestamptz '2026-12-11 12:15:00+08' then return json_build_object('error','本场报名已结束'); end if;
    insert into teacher_entries(request_id,teacher_name,department) values(p_request,trim(p_name),trim(p_department))
    on conflict(request_id) do update set request_id=excluded.request_id returning receipt into ticket;
  end if;
  return json_build_object('receipt',ticket);
end $$;
revoke all on function public.teacher_signup(text,text,text,uuid) from public;
grant execute on function public.teacher_signup(text,text,text,uuid) to anon,authenticated;

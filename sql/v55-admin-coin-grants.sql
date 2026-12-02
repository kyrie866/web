create table if not exists public.admin_coin_keys (hash text primary key);
alter table public.admin_coin_keys enable row level security;
revoke all on public.admin_coin_keys from public, anon, authenticated;

create table if not exists public.admin_coin_receipts (
  request_id text primary key,
  name_key text not null,
  amount int not null check (amount > 0),
  at timestamptz not null default now()
);
alter table public.admin_coin_receipts enable row level security;
revoke all on public.admin_coin_receipts from public, anon, authenticated;

create or replace function public.admin_grant_coins(p_token text, p_name text, p_amount int, p_request text)
returns json language plpgsql security definer set search_path = public as $$
declare
  v_ip text := _client_ip();
  v_key text := lower(_clean(coalesce(p_name, ''), 16));
  target accounts%rowtype;
  receipt admin_coin_receipts%rowtype;
begin
  if _take('admin-coin:req:' || v_ip, interval '1 minute', 6, 1) = 0 then
    return json_build_object('error', 'too fast');
  end if;
  if not exists (select 1 from admin_coin_keys where hash=encode(sha256(convert_to(coalesce(p_token,''),'UTF8')),'hex')) then
    return json_build_object('error', 'bad token');
  end if;
  if v_key = '' or char_length(btrim(coalesce(p_name, ''))) > 16 or p_amount is null or p_amount <= 0 or p_request is null or p_request !~ '^[a-f0-9]{32}$' then
    return json_build_object('error', 'bad input');
  end if;

  perform pg_advisory_xact_lock(hashtextextended('admin-coin-grant:' || p_request, 0));
  select * into receipt from admin_coin_receipts where request_id=p_request;
  if found then
    if (receipt.name_key, receipt.amount) is distinct from (v_key, p_amount) then
      return json_build_object('error', 'request mismatch');
    end if;
    return json_build_object('ok',true,'name',v_key,'amount',p_amount);
  end if;

  select * into target from accounts where name_key=v_key for update;
  if not found then return json_build_object('error', 'account not found'); end if;
  if _balance(target.device)::bigint + p_amount > 2147483647
    or (select coalesce(sum(amount),0) from coin_grants where device=target.device) + p_amount > 2147483647 then
    return json_build_object('error', 'amount too high');
  end if;

  insert into coin_grants(device,amount,reason) values(target.device,p_amount,'管理员发放');
  insert into admin_coin_receipts(request_id,name_key,amount) values(p_request,v_key,p_amount);
  insert into admin_log(ip,action,detail) values(v_ip,'grant-coins',
    jsonb_build_object('account',target.name,'amount',p_amount,'request_id',p_request));
  return json_build_object('ok',true,'name',target.name,'amount',p_amount);
end $$;
revoke all on function public.admin_grant_coins(text,text,int,text) from public;
grant execute on function public.admin_grant_coins(text,text,int,text) to anon, authenticated;

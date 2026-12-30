-- جولة ٣٠٧: طلب حذف الحساب من داخل التطبيق (سياسة الخصوصية كانت بتوعد بيه ومكانش موجود)
create table if not exists public.bd_deletion_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.bd_users(id) on delete cascade,
  phone text not null,
  name text,
  role text,
  reason text,
  requested_at timestamptz not null default now(),
  resolved_at timestamptz,
  resolved_by text
);
create unique index if not exists bd_deletion_requests_pending_key
  on public.bd_deletion_requests(user_id) where resolved_at is null;
create index if not exists bd_deletion_requests_pending_idx
  on public.bd_deletion_requests(requested_at desc) where resolved_at is null;
alter table public.bd_deletion_requests enable row level security;

create or replace function public.bd_request_deletion(p_token text, p_reason text default null)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; v_id uuid;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  select id into v_id from public.bd_deletion_requests where user_id = u.id and resolved_at is null;
  if v_id is not null then
    return jsonb_build_object('ok', true, 'pending', true, 'message', 'طلبك مسجل عند الإدارة بالفعل');
  end if;
  insert into public.bd_deletion_requests(user_id, phone, name, role, reason)
  values (u.id, u.phone, u.name, u.role, nullif(btrim(coalesce(p_reason, '')), ''));
  return jsonb_build_object('ok', true, 'pending', true, 'message', 'طلبك اتسجل — الإدارة هتحذف حسابك وترد عليك');
end $function$;

create or replace function public.bd_deletion_pending(p_token text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; v_at timestamptz;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  select requested_at into v_at from public.bd_deletion_requests where user_id = u.id and resolved_at is null;
  return jsonb_build_object('ok', true, 'pending', v_at is not null, 'requested_at', v_at);
end $function$;

create or replace function public.bd_admin_deletion_requests(p_code text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare rows jsonb;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', d.id, 'user_id', d.user_id, 'phone', d.phone, 'name', d.name,
           'role', d.role, 'reason', d.reason, 'requested_at', d.requested_at,
           'is_active', u.is_active) order by d.requested_at), '[]'::jsonb)
    into rows
    from public.bd_deletion_requests d join public.bd_users u on u.id = d.user_id
   where d.resolved_at is null;
  return jsonb_build_object('ok', true, 'requests', rows, 'total', jsonb_array_length(rows));
end $function$;

revoke all on function public.bd_admin_ok(text) from public;
grant execute on function public.bd_request_deletion(text,text) to anon, authenticated;
grant execute on function public.bd_deletion_pending(text) to anon, authenticated;
grant execute on function public.bd_admin_deletion_requests(text) to anon, authenticated;

/* ٠٨٣ — bd_unpledge يرجّع عدد الاستعدادات الجديد في نفس الرد
   نفس منطق ٠٨٢: بعد ما المتبرع يلغي استعداده، التطبيق كان بيعمل نداء تاني
   (bd_public_request) لمجرد تحديث العدد والزرار — ~٣١٠ مللي زيادة كل مرة. */
begin;

create or replace function public.bd_unpledge(p_token text, p_request_id text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; r public.bd_requests; v_n int; v_name text; v_rid uuid; v_count int;
begin
  if p_request_id is null or p_request_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_rid := p_request_id::uuid;
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  if u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  select * into r from public.bd_requests where id = v_rid;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'الطلب اتقفل، مفيش إلغاء'); end if;
  /* الاسم اللي اتبعت للمستشفى وقت الاستعداد (مش الاسم الحالي لو اتغيّر) */
  select pl.donor_name into v_name
    from public.bd_pledges pl
   where pl.request_id = v_rid and pl.donor_id = u.id
   limit 1;
  delete from public.bd_pledges where request_id = v_rid and donor_id = u.id;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'error', 'انت مش مسجل في الطلب ده'); end if;
  delete from public.bd_notifications
   where request_id = v_rid and user_id = r.hospital_id and kind = 'pledge'
     and title in (coalesce(v_name, '') || ' سجل استعداد على طلبك',
                   u.name || ' سجل استعداد على طلبك');
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  values (r.hospital_id, 'unpledge',
          coalesce(nullif(v_name, ''), u.name, 'متبرع') || ' لغى استعداده',
          'طلب ' || r.blood_type || ' — ' || public.bd_units_text(r.units) ||
            coalesce(' · ' || nullif(trim(coalesce(r.area, '')), ''), ''),
          r.id);
  select count(*) into v_count from public.bd_pledges where request_id = v_rid;
  return jsonb_build_object('ok', true, 'pledges', v_count);
end $function$;

grant execute on function public.bd_unpledge(text, text) to anon, authenticated;

commit;

-- 023: «استعداداتي» عند المتبرع — سقف + إجمالي + استعلام واحد بدل استعلام لكل صف
--
-- المشكلة: bd_my_pledges كان بيرجّع كل استعدادات المتبرع من غير حد، وكان بيحسب عدد
-- استعدادات كل طلب باستعلام فرعي لكل صف (N+1). متبرع نشيط بعد سنين ممكن يوصل لمئات
-- الصفوف، وكل صف بيجرّ استعلام إضافي.
--
-- الحل: أحدث ١٠٠ استعداد (بحد أقصى ٢٠٠) مع 'total'، والعدّ بيتحسب مرة واحدة
-- بـ group by على الطلبات الظاهرة بس.

drop function if exists public.bd_my_pledges(text);

create or replace function public.bd_my_pledges(p_token text, p_limit integer default 100)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; out jsonb; v_lim int; v_total int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 100), 200));
  select count(*) into v_total from public.bd_pledges pl where pl.donor_id = u.id;
  with mine as (
    select pl.id, pl.created_at, pl.request_id
      from public.bd_pledges pl
     where pl.donor_id = u.id
     order by pl.created_at desc
     limit v_lim
  ), cnt as (
    select p2.request_id, count(*) as n
      from public.bd_pledges p2
     where p2.request_id in (select request_id from mine)
     group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'created_at', m.created_at,
             'request', public.bd_request_json(r, coalesce(c.n, 0))) order by m.created_at desc), '[]'::jsonb)
    into out
    from mine m
    join public.bd_requests r on r.id = m.request_id
    left join cnt c on c.request_id = m.request_id;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $function$;

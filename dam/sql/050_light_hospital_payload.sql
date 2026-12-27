-- 050: نفس تخفيف جولة ١٤٩، بس للوحة المستشفى ولقايمة استعدادات المتبرع.
-- الاتنين بيرسموا كروت (النوع، عدد الأكياس، المكان، الوقت، الحالة) — مش محتاجين
-- العنوان ولا رقم التواصل ولا الملاحظات ولا اسم المريض، وكل دول كانوا بيتحملوا
-- مع كل فتح للوحة على الموبايل.

CREATE OR REPLACE FUNCTION public.bd_my_requests(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id
      from public.bd_requests r
     where r.hospital_id = u.id
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', (select count(*) from public.bd_requests r where r.hospital_id = u.id),
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_my_pledges(p_token text, p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
             'request', public.bd_request_json(r, coalesce(c.n, 0), false)) order by m.created_at desc), '[]'::jsonb)
    into out
    from mine m
    join public.bd_requests r on r.id = m.request_id
    left join cnt c on c.request_id = m.request_id;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $function$;

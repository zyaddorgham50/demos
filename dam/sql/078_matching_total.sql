-- 078: رقم «طلب تقدر تساعد فيه» في الرئيسية بقى الرقم الحقيقي
--
-- المشكلة: bd_matching_requests بترجّع ٦٠ طلب كحد أقصى (limit 60)، والتطبيق كان بيعرض
-- عدد الصفوف اللي رجعت. في محافظة مزدحمة أو بعد فترة، متبرع عنده ٨٠ طلب متوافق كان
-- بيشوف «٦٠ طلب تقدر تساعد فيه»، ولما يدوس يلاقي أكتر — رقم غلط على أهم سطر في الشاشة.
--
-- الحل: الدالة بترجّع كمان total (عدد الطلبات المتوافقة كلها، من غير حد)، والتطبيق
-- بيعرض الرقم ده. القايمة نفسها لسه بترجّع ٦٠ (الصفحة بتعرض الأولوية) — الرقم بقى صادق.

CREATE OR REPLACE FUNCTION public.bd_matching_requests(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; out jsonb; v_me jsonb; v_total int := 0;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب متبرع'); end if;
  select * into d from public.bd_donors where user_id = u.id;
  select coalesce(jsonb_agg(x.j order by x.same_gov desc, x.rank, x.sort_at desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.created_at
      from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by same_gov desc, rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc limit 60
  ) x;
  /* العدد الحقيقي للمتوافق (مش عدد الصفوف اللي رجعت، اللي محدود بـ٦٠) */
  select count(*) into v_total
    from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
    join public.bd_users hu on hu.id = r.hospital_id
   where r.status = 'open' and h.verified and hu.is_active
     and public.bd_can_give_to(d.blood_type, r.blood_type);
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $function$;

grant execute on function public.bd_matching_requests(text) to anon, authenticated;

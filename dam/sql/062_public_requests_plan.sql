-- 062: خطة أسرع لقايمة الطلبات العامة.
-- كانت الدالة بتعمل join مع bd_hospitals وbd_users في كل صف طلب، فالمخطط كان
-- بيعمل seq scan على الجدولين لكل طلب (٥٠٠٠ طلب = ١٠٠٠٠ مسح). الوقت كان بيكبر
-- مع عدد الطلبات بدل ما يفضل ثابت. دلوقتي قايمة المستشفيات الموثّقة والفعّالة
-- بتتحسب مرة واحدة (subquery) والطلب بيتفلتر عليها. نفس المخرجات بالظبط.
CREATE OR REPLACE FUNCTION public.bd_public_requests(p_type text DEFAULT NULL::text, p_gov text DEFAULT NULL::text, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int;
begin
  v_lim := greatest(1, least(coalesce(p_limit, 40), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select count(*) into v_total
    from public.bd_requests r
   where r.status = 'open'
     and r.hospital_id in (select h.user_id from public.bd_hospitals h
                             join public.bd_users hu on hu.id = h.user_id
                            where h.verified and hu.is_active)
     and (p_type is null or p_type = '' or r.blood_type = p_type)
     and (p_gov is null or p_gov = '' or r.governorate = p_gov);
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, r.created_at, r.id
      from public.bd_requests r
     where r.status = 'open'
       and r.hospital_id in (select h.user_id from public.bd_hospitals h
                               join public.bd_users hu on hu.id = h.user_id
                              where h.verified and hu.is_active)
       and (p_type is null or p_type = '' or r.blood_type = p_type)
       and (p_gov is null or p_gov = '' or r.governorate = p_gov)
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

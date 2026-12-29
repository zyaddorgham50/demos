/* ٠٨٧ — قوايم الطلبات: مسح واحد بدل اتنين
   كل قايمة كانت بتعمل استعلام count(*) كامل بنفس الفلتر، وبعده استعلام تاني
   بيجيب الصفحة بنفس الفلتر برضه — يعني الجدول بيتقرا مرتين والفلتر بيتحسب مرتين.
   دلوقتي العدّ الكلي بيطلع من نفس المسح بـcount(*) over () (بيتحسب قبل
   limit/offset فبيدّي نفس الرقم بالظبط)، والفلتر بيتحسب مرة واحدة.
   المخرجات زي ما هي بالحرف — اتأكدنا بمقارنة md5 لرد كل دالة قبل وبعد. */
begin;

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
  select coalesce(jsonb_agg(x.j order by x.rank, x.sort_at desc, x.id desc), '[]'::jsonb),
         coalesce(max(x.total), 0) into out, v_total
    from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.id,
           count(*) over () as total
      from public.bd_requests r
     where r.status = 'open'
       and r.hospital_id in (select h.user_id from public.bd_hospitals h
                               join public.bd_users hu on hu.id = h.user_id
                              where h.verified and hu.is_active)
       and (p_type is null or p_type = '' or r.blood_type = p_type)
       and (p_gov is null or p_gov = '' or r.governorate = p_gov)
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit v_lim offset v_off
  ) x;
  /* لو الصفحة فاضية (offset عدّى آخر صف) الـover () مش بيرجع حاجة، فبنعدّ
     بالطريقة القديمة في الحالة النادرة دي بس — الرقم لازم يفضل صح. */
  if jsonb_array_length(out) = 0 then
    select count(*) into v_total
      from public.bd_requests r
     where r.status = 'open'
       and r.hospital_id in (select h.user_id from public.bd_hospitals h
                               join public.bd_users hu on hu.id = h.user_id
                              where h.verified and hu.is_active)
       and (p_type is null or p_type = '' or r.blood_type = p_type)
       and (p_gov is null or p_gov = '' or r.governorate = p_gov);
  end if;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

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
  select coalesce(jsonb_agg(x.j order by x.same_gov desc, x.rank, x.sort_at desc), '[]'::jsonb),
         coalesce(max(x.total), 0) into out, v_total
    from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at,
           count(*) over () as total
      from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by same_gov desc, rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc limit 60
  ) x;
  /* العدد الحقيقي للمتوافق (مش عدد الصفوف اللي رجعت، اللي محدود بـ٦٠) */
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_my_requests(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0, p_status text DEFAULT 'all'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int; v_status text; v_total bigint;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  /* أي قيمة مش معروفة = كل الطلبات (مش خطأ) */
  v_status := case when p_status in ('open','fulfilled','closed') then p_status else null end;
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb),
         coalesce(max(x.total), 0) into out, v_total
    from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false)
             || jsonb_build_object('pledges_ok',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and public.bd_can_give_to(pl.blood_type, r.blood_type)),
                  'pledges_ready',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and pl.donor_id is not null
                      and public.bd_can_give_to(pl.blood_type, r.blood_type)
                      and public.bd_donor_blocked_reason(pl.donor_id) is null)) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id,
           count(*) over () as total
      from public.bd_requests r
     where r.hospital_id = u.id and (v_status is null or r.status = v_status)
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  if jsonb_array_length(out) = 0 then
    select count(*) into v_total from public.bd_requests r
     where r.hospital_id = u.id and (v_status is null or r.status = v_status);
  end if;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', v_total,
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

commit;

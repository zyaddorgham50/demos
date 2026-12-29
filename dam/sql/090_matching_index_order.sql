/* ٠٩٠ — شاشة المتبرع (bd_matching_requests): ترتيب من الفهرس بدل فرز كل الصفوف
   كانت بتعمل مسحة واحدة بس بتبني شكل الطلب (jsonb) وبتفرز كل الطلبات المتوافقة
   (٣٠ ألف في القياس) عشان تاخد ٦٠، وكمان بتعدّ بنفس المسحة.
   دلوقتي: العدّ استعلام لوحده على فهرس مغطّي (blood_type, hospital_id) للطلبات
   المفتوحة، والترتيب بياخد أعلى ٦٠ من الفهرس العام + أعلى ٦٠ من نفس المحافظة
   ويدمجهم ويرتب ١٢٠ صف بس. النتيجة مطابقة بالحرف — اتقارنت على ٦٤ تركيبة
   (٨ فصائل × ٨ محافظات) وبمقارنة md5. */
begin;

create index if not exists bd_requests_open_type_hosp_idx
  on public.bd_requests (blood_type, hospital_id) where status = 'open';

drop function if exists public.bd_matching_requests_new(text);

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
  /* العدد الحقيقي للمتوافق (مش عدد الصفوف اللي رجعت، اللي محدود بـ٦٠) */
  select count(*) into v_total
    from public.bd_requests r
   where r.status = 'open'
     and r.hospital_id in (select h.user_id from public.bd_hospitals h
                             join public.bd_users hu on hu.id = h.user_id
                            where h.verified and hu.is_active)
     and public.bd_can_give_to(d.blood_type, r.blood_type);
  /* الترتيب: نفس محافظة المتبرع الأول، وبعدها الاستعجال، وبعدها الأحدث.
     عشان منفرزش كل الصفوف عشان ناخد ٦٠: أعلى ٦٠ بالترتيب العام من الفهرس +
     أعلى ٦٠ من نفس المحافظة، وندمجهم ونرتب ١٢٠ صف بس. أي صف داخل أعلى ٦٠
     عالميًا لازم يكون داخل أعلى ٦٠ في واحد من الفرعين. */
  with a as (
    select r.id, (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at
      from public.bd_requests r
      join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit 60),
  b as (
    select r.id, true as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at
      from public.bd_requests r
      join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
       and r.governorate = d.governorate
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit 60),
  m as (select * from a union select * from b),
  top as (select * from m order by same_gov desc, rank, sort_at desc limit 60)
  select coalesce(jsonb_agg(public.bd_request_json(rr, (select count(*) from public.bd_pledges pl where pl.request_id = rr.id), false)
                            order by t.same_gov desc, t.rank, t.sort_at desc), '[]'::jsonb) into out
    from top t join public.bd_requests rr on rr.id = t.id;
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $function$;

commit;

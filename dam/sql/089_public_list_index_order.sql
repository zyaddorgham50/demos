/* ٠٨٩ — قايمة الرئيسية: ترتيب من الفهرس + عدّ لوحده
   الجولة ٢٧٦ دمجت العدّ مع الصفحة بـcount(*) over ()، وده شال مسحة كاملة — بس
   اتضح على داتا كبيرة (٣٠ ألف طلب مفتوح) إنه غالي: الـover () بيجبر السيرفر
   يحسب شكل الطلب (jsonb) لكل الصفوف المتوافقة قبل ما يرمي كل حاجة إلا ٨.
   دلوقتي: العدّ استعلام لوحده (index-only scan على الفهرس الجزئي)، والصفحة
   استعلام تاني بترتيب من فهرس تعبيري جديد، فبيقرا ٨ صفوف بس ويقف.
   الترتيب نفسه بالحرف (نفس المفاتيح ونفس الاتجاه) — اتأكدنا بمقارنة md5. */
begin;

create index if not exists bd_requests_open_feed_idx on public.bd_requests (
  (case urgency when 'critical' then 0 when 'urgent' then 1 else 2 end),
  (greatest(created_at, coalesce(reopened_at, created_at))) desc,
  id desc) where status = 'open';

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
  select coalesce(jsonb_agg(x.j order by x.rank, x.sort_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.id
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
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

commit;

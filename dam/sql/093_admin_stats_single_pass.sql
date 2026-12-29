/* ٠٩٣ — أرقام لوحة الإدارة: مسحة واحدة بدل ٨
   bd_admin_stats كانت بتعمل ٦ استعلامات على bd_requests (كل واحد مسحة كاملة)
   + ٢ تجميع منفصلين (بالفصيلة وبالمحافظة). النتيجة ٧٣ مللي على ٤٠ ألف طلب.
   دلوقتي: مسحة واحدة مجمّعة (فصيلة × محافظة × حالة × ظاهر للمتبرعين) وكل الأرقام
   بتتحسب من نفس التجميع. الأرقام نفسها بالحرف — اتقارن الرد كامل قبل وبعد. */
begin;

CREATE OR REPLACE FUNCTION public.bd_admin_stats(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_req bigint := 0; v_open bigint := 0; v_ful bigint := 0; v_vis bigint := 0;
        v_by_type jsonb := '{}'::jsonb; v_by_gov jsonb := '{}'::jsonb;
        r record; v_t bigint; v_g bigint;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  /* مسحة واحدة: كل الأرقام وخريطتي الفصايل والمحافظات من نفس التجميع */
  for r in
    with ok as materialized (
      select h.user_id from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
       where h.verified and u.is_active)
    select q.blood_type, q.governorate, q.status, q.vis, count(*) as n
      from (select r2.blood_type, r2.governorate, r2.status,
                   (r2.hospital_id in (select user_id from ok)) as vis
              from public.bd_requests r2) q
     group by 1, 2, 3, 4
  loop
    v_req := v_req + r.n;
    if r.status = 'open' then
      v_open := v_open + r.n;
      if r.vis then v_vis := v_vis + r.n; end if;
      v_t := coalesce((v_by_type ->> r.blood_type)::bigint, 0) + r.n;
      v_by_type := jsonb_set(v_by_type, array[r.blood_type], to_jsonb(v_t));
      v_g := coalesce((v_by_gov ->> r.governorate)::bigint, 0) + r.n;
      v_by_gov := jsonb_set(v_by_gov, array[r.governorate], to_jsonb(v_g));
    elsif r.status = 'fulfilled' then
      v_ful := v_ful + r.n;
    end if;
  end loop;
  select jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'donors_ready', (select count(*) from public.bd_donors d join public.bd_users u on u.id = d.user_id
                      where u.is_active and (d.last_donation is null or d.last_donation <= public.bd_today() - 90)),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', v_req,
    'open_requests', v_open,
    'open_requests_visible', v_vis,
    'fulfilled', v_ful,
    'pledges', (select count(*) from public.bd_pledges),
    'last_scrub', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub:done'),
    'last_scrub_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub'),
    'last_cleanup', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup:done'),
    'last_cleanup_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup'),
    'by_type', v_by_type,
    'by_gov', v_by_gov
  ) into out;
  return jsonb_build_object('ok', true, 'stats', out);
end $function$;

commit;

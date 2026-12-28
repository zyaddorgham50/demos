-- 067: تصحيح نص إشعار الرجوع (جولة ٢٠٥).
-- كان بيقول للمتبرع «افتح الطلب وسجل استعدادك» — لكن استعداده الأصلي **لسه موجود**
-- بعد القفل والرجوع (الاستعدادات ما بتتمسحش عند القفل)، فالرسالة كانت بتخليه يحاول
-- يسجل تاني ويلاقي «انت مسجل في الطلب ده خلاص». النص بقى يقول الحقيقة: استعدادك
-- لسه مسجل، ولو مش هتقدر تروح الغِ استعدادك.

CREATE OR REPLACE FUNCTION public.bd_notify_request_return(p_request uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ids uuid[]; v_users uuid[]; v_n int := 0; v_row public.bd_requests;
begin
  /* إشعارات القفلة اللي لسه ما اتردّتش على الطلب ده (مش إشعارات إيقاف المستشفى:
     دي request_id فيها null وsubject_id فيه حساب المستشفى) */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where request_id = p_request and kind = 'request_closed'
       and paired_at is null and subject_id is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select * into v_row from public.bd_requests where id = p_request;
  if v_row.id is null then return 0; end if;
  insert into public.bd_notifications(user_id, kind, title, body, request_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(nullif(trim(v_row.hospital_name), ''), 'المستشفى') || ' — طلب ' || v_row.blood_type ||
         ' (' || public.bd_units_text(v_row.units) || '): الطلب رجع ومحتاج متبرعين تاني. استعدادك لسه مسجل عند المستشفى — لو مش هتقدر تروح، الغِ استعدادك من صفحة الطلب.',
         p_request, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl where pl.request_id = p_request and pl.donor_id = u);
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_notify_return(p_hospital uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ids uuid[]; v_users uuid[]; v_name text; v_n int := 0;
begin
  /* القفل جوه subquery: for update ممنوع مع aggregate في نفس المستوى */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where subject_id = p_hospital and kind = 'request_closed' and paired_at is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select coalesce(nullif(trim(org_name), ''), 'المستشفى') into v_name
    from public.bd_hospitals where user_id = p_hospital;
  /* paired_at = now() على إشعار الرجوع نفسه: عشان ما يتقراش هو كمان كإشعار
     «مستني رجوع» في المرة الجاية (كان بيتبعت رجوع لكل رجوع → تكرار) */
  insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(v_name, 'المستشفى') || ' — الطلبات رجعت تاني ومحتاجة متبرعين. استعدادك لسه مسجل عند المستشفى — لو مش هتقدر تروح، الغِ استعدادك من صفحة الطلب.',
         null::uuid, p_hospital, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl
                   join public.bd_requests r on r.id = pl.request_id
                  where pl.donor_id = u and r.hospital_id = p_hospital and r.status = 'open');
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $function$;

grant execute on function public.bd_admin_verify(text,text,boolean) to anon, authenticated;
revoke execute on function public.bd_notify_return(uuid) from public, anon, authenticated;
revoke execute on function public.bd_notify_request_return(uuid) from public, anon, authenticated;

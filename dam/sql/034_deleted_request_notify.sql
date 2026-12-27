-- 034: لما الأدمن يشيل طلب — المتبرعين اللي سجلوا لازم يعرفوا
--
-- المشكلة: لما المستشفى تقفل طلب، المتبرعين اللي سجلوا بيوصلهم إشعار «مش محتاج تروح».
-- لكن لما الأدمن يحذف طلب (أو يحذف حساب مستشفى كامل)، الصفوف بتتشال بـcascade من غير
-- أي إشعار: المتبرع بيفتح «استعداداتي» وملقاش حاجة، وممكن يكون مخطط يروح النهاردة
-- ويتصرف في مشوار على الفاضي. الصمت ده أسوأ من أي رسالة.
--
-- الحل: قبل الحذف، إشعار لكل متبرع مسجل على الطلبات اللي هتتشال، بنفس نبرة رسالة
-- التقفيل. الإشعار بيتسجل بـrequest_id = null عشان ما يتمسحش هو كمان مع الطلب.

create or replace function public.bd_admin_delete_request(p_code text, p_id text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare v_id uuid; v_n int;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select distinct pl.donor_id, 'request_closed', 'طلب اتشال من المنصة',
         r.hospital_name || ' — طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || '): الطلب اتشال، مش محتاج تروح.',
         null::uuid
    from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
   where pl.request_id = v_id and pl.donor_id is not null;
  get diagnostics v_n = row_count;
  delete from public.bd_requests where id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n);
end $function$;

create or replace function public.bd_admin_delete_user(p_code text, p_id text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare v_role text; v_pledges int; v_id uuid; v_notified int;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select role into v_role from public.bd_users where id = v_id;
  if v_role is null then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  update public.bd_pledges pl
     set donor_phone = 'scrubbed:' || pl.id::text, scrubbed_at = coalesce(pl.scrubbed_at, now())
   where pl.donor_id = v_id and pl.scrubbed_at is null;
  get diagnostics v_pledges = row_count;
  /* متبرعين سجلوا على طلبات المستشفى اللي هيتشال: يعرفوا إنهم مش محتاجين يروحوا */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select distinct pl.donor_id, 'request_closed', 'طلب اتشال من المنصة',
         r.hospital_name || ' — طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || '): الطلب اتشال، مش محتاج تروح.',
         null::uuid
    from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
   where r.hospital_id = v_id and pl.donor_id is not null;
  get diagnostics v_notified = row_count;
  /* الطلبات والإشعارات والجلسات بتتشال تلقائيًا مع الحساب (on delete cascade) */
  delete from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  return jsonb_build_object('ok', true, 'role', v_role, 'pledges_scrubbed', v_pledges, 'notified', v_notified);
end $function$;

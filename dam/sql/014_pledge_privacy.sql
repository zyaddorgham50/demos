-- دم — الخصوصية: مسح أرقام المتبرعين من سجلات الاستعداد + حذف حساب من الأدمن (٢٠٢٧-١٢-٢٧، جولة ٨٧)
-- القرار (زياد): الوعد اللي في سياسة الخصوصية يبقى حقيقي.
--   ١) رقم المتبرع في سجل الاستعداد بيتشال تلقائيًا بعد ٣٠ يوم من تقفيل الطلب.
--   ٢) الأدمن يقدر يحذف حساب، والحذف بيمسح رقم صاحب الحساب من سجلات الاستعداد كمان.
-- ملاحظة: الرقم بيتشال من سجل الاستعداد، لكن اسم المتبرع بيفضل للتوثيق (مش بيانات تواصل).

alter table public.bd_pledges add column if not exists scrubbed_at timestamp with time zone;

comment on column public.bd_pledges.scrubbed_at is
  'وقت مسح رقم المتبرع من سجل الاستعداد (٣٠ يوم بعد تقفيل الطلب، أو فورًا لو الأدمن حذف الحساب)';

-- مسح أرقام الاستعدادات القديمة: بيشتغل من pg_cron كل يوم + احتياطي كل ٢٤ ساعة
CREATE OR REPLACE FUNCTION public.bd_pledges_scrub()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
  update public.bd_pledges pl
     set donor_phone = 'scrubbed:' || pl.id::text,
         scrubbed_at = now()
   where pl.scrubbed_at is null
     and pl.request_id in (
       select r.id from public.bd_requests r
        where r.status <> 'open'
          and coalesce(r.closed_at, r.created_at) < now() - interval '30 days');
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'scrubbed', v_n);
end $function$;

-- احتياطي: لو الـcron واقف، أول نداء بيقرأ استعدادات بينضّف مرة كل ٢٤ ساعة
CREATE OR REPLACE FUNCTION public.bd_pledges_scrub_maybe()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce((select value from public.bd_config where key = 'pledge_scrub_at')::timestamptz, 'epoch'::timestamptz)
       < now() - interval '24 hours' then
    perform public.bd_pledges_scrub();
    insert into public.bd_config(key, value) values ('pledge_scrub_at', now()::text)
    on conflict (key) do update set value = excluded.value;
  end if;
exception when others then null;   -- التنظيف ما يعطّلش القراءة أبدًا
end $function$;

-- شيت المتبرعين عند المستشفى: الرقم بييجي null لو اتشال
CREATE OR REPLACE FUNCTION public.bd_request_pledges(p_token text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; r public.bd_requests; out jsonb;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  perform public.bd_pledges_scrub_maybe();
  select * into r from public.bd_requests where id = p_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', pl.id, 'name', pl.donor_name,
           'phone', case when pl.scrubbed_at is null then pl.donor_phone end,
           'scrubbed', pl.scrubbed_at is not null,
           'blood_type', pl.blood_type, 'note', pl.note, 'created_at', pl.created_at,
           'registered', pl.donor_id is not null) order by pl.created_at), '[]'::jsonb) into out
    from public.bd_pledges pl where pl.request_id = p_id;
  return jsonb_build_object('ok', true, 'pledges', out);
end $function$;

-- حذف حساب من الأدمن: بنمسح رقمه من سجلات الاستعداد الأول، وبعدين بنحذف الحساب
CREATE OR REPLACE FUNCTION public.bd_admin_delete_user(p_code text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_role text; v_pledges int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select role into v_role from public.bd_users where id = p_id;
  if v_role is null then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  update public.bd_pledges pl
     set donor_phone = 'scrubbed:' || pl.id::text, scrubbed_at = coalesce(pl.scrubbed_at, now())
   where pl.donor_id = p_id and pl.scrubbed_at is null;
  get diagnostics v_pledges = row_count;
  /* الطلبات والإشعارات والجلسات بتتشال تلقائيًا مع الحساب (on delete cascade) */
  delete from public.bd_users where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  return jsonb_build_object('ok', true, 'role', v_role, 'pledges_scrubbed', v_pledges);
end $function$;

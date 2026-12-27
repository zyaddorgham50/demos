-- 024: تسجيل نتائج المهام المجدولة (مسح الأرقام + تنظيف الإشعارات)
--
-- المشكلة: وعد الخصوصية («أرقام المتبرعين تتمسح بعد ٣٠ يوم من تقفيل الطلب») شغّال على
-- مهمة pg_cron. لو المهمة وقفت أو فشلت، مفيش أي حاجة في التطبيق بتقول كده — الوعد
-- بيتكسر في صمت. ونتيجة المهمة (اشتغلت / اتخطّت / مسحت كام صف) مكانت مش محفوظة.
--
-- الحل: كل تشغيل بيسجّل نتيجته في bd_config تحت job:<name>، والأدمن بيشوف آخر تشغيل
-- في لوحة الإحصائيات.

create or replace function public.bd_job_log(p_job text, p_result jsonb)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  /* آخر محاولة (بتحصل كل ساعة، وأغلبها «اتخطّت» لأن الوقت مش وقتها) */
  insert into public.bd_config(key, value)
  values ('job:' || p_job, jsonb_build_object('at', now(), 'result', coalesce(p_result, '{}'::jsonb))::text)
  on conflict (key) do update set value = excluded.value;
  /* وآخر تشغيل اشتغل فعلاً — ده اللي يهم في وعد الخصوصية */
  if not coalesce((p_result ->> 'skipped')::boolean, false) then
    insert into public.bd_config(key, value)
    values ('job:' || p_job || ':done', jsonb_build_object('at', now(), 'result', coalesce(p_result, '{}'::jsonb))::text)
    on conflict (key) do update set value = excluded.value;
  end if;
end $function$;

-- المهمتين بقوا بيسجلوا نتيجتهم
select cron.unschedule('bd-notifications-cleanup') where exists (select 1 from cron.job where jobname = 'bd-notifications-cleanup');
select cron.unschedule('bd-pledges-scrub') where exists (select 1 from cron.job where jobname = 'bd-pledges-scrub');

select cron.schedule('bd-notifications-cleanup', '15 * * * *',
  $$select public.bd_job_log('notifications_cleanup', public.bd_notifications_cleanup_daily())$$);
select cron.schedule('bd-pledges-scrub', '40 * * * *',
  $$select public.bd_job_log('pledges_scrub', public.bd_pledges_scrub_daily())$$);

-- آخر تشغيل لكل مهمة يظهر في إحصائيات الأدمن
create or replace function public.bd_admin_stats(p_code text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare out jsonb;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'donors_ready', (select count(*) from public.bd_donors where last_donation is null or last_donation <= public.bd_today() - 90),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'fulfilled', (select count(*) from public.bd_requests where status='fulfilled'),
    'pledges', (select count(*) from public.bd_pledges),
    'last_scrub', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub:done'),
    'last_scrub_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub'),
    'last_cleanup', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup:done'),
    'last_cleanup_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup'),
    'by_type', (select coalesce(jsonb_object_agg(t.blood_type, t.n), '{}'::jsonb) from (
        select blood_type, count(*) n from public.bd_requests where status='open' group by 1) t),
    'by_gov', (select coalesce(jsonb_object_agg(g.governorate, g.n), '{}'::jsonb) from (
        select governorate, count(*) n from public.bd_requests where status='open' group by 1) g)
  ) into out;
  return jsonb_build_object('ok', true, 'stats', out);
end $function$;

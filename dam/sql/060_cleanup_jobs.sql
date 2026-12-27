-- 060: الجلسات المنتهية وصفوف الـthrottle القديمة كانت بتتراكم للأبد.
-- bd_auth بيرفض الجلسة المنتهية، بس الصف بيفضل في الجدول، وbd_throttle_cleanup
-- كانت موجودة ومش مجدولة أصلًا. النتيجة: بيانات مش محتاجينها بتكبر (وبالنسبة
-- للجلسات دي بيانات دخول، فالأفضل تتمسح مش تتحفظ).
-- الإضافة: bd_sessions_cleanup + جدولة التنضيفين كل ساعة.

create or replace function public.bd_sessions_cleanup()
returns jsonb language plpgsql security definer set search_path to 'public' as $$
declare v_n int;
begin
  /* يوم سماح بعد الانتهاء: لو حد فتح التطبيق بالظبط وقت الحدود مايتطردش بالغلط */
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  get diagnostics v_n = row_count;
  return jsonb_build_object('removed', v_n);
end $$;
revoke all on function public.bd_sessions_cleanup() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from pg_extension where extname = 'pg_cron') then
    perform cron.unschedule('bd-sessions-cleanup') where exists (select 1 from cron.job where jobname = 'bd-sessions-cleanup');
    perform cron.schedule('bd-sessions-cleanup', '25 * * * *',
      $cron$select public.bd_job_log('sessions_cleanup', public.bd_sessions_cleanup())$cron$);
    perform cron.unschedule('bd-throttle-cleanup') where exists (select 1 from cron.job where jobname = 'bd-throttle-cleanup');
    perform cron.schedule('bd-throttle-cleanup', '50 * * * *',
      $cron$select public.bd_job_log('throttle_cleanup', public.bd_throttle_cleanup())$cron$);
  end if;
end $$;

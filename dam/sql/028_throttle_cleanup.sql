-- 028: مسح صفوف الحماية المنتهية (فيها عنوان IP) — الوعد في سياسة الخصوصية
--
-- المشكلة: سياسة الخصوصية بتقول «بنسجل عنوان IP لحماية المنصة، والرقم ده بيتمسح
-- تلقائيًا بعد ما مدة الحماية تخلص». في الحقيقة مفيش أي دالة كانت بتمسح صفوف
-- bd_throttle: الصفوف بتنتهي صلاحيتها (reset_at) لكن بتفضل في الجدول للأبد —
-- يعني عناوين IP بتتراكم، والجدول بيكبر من غير حد.
--
-- الحل: التنظيف اليومي بقى بيمسح صفوف الحماية اللي انتهت بفترة سماح يوم كامل،
-- وبيبلّغ بالعدد في نفس سجل المهمة اللي الأدمن بيشوفه.

create or replace function public.bd_throttle_cleanup()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_n int;
begin
  delete from public.bd_throttle where reset_at < now() - interval '1 day';
  get diagnostics v_n = row_count;
  return jsonb_build_object('removed', v_n);
end $function$;

create or replace function public.bd_notifications_cleanup()
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare v_read int; v_old int; v_thr jsonb;
begin
  delete from public.bd_notifications
   where read_at is not null and read_at < now() - interval '90 days';
  get diagnostics v_read = row_count;
  delete from public.bd_notifications
   where created_at < now() - interval '180 days';
  get diagnostics v_old = row_count;
  /* عناوين IP بتاعة الحماية: تتمسح بعد ما المدة تخلص (سياسة الخصوصية) */
  v_thr := public.bd_throttle_cleanup();
  return jsonb_build_object('ok', true, 'read_removed', v_read, 'old_removed', v_old,
                            'throttle_removed', (v_thr ->> 'removed')::int);
end $function$;

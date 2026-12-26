-- دم — المهام المجدولة بتوقيت القاهرة (٢٠٢٧-١٢-٢٧، جولة ٩٠)
-- المشكلة: pg_cron بيقرأ التوقيت بتوقيت الخادم (UTC)، فمهمة «٣:١٥» كانت بتشتغل ٥:١٥ صباحًا
--   بتوقيت القاهرة. و`cron.timezone` مش بيتغير على Supabase من غير إعادة تشغيل الخادم.
-- الحل: المهمة بتشتغل كل ساعة (:١٥ و:٤٠)، وجوه الدالة بوابة بتتحقق من ساعة القاهرة:
--   لو الساعة مش ٣ بتوقيت القاهرة، الدالة بترجع «skipped» من غير أي شغل.
--   الميزة إن ده بيشتغل صح مع التوقيت الصيفي كمان (مصر بترجع تعمل توقيت صيفي)،
--   والتكلفة ٢٤ نداء فاضي في اليوم.

CREATE OR REPLACE FUNCTION public.bd_notifications_cleanup_daily(p_hour integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if extract(hour from (now() at time zone 'Africa/Cairo'))::int <> coalesce(p_hour, 3) then
    return jsonb_build_object('ok', true, 'skipped', true,
      'cairo_hour', extract(hour from (now() at time zone 'Africa/Cairo'))::int);
  end if;
  return public.bd_notifications_cleanup();
end $function$;

CREATE OR REPLACE FUNCTION public.bd_pledges_scrub_daily(p_hour integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if extract(hour from (now() at time zone 'Africa/Cairo'))::int <> coalesce(p_hour, 3) then
    return jsonb_build_object('ok', true, 'skipped', true,
      'cairo_hour', extract(hour from (now() at time zone 'Africa/Cairo'))::int);
  end if;
  return public.bd_pledges_scrub();
end $function$;

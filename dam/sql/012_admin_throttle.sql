-- دم — تحصين ضد تخمين كود الأدمن من مسارات تانية (٢٠٢٦-١٢-٢٦، جولة ٨٢)
-- المشكلة: الحماية من المحاولات المتكررة كانت على `bd_admin_login` بس. باقي دوال الأدمن
--   (`bd_admin_stats`, `bd_admin_verify`, `bd_admin_requests`, ...) بتنادي `bd_admin_ok` من غير
--   أي عدّاد، فمحاولة تخمين الكود من المسارات دي مكانت بتتحسب ولا بتتقفل.
-- الحل: العدّاد بقى جوه `bd_admin_ok` نفسه (١٠ محاولات غلط / ١٥ دقيقة لكل IP)، وبيتصفّر مع
--   أول كود صح. و`bd_admin_login` بقى يعتمد على العدّاد ده بدل ما يعدّ مرتين.
-- كمان: قراءة IP العميل بقت تاخد آخر عنوان في `x-forwarded-for` (اللي بيضيفه البروكسي)
--   بدل أول واحد، لأن أول عنوان ممكن يكون جاي من العميل نفسه.

CREATE OR REPLACE FUNCTION public.bd_client_ip()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h jsonb; v_raw text; v_parts text[];
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    h := null;
  end;
  v_raw := coalesce(h ->> 'x-forwarded-for', '');
  v_parts := string_to_array(v_raw, ',');
  /* آخر عنوان = اللي البروكسي ضافه؛ أول عنوان ممكن يكتبه العميل بنفسه */
  return coalesce(nullif(trim(v_parts[array_length(v_parts, 1)]), ''), 'na');
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_ok(p_code text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_hash text; v_bucket text;
begin
  v_bucket := 'admin:ip:' || public.bd_client_ip();
  if public.bd_throttle_over(v_bucket, 10) then return false; end if;
  select value into v_hash from public.bd_config where key = 'admin_code_hash';
  if v_hash is not null and extensions.crypt(coalesce(p_code,''), v_hash) = v_hash then
    perform public.bd_throttle_clear(v_bucket);
    return true;
  end if;
  perform public.bd_throttle_hit(v_bucket, 900);
  return false;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_login(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ip text; v_bucket text;
begin
  v_ip := public.bd_client_ip();
  v_bucket := 'admin:ip:' || v_ip;
  /* العدّاد جوه bd_admin_ok، وهنا بنقراه بس عشان نرجّع رسالة واضحة */
  if public.bd_throttle_over(v_bucket, 10) then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير، استنى ربع ساعة وجرب تاني');
  end if;
  if not public.bd_admin_ok(p_code) then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'stats', jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'pledges', (select count(*) from public.bd_pledges)));
end $function$;

-- 076: صفحة الطلب بنداء واحد بدل اتنين (وحمولة أصغر بكتير للمتبرع)
--
-- المشكلة: صفحة الطلب كانت بتعمل نداءين: bd_public_request + bd_my_pledges. التاني
-- بيرجّع *كل* استعدادات المتبرع (حتى ١٠٠ صف، وكل صف فيه بيانات الطلب كاملة) عشان
-- التطبيق يعرف حاجة واحدة: «هل أنا سجلت في الطلب ده؟». متبرع عنده ٢٠ استعداد كان
-- بينزّل عشرات الكيلوبايتات على نت موبايل عشان boolean.
--
-- الحل: bd_public_request بياخد التوكن اختياريًا (p_token) وبيرجّع 'mine' — والمتبرع
-- المسجل بيبقى نداء واحد بدل اتنين. الزائر زي ما هو (من غير توكن، mine = false).
-- الصلاحيات: الدالة لسه مفتوحة للزائر (الطلب عام)، والتوكن بيستخدم بس لمعرفة
-- «هل صاحب الجلسة سجل في الطلب ده» — مفيش أي بيانات زيادة بترجع.

drop function if exists public.bd_public_request(text);

CREATE OR REPLACE FUNCTION public.bd_public_request(p_id text, p_token text DEFAULT '')
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.bd_requests; h public.bd_hospitals; n int; v_id uuid; u public.bd_users; v_mine boolean := false;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  select * into r from public.bd_requests where id = v_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود أو اتشال'); end if;
  if not exists (select 1 from public.bd_users hu where hu.id = r.hospital_id and hu.is_active) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  select * into h from public.bd_hospitals where user_id = r.hospital_id;
  if not coalesce(h.verified, false) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  select count(*) into n from public.bd_pledges where request_id = r.id;
  /* «هل أنا سجلت في الطلب ده؟» بدل ما التطبيق ينزّل كل استعدادات المتبرع */
  if coalesce(p_token, '') <> '' then
    u := public.bd_auth(p_token);
    if u.id is not null and u.role = 'donor' then
      select exists(select 1 from public.bd_pledges pl
                     where pl.request_id = v_id and pl.donor_id = u.id) into v_mine;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, n),
    'hospital_verified', coalesce(h.verified,false), 'hospital_kind', h.kind, 'mine', v_mine);
end $function$;

grant execute on function public.bd_public_request(text, text) to anon, authenticated;

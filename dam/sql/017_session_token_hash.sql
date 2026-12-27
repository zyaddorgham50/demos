-- 017: جلسات مشفّرة — بنخزن هاش التوكن بدل التوكن نفسه
--
-- المشكلة: bd_sessions.token كان بيخزن توكن الجلسة زي ما هو (plaintext). أي تسريب
-- للداتابيز (باك أب، وصول مباشر، SQL injection) معناه إن كل الجلسات الحية قابلة للاستخدام.
--
-- الحل: بنخزن sha256 للتوكن، والمقارنة بتحصل على الهاش. التوكن الخام بيرجع للعميل بس.
-- ملاحظة: أي جلسة قديمة (خزّنت توكن خام) بتبقى باطلة بعد الترحيل — المستخدم بيدخل تاني.

create or replace function public.bd_token_hash(p_token text)
 returns text
 language sql
 immutable
 set search_path to 'public', 'extensions'
as $function$
  select encode(extensions.digest(convert_to(coalesce(p_token, ''), 'UTF8'), 'sha256'), 'hex');
$function$;



CREATE OR REPLACE FUNCTION public.bd_login(p_phone text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_phone text; u public.bd_users; v_token text; v_ip text; v_bucket text;
begin
  v_phone := public.bd_norm_phone(p_phone);
  v_ip := public.bd_client_ip();
  v_bucket := 'login:phone:' || coalesce(nullif(v_phone, ''), 'na');
  if public.bd_throttle_over(v_bucket, 8) or public.bd_throttle_over('login:ip:' || v_ip, 60) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات دخول كتير. استنى ربع ساعة وجرب تاني');
  end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is null then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'مفيش حساب بالرقم ده');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password, ''), u.pass_hash) then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'كلمة السر غلط');
  end if;
  if not u.is_active then return jsonb_build_object('ok', false, 'error', 'الحساب موقوف، كلم إدارة المنصة'); end if;
  perform public.bd_throttle_clear(v_bucket);
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  if u.role = 'donor' then return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u)); end if;
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_auth(p_token text)
 RETURNS bd_users
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users;
begin
  if coalesce(p_token,'') = '' then return null; end if;
  select us.* into u from public.bd_sessions s join public.bd_users us on us.id = s.user_id
   where s.token = public.bd_token_hash(p_token) and s.expires_at > now() and us.is_active;
  if u.id is null then return null; end if;
  /* تمديد الجلسة مع الاستخدام — مرة كل يوم على الأكثر، عشان ما نكتبش في الداتابيز مع كل نداء */
  update public.bd_sessions set expires_at = now() + interval '90 days'
   where token = public.bd_token_hash(p_token) and expires_at < now() + interval '89 days';
  return u;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_logout(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  delete from public.bd_sessions where token = public.bd_token_hash(p_token);
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_register_donor(p_phone text, p_password text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_phone text; u public.bd_users; v_token text; v_age int; v_ip text;
begin
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('reg:ip:' || v_ip, 20) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
  perform public.bd_throttle_hit('reg:ip:' || v_ip, 3600);
  v_phone := public.bd_norm_phone(p_phone);
  if coalesce(trim(p_name),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب الاسم'); end if;
  if v_phone is null or v_phone !~ '^01[0125][0-9]{8}$' then return jsonb_build_object('ok', false, 'error', 'رقم الموبايل لازم يبقى ١١ رقم ويبدأ بـ ٠١'); end if;
  if length(coalesce(p_password,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر لازم ٦ حروف أو أرقام على الأقل'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  v_age := case when p_birth_year is null then null else extract(year from public.bd_today())::int - p_birth_year end;
  if v_age is not null and (v_age < 18 or v_age > 65) then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح من ١٨ لـ ٦٥ سنة'); end if;
  if p_weight is not null and p_weight < 50 then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح للوزن ٥٠ كيلو أو أكتر'); end if;
  if p_last_donation is not null and p_last_donation > public.bd_today() then
    return jsonb_build_object('ok', false, 'error', 'تاريخ آخر تبرع مينفعش يكون في المستقبل'); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    -- نفس الرقم ونفس كلمة السر: ندخّله بدل ما نرفض التسجيل (بتحصل لو ضغط مرتين)
    if u.role = 'donor' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end if;
  begin
    insert into public.bd_users(role, phone, pass_hash, name)
    values ('donor', v_phone, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), left(trim(p_name), 60))
    returning * into u;
  exception when unique_violation then
    -- تسجيلين لنفس الرقم في نفس اللحظة: اللي خسر السباق يمشي في نفس المسار الودود
    select * into u from public.bd_users where phone = v_phone;
    if u.id is null then
      return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني');
    end if;
    if u.role = 'donor' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end;
  insert into public.bd_donors(user_id, blood_type, governorate, area, birth_year, weight, last_donation, notes)
  values (u.id, p_blood, trim(p_gov), nullif(trim(coalesce(p_area,'')),''), p_birth_year, p_weight, p_last_donation, nullif(trim(coalesce(p_notes,'')),''));
  /* المتبرع الجديد: إشعاره بالطلبات المفتوحة اللي فصيلته تنفع لها */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select u.id, 'new_request',
         'طلب دم ' || r.blood_type || ' في ' || r.governorate,
         r.hospital_name || ' محتاجة ' || public.bd_units_text(r.units) ||
           coalesce(' — ' || nullif(r.area, ''), ''),
         r.id
    from public.bd_requests r
    join public.bd_users hu on hu.id = r.hospital_id
   where r.status = 'open' and hu.is_active
     and public.bd_can_give_to(p_blood, r.blood_type)
   order by r.created_at desc
   limit 5;
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_register_hospital(p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_phone text; v_contact text; u public.bd_users; v_token text; v_ip text;
begin
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('reg:ip:' || v_ip, 20) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
  perform public.bd_throttle_hit('reg:ip:' || v_ip, 3600);
  v_phone := public.bd_norm_phone(p_phone);
  v_contact := public.bd_norm_phone(p_contact);
  if coalesce(trim(p_org),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب اسم المستشفى أو بنك الدم'); end if;
  if not public.bd_valid_phone(v_phone) then return jsonb_build_object('ok', false, 'error', 'رقم الدخول: ' || public.bd_phone_error(v_phone)); end if;
  if length(coalesce(p_password,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر لازم ٦ حروف أو أرقام على الأقل'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب العنوان'); end if;
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end if;
  begin
    insert into public.bd_users(role, phone, pass_hash, name)
    values ('hospital', v_phone, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), trim(p_org))
    returning * into u;
  exception when unique_violation then
    select * into u from public.bd_users where phone = v_phone;
    if u.id is null then
      return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني');
    end if;
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end;
  insert into public.bd_hospitals(user_id, org_name, kind, governorate, area, address, contact_phone, license_no)
  values (u.id, trim(p_org), nullif(trim(coalesce(p_kind,'')),''), trim(p_gov),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address), v_contact,
          nullif(trim(coalesce(p_license,'')),''));
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $function$;

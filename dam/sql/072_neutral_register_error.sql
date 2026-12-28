-- جولة ٢٢٤: رسالة تسجيل محايدة (قرار زياد عبر main).
-- قبل كده: التسجيل برقم مسجل كان بيرد «الرقم ده متسجل قبل كده.» — يعني اللي
-- بيجرب أرقام يعرف مين مسجل على المنصة. بعد توحيد رسالة الدخول (جولة ٢٢٣)
-- كان ده آخر باب مفتوح لتسريب نفس المعلومة.
-- بعد كده: الرسالة محايدة في التسجيل (متبرع ومستشفى) وبترشد المستخدم يدخل
-- أو يكلم الدعم، من غير ما تأكد ولا تنفي إن الرقم مسجل.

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
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_name,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'الاسم أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_notes,'')) > 500 then return jsonb_build_object('ok', false, 'error', 'الملاحظات أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
  v_age := case when p_birth_year is null then null else extract(year from public.bd_today())::int - p_birth_year end;
  if v_age is not null and (v_age < 18 or v_age > 65) then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح من ١٨ لـ ٦٥ سنة'); end if;
  if p_weight is not null and (p_weight < 50 or p_weight > 300) then
    return jsonb_build_object('ok', false, 'error', 'الوزن لازم يكون بين ٥٠ و٣٠٠ كيلو'); end if;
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
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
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
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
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
end
$function$;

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
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_org,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_license,'')) > 40 then return jsonb_build_object('ok', false, 'error', 'رقم الترخيص أطول من 40 حرف'); end if;
  if coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital') not in ('hospital','bloodbank','center') then return jsonb_build_object('ok', false, 'error', 'نوع المنشأة غير معروف'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب العنوان'); end if;
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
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
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
  end;
  insert into public.bd_hospitals(user_id, org_name, kind, governorate, area, address, contact_phone, license_no)
  values (u.id, trim(p_org), coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital'), trim(p_gov),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address), v_contact,
          nullif(trim(coalesce(p_license,'')),''));
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end
$function$;
grant execute on function public.bd_register_donor(text,text,text,text,text,text,integer,integer,date,text) to anon, authenticated;
grant execute on function public.bd_register_hospital(text,text,text,text,text,text,text,text,text) to anon, authenticated;

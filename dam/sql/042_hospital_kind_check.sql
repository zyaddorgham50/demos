-- دم — التحقق من نوع المنشأة (جولة ١٣٤)
-- المشكلة: p_kind كان بيتكتب في الجدول زي ما هو من غير أي تحقق، فأي قيمة (أو قيمة فاضية = NULL)
--   كانت بتتقبل — «النوع» في لوحة الإدارة كان ممكن يبقى فاضي أو قيمة غريبة.
-- الحل: نسمح بـhospital / bloodbank / center بس، ولو جت فاضية نخزّن hospital كافتراضي.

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
  values (u.id, trim(p_org), coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital'), trim(p_gov),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address), v_contact,
          nullif(trim(coalesce(p_license,'')),''));
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end 
$function$;

CREATE OR REPLACE FUNCTION public.bd_update_hospital(p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_contact text; h public.bd_hospitals; v_org text; v_lic text; v_reverify boolean;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_org,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_license,'')) > 40 then return jsonb_build_object('ok', false, 'error', 'رقم الترخيص أطول من 40 حرف'); end if;
  if coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital') not in ('hospital','bloodbank','center') then return jsonb_build_object('ok', false, 'error', 'نوع المنشأة غير معروف'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;

  select * into h from public.bd_hospitals where user_id = u.id;
  if h.user_id is null then return jsonb_build_object('ok', false, 'error', 'حساب المستشفى مش موجود'); end if;
  v_org := coalesce(nullif(trim(coalesce(p_org,'')),''), h.org_name);
  v_lic := nullif(trim(coalesce(p_license,'')),'');
  /* الهوية اتغيرت؟ (اسم مختلف أو رقم ترخيص مختلف) — التوثيق بيتشال لحد مراجعة الإدارة */
  v_reverify := coalesce(h.verified, false) and (
      lower(trim(v_org)) is distinct from lower(trim(coalesce(h.org_name,'')))
      or coalesce(v_lic,'') is distinct from coalesce(h.license_no,''));

  update public.bd_users set name = coalesce(nullif(trim(p_org),''), name) where id = u.id returning * into u;
  update public.bd_hospitals set org_name = v_org,
    kind = coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital'), governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), address = coalesce(nullif(trim(p_address),''), address),
    contact_phone = v_contact, license_no = v_lic,
    verified = case when v_reverify then false else verified end,
    verified_at = case when v_reverify then null else verified_at end
   where user_id = u.id;
  /* الطلبات المفتوحة بتاخد نفس بيانات التواصل الجديدة، عشان المتبرع مايتصلش برقم قديم غلط */
  update public.bd_requests r set
    contact_phone = v_contact,
    address = coalesce(nullif(trim(p_address),''), r.address),
    area = coalesce(nullif(trim(coalesce(p_area,'')),''), r.area),
    governorate = trim(p_gov),
    hospital_name = v_org
   where r.hospital_id = u.id and r.status = 'open';
  select * into u from public.bd_users where id = u.id;
  return jsonb_build_object('ok', true, 'user', public.bd_hospital_json(u), 'reverify', v_reverify);
end $function$;

-- تنظيف أي صفوف قديمة بنوع فاضي أو غير معروف (كانت ممكن تتكتب قبل التحقق)
update public.bd_hospitals set kind = 'hospital'
 where kind is null or kind not in ('hospital','bloodbank','center');

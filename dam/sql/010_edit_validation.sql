-- دم — تحقق من المحافظة في تعديل البيانات (٢٠٢٦-١٢-٢٦، جولة ٧٧)
-- المشكلة: في «تعديل بياناتي» للمتبرع و«بيانات المستشفى»، لو المستخدم رجّع قائمة المحافظة
--   لـ «اختار المحافظة» وحفظ، الدالة كانت بتحفظ نص فاضي (governorate = '').
--   النتيجة: البروفايل بيظهر «— مدينة نصر»، والمطابقة بالمحافظة بتتكسر، والإشعارات بتضيع.
-- الحل: الدالتين بيرفضوا المحافظة الفاضية (زي ما التسجيل بيرفضها)، والواجهة بتوقف الحفظ قبل النداء.

CREATE OR REPLACE FUNCTION public.bd_update_donor(p_token text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_age int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  v_age := case when p_birth_year is null then null else extract(year from public.bd_today())::int - p_birth_year end;
  if v_age is not null and (v_age < 18 or v_age > 65) then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح من ١٨ لـ ٦٥ سنة'); end if;
  if p_weight is not null and p_weight < 50 then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح للوزن ٥٠ كيلو أو أكتر'); end if;
  if p_last_donation is not null and p_last_donation > public.bd_today() then
    return jsonb_build_object('ok', false, 'error', 'تاريخ آخر تبرع مينفعش يكون في المستقبل'); end if;
  update public.bd_users set name = coalesce(nullif(left(trim(p_name),60),''), name) where id = u.id returning * into u;
  update public.bd_donors set blood_type = p_blood, governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), birth_year = p_birth_year, weight = p_weight,
    last_donation = p_last_donation, notes = nullif(trim(coalesce(p_notes,'')),''), updated_at = now()
   where user_id = u.id;
  return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_update_hospital(p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_contact text;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  update public.bd_users set name = coalesce(nullif(trim(p_org),''), name) where id = u.id returning * into u;
  update public.bd_hospitals set org_name = coalesce(nullif(trim(p_org),''), org_name),
    kind = nullif(trim(coalesce(p_kind,'')),''), governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), address = coalesce(nullif(trim(p_address),''), address),
    contact_phone = v_contact, license_no = nullif(trim(coalesce(p_license,'')),'')
   where user_id = u.id;
  /* الطلبات المفتوحة بتاخد نفس بيانات التواصل الجديدة، عشان المتبرع مايتصلش برقم قديم غلط */
  update public.bd_requests r set
    contact_phone = v_contact,
    address = coalesce(nullif(trim(p_address),''), r.address),
    area = coalesce(nullif(trim(coalesce(p_area,'')),''), r.area),
    governorate = trim(p_gov),
    hospital_name = coalesce(nullif(trim(coalesce(p_org,'')),''), r.hospital_name)
   where r.hospital_id = u.id and r.status = 'open';
  return jsonb_build_object('ok', true, 'user', public.bd_hospital_json(u));
end $function$;

-- 025: حدود أطوال النصوص على السيرفر (زي ما هي على الواجهة)
--
-- المشكلة: الواجهة بتحط maxlength على كل الخانات (اسم ٦٠، عنوان ٢٠٠، ترخيص ٤٠...)،
-- لكن السيرفر كان بيقبل أي طول. أي نداء مباشر كان يقدر يخزّن اسم مستشفى بطول ٥٠٠٠
-- حرف، وده بيكسر شكل الكروت وجداول الأدمن وبيضخّم الـpayload لكل المستخدمين.
--
-- الحل: نفس الحدود مفروضة على السيرفر برسالة عربية واضحة لكل خانة.


create or replace function public.bd_register_donor(p_phone text, p_password text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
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
end 
$function$;

create or replace function public.bd_update_donor(p_token text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; v_age int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_name,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'الاسم أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_notes,'')) > 500 then return jsonb_build_object('ok', false, 'error', 'الملاحظات أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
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
    last_donation = p_last_donation, notes = case when p_notes is null then notes else nullif(trim(p_notes),'') end, updated_at = now()
   where user_id = u.id;
  return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u));
end 
$function$;

create or replace function public.bd_register_hospital(p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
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
end 
$function$;

create or replace function public.bd_update_hospital(p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; v_contact text;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_org,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_license,'')) > 40 then return jsonb_build_object('ok', false, 'error', 'رقم الترخيص أطول من 40 حرف'); end if;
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
end 
$function$;

create or replace function public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem uuid default null)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; h public.bd_hospitals; r public.bd_requests; v_contact text;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  /* نفس المفتاح اتبعت قبل كده: نرجّع نفس الطلب بدل ما نعمل واحد جديد */
  if p_idem is not null then
    select * into r from public.bd_requests where hospital_id = u.id and idem_key = p_idem;
    if r.id is not null then
      return jsonb_build_object('ok', true, 'existing', true,
        'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
    end if;
  end if;
  select * into h from public.bd_hospitals where user_id = u.id;
  if not h.verified then
    return jsonb_build_object('ok', false, 'error', 'حساب المستشفى لسه مستني تفعيل من الإدارة، مش هينفع تنشر طلب قبل كده'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(p_units,0) < 1 or p_units > 20 then return jsonb_build_object('ok', false, 'error', 'عدد الأكياس من ١ لـ ٢٠'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب عنوان المستشفى'); end if;
  if not public.bd_gov_ok(coalesce(nullif(trim(coalesce(p_gov,'')),''), h.governorate)) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_patient,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المريض أطول من 60 حرف'); end if;
  if length(coalesce(p_hospital_name,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_note,'')) > 500 then
    return jsonb_build_object('ok', false, 'error', 'الملاحظات أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  if coalesce(p_urgency,'normal') not in ('normal','urgent','critical') then p_urgency := 'normal'; end if;
  begin
    insert into public.bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area, address, contact_phone, note, urgency, idem_key)
    values (u.id, p_blood, p_units, nullif(trim(coalesce(p_patient,'')),''),
            coalesce(nullif(trim(coalesce(p_hospital_name,'')),''), h.org_name),
            coalesce(nullif(trim(coalesce(p_gov,'')),''), h.governorate),
            nullif(trim(coalesce(p_area,'')),''), trim(p_address),
            v_contact, nullif(trim(coalesce(p_note,'')),''), p_urgency, p_idem)
    returning * into r;
  exception when unique_violation then
    /* اتنين نداءات بنفس المفتاح في نفس اللحظة: اللي خسر السباق يرجع طلب اللي كسب */
    select * into r from public.bd_requests where hospital_id = u.id and idem_key = p_idem;
    if r.id is null then return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني'); end if;
    return jsonb_build_object('ok', true, 'existing', true,
      'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
  end;
  /* إشعار: نفس المحافظة أولاً، وبعدين الأقرب للتبرع، بحد أقصى ٥٠ متبرع */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select x.user_id, 'new_request',
         'طلب دم ' || r.blood_type || ' في ' || r.governorate,
         r.hospital_name || ' محتاجة ' || public.bd_units_text(r.units) ||
           coalesce(' — ' || nullif(r.area, ''), ''),
         r.id
    from (
      select dd.user_id
        from public.bd_donors dd
        join public.bd_users du on du.id = dd.user_id
       where du.is_active
         and public.bd_can_give_to(dd.blood_type, r.blood_type)
       order by (dd.governorate = r.governorate) desc,
                (coalesce(public.bd_days_since_donation(dd.last_donation), 9999) >= 90) desc,
                dd.last_donation asc nulls first,
                dd.user_id
       limit 50
    ) x;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, 0));
end 
$function$;

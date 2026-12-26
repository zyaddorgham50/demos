-- دم — تنظيم إشعارات الطلب الجديد (٢٠٢٦-١٢-٢٦، جولة ٦٦)
-- قرار زياد (عن طريق main): إشعار لمتبرعي نفس محافظة الطلب الأول، بحد أقصى ٥٠ إشعار للطلب،
-- ولو مفيش ٥٠ في المحافظة يكمّل من باقي المتبرعين بنفس الفصيلة لحد ٥٠،
-- والباقي يعتمد على «الطلبات المتوافقة مع فصيلتك» في الرئيسية (bd_matching_requests) — مفيش تغيير فيها.
--
-- الترتيب داخل الـ٥٠: نفس المحافظة أولاً، وبعدين اللي يقدر يتبرع دلوقتي (فاضل ٩٠ يوم أو أكتر)،
-- وبعدين الأطول من آخر تبرع. لو لسه في تعادل، ترتيب ثابت بالـid عشان النتيجة تبقى قابلة للتكرار.

begin;

create or replace function public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare u public.bd_users; h public.bd_hospitals; r public.bd_requests; v_contact text;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  select * into h from public.bd_hospitals where user_id = u.id;
  if not h.verified then
    return jsonb_build_object('ok', false, 'error', 'حساب المستشفى لسه مستني تفعيل من الإدارة، مش هينفع تنشر طلب قبل كده'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(p_units,0) < 1 or p_units > 20 then return jsonb_build_object('ok', false, 'error', 'عدد الأكياس من ١ لـ ٢٠'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب عنوان المستشفى'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  if coalesce(p_urgency,'normal') not in ('normal','urgent','critical') then p_urgency := 'normal'; end if;
  insert into public.bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area, address, contact_phone, note, urgency)
  values (u.id, p_blood, p_units, nullif(trim(coalesce(p_patient,'')),''),
          coalesce(nullif(trim(coalesce(p_hospital_name,'')),''), h.org_name),
          coalesce(nullif(trim(coalesce(p_gov,'')),''), h.governorate),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address),
          v_contact, nullif(trim(coalesce(p_note,'')),''), p_urgency)
  returning * into r;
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
end $$;

commit;

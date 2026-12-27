-- 035: تغيير اسم المستشفى أو الترخيص بيرجّع الحساب للمراجعة
--
-- المشكلة: التوثيق في «دم» معناه إن الإدارة راجعت هوية المستشفى. بس bd_update_hospital
-- كانت بتسمح للمستشفى الموثّقة إنها تغيّر اسمها (أو رقم ترخيصها) من غير ما التوثيق يتأثر،
-- وطلباتها المفتوحة بتاخد الاسم الجديد على طول. يعني حساب موثّق كان يقدر يغيّر اسمه لاسم
-- مستشفى كبيرة معروفة ويفضل عليه شارة «حساب موثّق» — والمتبرع يدّي رقمه لاسم مش صاحبه.
--
-- الحل: أي تغيير في الاسم أو رقم الترخيص بيرجّع الحساب لـ«مستني تفعيل» (verified=false)
-- لحد ما الإدارة تراجعه تاني، وطلباته المفتوحة بتختفي من القايمة لحد ما يتوثّق.
-- تغيير العنوان/المنطقة/رقم التواصل مش بيلغي التوثيق (مش بيغيّر الهوية).

create or replace function public.bd_update_hospital(p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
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
    kind = nullif(trim(coalesce(p_kind,'')),''), governorate = trim(p_gov),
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

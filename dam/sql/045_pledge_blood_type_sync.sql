-- 045: الاستعداد المسجل بيخزّن فصيلة المتبرع وقت ما سجل. لما المتبرع يصحح فصيلته
-- من «حسابي»، المستشفى كانت تفضل شايفة الفصيلة القديمة في قايمة المتبرعين — يعني
-- معلومة طبية غلط قدام المستشفى. بنزامن الفصيلة في الاستعدادات مع أي تعديل.
-- (التوقيع زي ما هو، فـcreate or replace بيستبدل ومبيعملش نسخة زيادة.)

create or replace function public.bd_update_donor(p_token text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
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
  if p_weight is not null and (p_weight < 50 or p_weight > 300) then
    return jsonb_build_object('ok', false, 'error', 'الوزن لازم يكون بين ٥٠ و٣٠٠ كيلو'); end if;
  if p_last_donation is not null and p_last_donation > public.bd_today() then
    return jsonb_build_object('ok', false, 'error', 'تاريخ آخر تبرع مينفعش يكون في المستقبل'); end if;
  update public.bd_users set name = coalesce(nullif(left(trim(p_name),60),''), name) where id = u.id returning * into u;
  update public.bd_donors set blood_type = p_blood, governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), birth_year = p_birth_year, weight = p_weight,
    last_donation = p_last_donation, notes = case when p_notes is null then notes else nullif(trim(p_notes),'') end, updated_at = now()
   where user_id = u.id;
  /* الفصيلة الجديدة تروح للاستعدادات اللي مسجلها، عشان المستشفى متشوفش فصيلة قديمة */
  update public.bd_pledges set blood_type = p_blood
   where donor_id = u.id and blood_type is distinct from p_blood;
  return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u));
end $$;

-- دم — ترقيم نتائج لوحة الأدمن (٢٠٢٦-١٢-٢٦، جولة ٦٧)
-- المشكلة المقيسة: لوحة الأدمن كانت بترجّع كل الصفوف من غير حد.
--   ٣٠٠١ متبرع  -> ٩٠٢ms و٩٥٥ كيلوبايت في رد واحد
--   ١٥٠٠ طلب     -> ١٧٧ms و٦٤٧ كيلوبايت
-- الحل: كل قائمة بترجّع أحدث p_limit (افتراضي ٢٠٠، أقصى ٥٠٠) + العدد الكلي (total) + المعروض (shown)
-- عشان الصفحة تقول للمستخدم «بتشوف أحدث ٢٠٠ من ٣٠٠١ — استخدم البحث».
-- البحث (p_q) بيدور في كل الصفوف مش في المعروض بس.

begin;

drop function if exists public.bd_admin_donors(text, text);
create function public.bd_admin_donors(p_code text, p_q text default null, p_limit integer default 200)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare out jsonb; v_total bigint; v_lim int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  select count(*) into v_total
    from public.bd_users u join public.bd_donors d on d.user_id = u.id
   where p_q is null or p_q = '' or u.name ilike '%'||p_q||'%' or u.phone like '%'||p_q||'%' or d.blood_type = p_q;
  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into out from (
    select u.created_at, jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone, 'blood_type', d.blood_type,
        'governorate', d.governorate, 'area', d.area, 'birth_year', d.birth_year, 'weight', d.weight,
        'last_donation', d.last_donation, 'created_at', u.created_at, 'is_active', u.is_active,
        'pledges', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j
      from public.bd_users u join public.bd_donors d on d.user_id = u.id
     where p_q is null or p_q = '' or u.name ilike '%'||p_q||'%' or u.phone like '%'||p_q||'%' or d.blood_type = p_q
     order by u.created_at desc
     limit v_lim
  ) x;
  return jsonb_build_object('ok', true, 'donors', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $$;

drop function if exists public.bd_admin_hospitals(text, text);
create function public.bd_admin_hospitals(p_code text, p_q text default null, p_limit integer default 200)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare out jsonb; v_total bigint; v_lim int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  select count(*) into v_total
    from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
   where p_q is null or p_q = '' or h.org_name ilike '%'||p_q||'%' or u.phone like '%'||p_q||'%' or h.governorate ilike '%'||p_q||'%';
  select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc), '[]'::jsonb) into out from (
    select h.verified, u.created_at, jsonb_build_object(
        'id', u.id, 'org_name', h.org_name, 'kind', h.kind, 'phone', u.phone,
        'governorate', h.governorate, 'area', h.area, 'address', h.address,
        'contact_phone', h.contact_phone, 'license_no', h.license_no,
        'verified', h.verified, 'verified_at', h.verified_at, 'is_active', u.is_active, 'created_at', u.created_at,
        'requests', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j
      from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where p_q is null or p_q = '' or h.org_name ilike '%'||p_q||'%' or u.phone like '%'||p_q||'%' or h.governorate ilike '%'||p_q||'%'
     order by h.verified, u.created_at desc
     limit v_lim
  ) x;
  return jsonb_build_object('ok', true, 'hospitals', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $$;

drop function if exists public.bd_admin_requests(text, text);
create function public.bd_admin_requests(p_code text, p_q text default null, p_limit integer default 200)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare out jsonb; v_total bigint; v_lim int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  select count(*) into v_total
    from public.bd_requests r
   where p_q is null or p_q = '' or r.hospital_name ilike '%'||p_q||'%' or r.governorate ilike '%'||p_q||'%' or r.blood_type = p_q;
  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into out from (
    select r.created_at, jsonb_build_object(
        'id', r.id, 'blood_type', r.blood_type, 'units', r.units, 'hospital_name', r.hospital_name,
        'governorate', r.governorate, 'area', r.area, 'address', r.address,
        'contact_phone', r.contact_phone, 'note', r.note, 'urgency', r.urgency, 'status', r.status,
        'created_at', r.created_at, 'patient_name', r.patient_name,
        'pledges', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),
        'hospital_verified', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j
      from public.bd_requests r
     where p_q is null or p_q = '' or r.hospital_name ilike '%'||p_q||'%' or r.governorate ilike '%'||p_q||'%' or r.blood_type = p_q
     order by r.created_at desc
     limit v_lim
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $$;

commit;

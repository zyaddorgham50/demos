-- 030: بحث لوحة الأدمن — أرقام موحّدة، فصيلة مش حساسة لحالة الحرف، وكلمة بكلمة
--
-- العيوب اللي كانت موجودة في الثلاث دوال (bd_admin_donors / _hospitals / _requests):
--   * الأرقام العربي-هندية (٠١٢٣…) مش بتتحول: الأدمن بيكتب «٠١٠٣» أو يلصق رقم من
--     شاشة بتعرض أرقام عربية، البحث يرجّع صفر نتائج.
--   * الفصيلة بتتقارن بـ = بالظبط: «o+» بحرف صغير أو بمسافة «O +» مش بتلاقي «O+».
--   * البحث كلمة واحدة بس: «متبرع تجربة» لازم يكونوا ملزوقين بنفس الترتيب، وأي
--     مسافة زيادة أو ترتيب مختلف بيرجّع صفر.
--   * بحث المتبرعين مكانش بيدور في المحافظة/المنطقة خالص.
--   * أي خانة فاضية (NULL) كانت بتخلّي الصف يعدّي البحث حتى لو مش مطابق
--     (NULL في «المنطقة» مثلًا) — عشان كده كل المقارنات بقت على coalesce(col,'').
--
-- الحل: دالة مساعدة bd_q_tokens بترجّع كلمات البحث بعد تحويل الأرقام وتصغير الحروف،
-- وكل دالة بترجّع الصفوف اللي كل كلمة فيها بتلاقي حاجة (اسم/مكان/فصيلة/رقم).
-- الأرقام بتتقارن بأرقام الموبايل لوحدها عشان «0100 009» يلاقي «01000090001».

create or replace function public.bd_q_tokens(p text)
 returns text[]
 language sql
 immutable
as $function$
  select coalesce(array_agg(t), '{}'::text[])
    from unnest(string_to_array(
           regexp_replace(
             lower(translate(trim(coalesce(p, '')), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')),
             '\s+', ' ', 'g'), ' ')) t
   where t <> '';
$function$;

revoke all on function public.bd_q_tokens(text) from public, anon, authenticated;

create or replace function public.bd_admin_donors(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_users u join public.bd_donors d on d.user_id = u.id
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(u.name,'') ilike '%'||t||'%'
                    or coalesce(d.governorate,'') ilike '%'||t||'%'
                    or coalesce(d.area,'') ilike '%'||t||'%'
                    or coalesce(d.blood_type,'') ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone, 'blood_type', d.blood_type,
        'governorate', d.governorate, 'area', d.area, 'birth_year', d.birth_year, 'weight', d.weight,
        'last_donation', d.last_donation, 'created_at', u.created_at, 'is_active', u.is_active,
        'pledges', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j
      from public.bd_users u join public.bd_donors d on d.user_id = u.id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(u.name,'') ilike '%'||t||'%'
                      or coalesce(d.governorate,'') ilike '%'||t||'%'
                      or coalesce(d.area,'') ilike '%'||t||'%'
                      or coalesce(d.blood_type,'') ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')))
     order by u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'donors', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

create or replace function public.bd_admin_hospitals(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(h.org_name,'') ilike '%'||t||'%'
                    or coalesce(h.governorate,'') ilike '%'||t||'%'
                    or coalesce(h.area,'') ilike '%'||t||'%'
                    or coalesce(h.license_no,'') ilike '%'||t||'%'
                    or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))));
  select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select h.verified, u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'org_name', h.org_name, 'kind', h.kind, 'phone', u.phone,
        'governorate', h.governorate, 'area', h.area, 'address', h.address,
        'contact_phone', h.contact_phone, 'license_no', h.license_no,
        'verified', h.verified, 'verified_at', h.verified_at, 'is_active', u.is_active, 'created_at', u.created_at,
        'requests', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j
      from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(h.org_name,'') ilike '%'||t||'%'
                      or coalesce(h.governorate,'') ilike '%'||t||'%'
                      or coalesce(h.area,'') ilike '%'||t||'%'
                      or coalesce(h.license_no,'') ilike '%'||t||'%'
                      or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))))
     order by h.verified, u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'hospitals', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

create or replace function public.bd_admin_requests(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_requests r
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(r.hospital_name,'') ilike '%'||t||'%'
                    or coalesce(r.governorate,'') ilike '%'||t||'%'
                    or coalesce(r.area,'') ilike '%'||t||'%'
                    or coalesce(r.blood_type,'') ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select r.created_at, r.id, jsonb_build_object(
        'id', r.id, 'blood_type', r.blood_type, 'units', r.units, 'hospital_name', r.hospital_name,
        'governorate', r.governorate, 'area', r.area, 'address', r.address,
        'contact_phone', r.contact_phone, 'note', r.note, 'urgency', r.urgency, 'status', r.status,
        'created_at', r.created_at, 'patient_name', r.patient_name,
        'pledges', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),
        'hospital_verified', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j
      from public.bd_requests r
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(r.hospital_name,'') ilike '%'||t||'%'
                      or coalesce(r.governorate,'') ilike '%'||t||'%'
                      or coalesce(r.area,'') ilike '%'||t||'%'
                      or coalesce(r.blood_type,'') ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')))
     order by r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

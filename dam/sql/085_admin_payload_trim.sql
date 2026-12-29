/* ٠٨٥ — لوحة الإدارة: شيل حقول مش بتتعرض في أي مكان (address/contact_phone/verified_at للمستشفيات، birth_year/weight للمتبرعين، patient_name للطلبات). */
begin;

CREATE OR REPLACE FUNCTION public.bd_admin_hospitals(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
            where not (public.bd_norm_ar(coalesce(h.org_name,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(h.governorate,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(h.area,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(h.license_no,'')) ilike '%'||t||'%'
                    or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))));
  select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select h.verified, u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'org_name', h.org_name, 'kind', h.kind, 'phone', u.phone,
        'governorate', h.governorate, 'area', h.area, 'license_no', h.license_no,
        'verified', h.verified, 'is_active', u.is_active, 'created_at', u.created_at,
        'requests', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j
      from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (public.bd_norm_ar(coalesce(h.org_name,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(h.governorate,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(h.area,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(h.license_no,'')) ilike '%'||t||'%'
                      or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))))
     order by h.verified, u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'hospitals', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_donors(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
            where not (public.bd_norm_ar(coalesce(u.name,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(d.governorate,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(d.area,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(d.blood_type,'')) ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone, 'blood_type', d.blood_type,
        'governorate', d.governorate, 'area', d.area,
        'last_donation', d.last_donation, 'created_at', u.created_at, 'is_active', u.is_active,
        'pledges', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j
      from public.bd_users u join public.bd_donors d on d.user_id = u.id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (public.bd_norm_ar(coalesce(u.name,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(d.governorate,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(d.area,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(d.blood_type,'')) ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')))
     order by u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'donors', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_requests(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
            where not (public.bd_norm_ar(coalesce(r.hospital_name,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(r.governorate,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(r.area,'')) ilike '%'||t||'%'
                    or public.bd_norm_ar(coalesce(r.blood_type,'')) ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select r.created_at, r.id, jsonb_build_object(
        'id', r.id, 'blood_type', r.blood_type, 'units', r.units, 'hospital_name', r.hospital_name,
        'governorate', r.governorate, 'area', r.area, 'address', r.address,
        'contact_phone', r.contact_phone, 'note', r.note, 'urgency', r.urgency, 'status', r.status,
        'created_at', r.created_at,
        'pledges', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),
        'hospital_verified', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j
      from public.bd_requests r
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (public.bd_norm_ar(coalesce(r.hospital_name,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(r.governorate,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(r.area,'')) ilike '%'||t||'%'
                      or public.bd_norm_ar(coalesce(r.blood_type,'')) ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')))
     order by r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

grant execute on function public.bd_admin_hospitals(text, text, integer, integer) to anon, authenticated;
grant execute on function public.bd_admin_donors(text, text, integer, integer) to anon, authenticated;
grant execute on function public.bd_admin_requests(text, text, integer, integer) to anon, authenticated;

commit;

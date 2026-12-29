/* ٠٩٢ — بحث لوحة الإدارة (المستشفيات والمتبرعين): شيل التطبيع من جوه الصف
   نفس مشكلة بحث الطلبات (جولة ٢٨١): bd_norm_ar (regex + translate) على كل عمود
   لكل صف، واختبار «أرقام» لكل صف، ومرتين (عدّ + صفحة).
   الحل: أعمدة محسوبة مخزّنة للقيم المطبَّعة، وشروط البحث بتتبني مرة واحدة لكل
   كلمة بدل مرة لكل صف. النتيجة زي ما هي بالحرف — اتقارنت على استعلامات مختلفة. */
begin;

alter table public.bd_hospitals add column if not exists org_norm text
  generated always as (public.bd_norm_ar(coalesce(org_name, ''))) stored;
alter table public.bd_hospitals add column if not exists gov_norm text
  generated always as (public.bd_norm_ar(coalesce(governorate, ''))) stored;
alter table public.bd_hospitals add column if not exists area_norm text
  generated always as (public.bd_norm_ar(coalesce(area, ''))) stored;
alter table public.bd_hospitals add column if not exists license_norm text
  generated always as (public.bd_norm_ar(coalesce(license_no, ''))) stored;

alter table public.bd_users add column if not exists name_norm text
  generated always as (public.bd_norm_ar(coalesce(name, ''))) stored;
alter table public.bd_donors add column if not exists gov_norm text
  generated always as (public.bd_norm_ar(coalesce(governorate, ''))) stored;
alter table public.bd_donors add column if not exists area_norm text
  generated always as (public.bd_norm_ar(coalesce(area, ''))) stored;

CREATE OR REPLACE FUNCTION public.bd_admin_hospitals(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
        v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    v_exact := v_exact || format(' and (h.org_norm like %L or h.gov_norm like %L or h.area_norm like %L or h.license_norm like %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', '%' || t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or coalesce(u.phone,'''') like %L or coalesce(h.contact_phone,'''') like %L',
                                   '%' || t || '%', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id where true' || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select h.verified, u.created_at, u.id, jsonb_build_object('
       || '''id'', u.id, ''org_name'', h.org_name, ''kind'', h.kind, ''phone'', u.phone,'
       || '''governorate'', h.governorate, ''area'', h.area, ''license_no'', h.license_no,'
       || '''verified'', h.verified, ''is_active'', u.is_active, ''created_at'', u.created_at,'
       || '''requests'', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j'
       || ' from public.bd_hospitals h join public.bd_users u on u.id = h.user_id where true' || v_exact
       || ' order by h.verified, u.created_at desc, u.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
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
        v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    v_exact := v_exact || format(' and (u.name_norm like %L or d.gov_norm like %L or d.area_norm like %L or lower(coalesce(d.blood_type,'''')) ilike %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or coalesce(u.phone,'''') like %L', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where true' || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select u.created_at, u.id, jsonb_build_object('
       || '''id'', u.id, ''name'', u.name, ''phone'', u.phone, ''blood_type'', d.blood_type,'
       || '''governorate'', d.governorate, ''area'', d.area,'
       || '''last_donation'', d.last_donation, ''created_at'', u.created_at, ''is_active'', u.is_active,'
       || '''pledges'', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j'
       || ' from public.bd_users u join public.bd_donors d on d.user_id = u.id where true' || v_exact
       || ' order by u.created_at desc, u.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
  return jsonb_build_object('ok', true, 'donors', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

commit;

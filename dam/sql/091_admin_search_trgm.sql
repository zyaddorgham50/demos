/* ٠٩١ — بحث لوحة الإدارة: من ٣٫٥ ثانية لمللي
   بحث الطلبات في اللوحة كان بيعمل bd_norm_ar (regex + translate) على ٤ أعمدة لكل
   صف في كل استعلام، وكمان regex «هل الكلمة أرقام؟» لكل صف — ومرة للعدّ ومرة
   للصفحة. النتيجة: ٣٤٩١ مللي على ٤٠ ألف طلب.
   الحل:
   ١) أعمدة محسوبة مخزّنة: اسم/محافظة/منطقة مطبَّعين + عمود مجمّع (search_norm)
      عليه فهرس trigram. الشرط على العمود المجمّع شرط «لازم» (أي تطابق بالشروط
      القديمة معناه إن الكلمة موجودة فيه)، فبيتنفّذ الأول بالفهرس.
   ٢) الشروط القديمة بتتأكد على الصفوف اللي بتفضل، لكن من الأعمدة المخزّنة، وبشروط
      بتتبني مرة واحدة لكل كلمة بدل ما تتحسب لكل صف.
   مفيش تغيير في النتيجة — اتأكدنا بمقارنة رد الدالة على ٨ استعلامات مختلفة.
   وكمان فهرس على الترتيب (created_at desc, id desc) عشان القايمة من غير بحث. */
begin;

create extension if not exists pg_trgm with schema extensions;

alter table public.bd_requests add column if not exists name_norm text
  generated always as (public.bd_norm_ar(coalesce(hospital_name, ''))) stored;
alter table public.bd_requests add column if not exists gov_norm text
  generated always as (public.bd_norm_ar(coalesce(governorate, ''))) stored;
alter table public.bd_requests add column if not exists area_norm text
  generated always as (public.bd_norm_ar(coalesce(area, ''))) stored;
alter table public.bd_requests add column if not exists search_norm text
  generated always as (
    public.bd_norm_ar(coalesce(hospital_name, '')) || ' ' ||
    public.bd_norm_ar(coalesce(governorate, '')) || ' ' ||
    public.bd_norm_ar(coalesce(area, '')) || ' ' ||
    lower(coalesce(blood_type, '')) || ' ' ||
    coalesce(contact_phone, '')
  ) stored;

create index if not exists bd_requests_search_trgm_idx
  on public.bd_requests using gin (search_norm extensions.gin_trgm_ops);
create index if not exists bd_requests_created_idx
  on public.bd_requests (created_at desc, id desc);

CREATE OR REPLACE FUNCTION public.bd_admin_requests(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
        v_blob text := ''; v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    /* شرط «لازم» على العمود المجمّع: بيتنفّذ بفهرس trigram */
    v_blob := v_blob || format(' and r.search_norm like %L', '%' || t || '%');
    /* ونفس شروط البحث القديمة بالحرف (كل كلمة تلاقي مكان في أي عمود).
       شرط «أرقام» بيتقرر مرة واحدة للكلمة، مش لكل صف. */
    v_exact := v_exact || format(' and (r.name_norm like %L or r.gov_norm like %L'
                                 || ' or r.area_norm like %L or r.blood_type ilike %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or r.contact_phone like %L', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_requests r where true' || v_blob || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select r.created_at, r.id, jsonb_build_object('
       || '''id'', r.id, ''blood_type'', r.blood_type, ''units'', r.units, ''hospital_name'', r.hospital_name,'
       || '''governorate'', r.governorate, ''area'', r.area, ''address'', r.address,'
       || '''contact_phone'', r.contact_phone, ''note'', r.note, ''urgency'', r.urgency, ''status'', r.status,'
       || '''created_at'', r.created_at,'
       || '''pledges'', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),'
       || '''hospital_verified'', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j'
       || ' from public.bd_requests r where true' || v_blob || v_exact
       || ' order by r.created_at desc, r.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

commit;

-- 022: قايمة المتبرعين في الطلب — حد أقصى + إجمالي
--
-- المشكلة: bd_request_pledges كان بيرجّع كل الاستعدادات على الطلب من غير حد. طلب
-- ينتشر على واتساب ممكن يجمع مئات الصفوف، والشيت على الموبايل بيحمّل كل حاجة مرة واحدة.
--
-- الحل: بيرجّع أحدث ٢٠٠ استعداد (قابل للتغيير لحد ٥٠٠) مع 'total' و'shown'،
-- والواجهة بتقول للمستشفى لو فيه استعدادات أقدم مش ظاهرة.

-- النسخة القديمة (بارامترين) لازم تتشال، وإلا PostgREST مش هيعرف يختار بين النسختين
drop function if exists public.bd_request_pledges(text, uuid);

create or replace function public.bd_request_pledges(p_token text, p_id uuid, p_limit integer default 200)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; r public.bd_requests; out jsonb; v_lim int; v_total int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  perform public.bd_pledges_scrub_maybe();
  select * into r from public.bd_requests where id = p_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  select count(*) into v_total from public.bd_pledges pl where pl.request_id = p_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', t.id, 'name', t.donor_name,
           'phone', case when t.scrubbed_at is null then t.donor_phone end,
           'scrubbed', t.scrubbed_at is not null,
           'blood_type', t.blood_type, 'note', t.note, 'created_at', t.created_at,
           'registered', t.donor_id is not null) order by t.created_at), '[]'::jsonb) into out
    from (select * from public.bd_pledges where request_id = p_id
           order by created_at desc limit v_lim) t;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total,
                            'shown', least(v_total, v_lim), 'limit', v_lim);
end $function$;

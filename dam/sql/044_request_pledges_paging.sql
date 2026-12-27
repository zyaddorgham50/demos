-- 044: قايمة متبرعي الطلب كانت بترجع أول ٢٠٠ استعداد بس من غير ترقيم صفحات،
-- فطلب حرج بياخد أكتر من ٢٠٠ استعداد كان المستشفى بيضيّع الأقدمين (وهما أول ناس
-- سجلت استعداد) من غير أي طريقة يوصلهم. هنا بنزوّد p_offset زي باقي القوايم.

-- مهم: تغيير التوقيع مش بيستبدل الدالة القديمة، بيعمل نسخة زيادة (overload)،
-- وبعدها PostgREST مش بيعرف يختار النسخة الصح ويرجّع PGRST203. لازم نحذف القديمة الأول.
drop function if exists public.bd_request_pledges(text, text, integer);

create or replace function public.bd_request_pledges(p_token text, p_id text, p_limit integer default 200, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; r public.bd_requests; out jsonb; v_lim int; v_off int; v_total int; v_id uuid;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  perform public.bd_pledges_scrub_maybe();
  select * into r from public.bd_requests where id = v_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  select count(*) into v_total from public.bd_pledges pl where pl.request_id = v_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', t.id, 'name', t.donor_name,
           'phone', case when t.scrubbed_at is null then t.donor_phone end,
           'scrubbed', t.scrubbed_at is not null,
           'blood_type', t.blood_type, 'note', t.note, 'created_at', t.created_at,
           'registered', t.donor_id is not null) order by t.created_at desc, t.id desc), '[]'::jsonb) into out
    from (select * from public.bd_pledges where request_id = v_id
           order by created_at desc, id desc limit v_lim offset v_off) t;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total,
                            'shown', least(v_total, v_off + v_lim), 'limit', v_lim, 'offset', v_off);
end $$;

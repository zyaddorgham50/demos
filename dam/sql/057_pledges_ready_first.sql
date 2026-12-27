-- 057: بعد ما الحالة بقت على الكارت (056)، الترتيب لسه بيقدّم الأحدث على الجاهز —
-- فمستشفى مستعجلة تلاقي أول اسم «مش جاهز». الترتيب بقى: متوافق ← جاهز ← الأحدث.
-- (المتبرع المسجل اللي بياناته مش مكتملة بيتعامل كجاهز، لأن مفيش دليل إنه مش جاهز.)
-- 056: المستشفى بتشوف مين سجل استعداد، بس مش عارفة مين *يقدر* يتبرع دلوقتي:
-- متبرع مسجل من ٢٠ يوم، أو وزنه أقل من ٥٠، أو عدّى الـ٦٥ — المستشفى بتكلمه وترجع
-- من غير حاجة. الرد بقى فيه لكل متبرع مسجل: ready / ready_reason / days_left
-- (بدون ما نكشف الوزن أو سنة الميلاد نفسهم — الحقل بيقول جاهز ولا لأ وليه).
-- المتبرعين غير المسجلين (سجلوا كضيف) ready = null.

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
           'registered', t.donor_id is not null,
           'ready', case when t.donor_id is null then null else t.ready_reason is null end,
           'ready_reason', case when t.donor_id is null then null else t.ready_reason end,
           'days_left', case when t.donor_id is null then null else greatest(0, 90 - coalesce(t.days_since, 90)) end
         ) order by t.rank, t.ready_rank, t.created_at desc, t.id desc), '[]'::jsonb) into out
    from (select b.*, case when b.ready_reason is null then 0 else 1 end as ready_rank from (select pl.*,
                 case when public.bd_can_give_to(pl.blood_type, r.blood_type) then 0 else 1 end as rank,
                 public.bd_days_since_donation(dd.last_donation) as days_since,
                 case
                   when dd.user_id is null then null
                   when dd.birth_year is not null and (extract(year from public.bd_today())::int - dd.birth_year < 18
                        or extract(year from public.bd_today())::int - dd.birth_year > 65) then 'age'
                   when dd.weight is not null and dd.weight < 50 then 'weight'
                   when public.bd_days_since_donation(dd.last_donation) is not null
                        and public.bd_days_since_donation(dd.last_donation) < 90 then 'wait'
                   else null end as ready_reason
            from public.bd_pledges pl
            left join public.bd_donors dd on dd.user_id = pl.donor_id
           where pl.request_id = v_id
           order by rank, pl.created_at desc, pl.id desc
           limit v_lim offset v_off) b) t;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total,
                            'request_type', r.blood_type,
                            'shown', least(v_total, v_off + v_lim), 'limit', v_lim, 'offset', v_off);
end $$;

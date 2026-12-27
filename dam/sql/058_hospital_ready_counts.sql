-- 058: «كام واحد جاهز» رقم المستشفى محتاجاه في لمحة، مش بعد ما تفتح القايمة سطر سطر.
-- الحالة كانت محسوبة في مكانين (bd_donor_json و bd_request_pledges) بنفس الشرط مكرر،
-- فأي تعديل في القاعدة الطبية كان لازم يتكرر في كل مكان. بقى فيه دالة واحدة
-- bd_donor_blocked_reason، والقايمة ولوحة المستشفى وكارت الطلب كلهم بيستخدموها.
-- التغيير الظاهر: bd_request_pledges بيرجّع ready_count، و bd_my_requests بيرجّع pledges_ready.

create or replace function public.bd_donor_blocked_reason(p_user_id uuid)
returns text language plpgsql security definer set search_path to 'public','extensions' as $$
declare d public.bd_donors; v_days int; v_age int;
begin
  if p_user_id is null then return null; end if;
  select * into d from public.bd_donors where user_id = p_user_id;
  if d.user_id is null then return null; end if;
  v_days := public.bd_days_since_donation(d.last_donation);
  v_age := case when d.birth_year is null then null
                else extract(year from public.bd_today())::int - d.birth_year end;
  return case
    when v_age is not null and (v_age < 18 or v_age > 65) then 'age'
    when d.weight is not null and d.weight < 50 then 'weight'
    when v_days is not null and v_days < 90 then 'wait'
    else null end;
end $$;
revoke all on function public.bd_donor_blocked_reason(uuid) from public, anon, authenticated;

create or replace function public.bd_request_pledges(p_token text, p_id text, p_limit integer default 200, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; r public.bd_requests; out jsonb; v_lim int; v_off int; v_total int; v_id uuid; v_ready int;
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
  /* «جاهز» = متبرع ليه حساب وبياناته مسموح بيها دلوقتي. الضيف (بدون حساب) مش بنحكم عليه. */
  select count(*) into v_ready from public.bd_pledges pl
   where pl.request_id = v_id and pl.donor_id is not null
     and public.bd_donor_blocked_reason(pl.donor_id) is null;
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
                 public.bd_donor_blocked_reason(pl.donor_id) as ready_reason
            from public.bd_pledges pl
            left join public.bd_donors dd on dd.user_id = pl.donor_id
           where pl.request_id = v_id
           order by rank, pl.created_at desc, pl.id desc
           limit v_lim offset v_off) b) t;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total, 'ready_count', v_ready,
                            'request_type', r.blood_type,
                            'shown', least(v_total, v_off + v_lim), 'limit', v_lim, 'offset', v_off);
end $$;

create or replace function public.bd_my_requests(p_token text, p_limit integer default 30, p_offset integer default 0, p_status text default 'all')
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; out jsonb; v_lim int; v_off int; v_status text;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  /* أي قيمة مش معروفة = كل الطلبات (مش خطأ) */
  v_status := case when p_status in ('open','fulfilled','closed') then p_status else null end;
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false)
             || jsonb_build_object('pledges_ok',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and public.bd_can_give_to(pl.blood_type, r.blood_type)),
                  'pledges_ready',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and pl.donor_id is not null
                      and public.bd_donor_blocked_reason(pl.donor_id) is null)) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id
      from public.bd_requests r
     where r.hospital_id = u.id and (v_status is null or r.status = v_status)
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', (select count(*) from public.bd_requests r
               where r.hospital_id = u.id and (v_status is null or r.status = v_status)),
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $$;

-- نسخة قديمة بثلاث وسائط (قبل فلتر الحالة) — كانت هتفضل overload وتكسر النداء
drop function if exists public.bd_my_requests(text, integer, integer);

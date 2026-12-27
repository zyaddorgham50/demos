-- 051: كارت الطلب في لوحة المستشفى كان بيقول «٢ متبرع سجل» بس. بعد ما بقى مسموح
-- يسجل استعداد أي فصيلة (قرار المنتج، مع تحذير)، الرقم ده مش كفاية عشان المستشفى
-- تقرر — محتاجة تعرف كام واحد فيهم فصيلته تنفع فعلًا.
-- التغيير: bd_my_requests بيرجّع pledges_ok (عدد الاستعدادات المتوافقة) جنب pledges.

create or replace function public.bd_my_requests(p_token text, p_limit integer default 30, p_offset integer default 0)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; out jsonb; v_lim int; v_off int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false)
             || jsonb_build_object('pledges_ok',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and public.bd_can_give_to(pl.blood_type, r.blood_type))) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id
      from public.bd_requests r
     where r.hospital_id = u.id
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', (select count(*) from public.bd_requests r where r.hospital_id = u.id),
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $$;

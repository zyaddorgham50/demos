-- 048: نفس الحقيقة كانت ليها إجابتين. bd_me_json (عن طريق bd_donor_json) بقى يحسب
-- «تقدر تتبرع؟» من التلات قواعد (السن، الوزن، ٩٠ يوم)، لكن bd_matching_requests فضل
-- يحسبها من الـ٩٠ يوم بس — فمتبرع عنده ٧١ سنة كان الرد بيقول can_donate = true في
-- نقطة، وfalse في نقطة تانية. بنخلي الاتنين ياخدوا القيمة من نفس الدالة.

create or replace function public.bd_matching_requests(p_token text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; d public.bd_donors; out jsonb; v_me jsonb;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب متبرع'); end if;
  select * into d from public.bd_donors where user_id = u.id;
  select coalesce(jsonb_agg(x.j order by x.same_gov desc, x.rank, x.created_at desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)) as j,
           (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, r.created_at
      from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by same_gov desc, rank, r.created_at desc limit 60
  ) x;
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $$;

-- 068: قرار زياد (جولة ٢٠٦): الطلب اللي بيترجع مفتوح بعد قفلة يترتب بتاريخ آخر إرجاع
-- بدل تاريخ النشر الأصلي — عشان يظهر فوق في القايمة ويشوفه متبرعين، مش بس اللي
-- وصله إشعار. ومعاه حارس ضد اللعب: الإرجاع بيحرّك الترتيب **مرة واحدة كل ٢٤ ساعة**
-- كحد أقصى، فمستشفى تقفل وتفتح كل شوية ما تقدرش تفضل فوق.
-- وكمان بنعرض للمتبرع إن الطلب «رجع تاني» (بادج) عشان ترتيب تاريخه ما يلخبطش.

alter table public.bd_requests add column if not exists reopened_at timestamptz;

comment on column public.bd_requests.reopened_at is
  'آخر مرة الطلب رجع مفتوح بعد قفلة (بيتحط مرة كل ٢٤ ساعة كحد أقصى، وبيستخدم في ترتيب القايمة)';


CREATE OR REPLACE FUNCTION public.bd_request_json(r bd_requests, p_pledges bigint DEFAULT 0, p_full boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select jsonb_build_object(
    'id', r.id, 'blood_type', r.blood_type, 'units', r.units,
    'hospital_name', r.hospital_name, 'governorate', r.governorate, 'area', r.area,
    'urgency', r.urgency, 'status', r.status, 'created_at', r.created_at,
    'closed_at', r.closed_at, 'reopened_at', r.reopened_at, 'pledges', p_pledges
  ) || case when p_full then jsonb_build_object(
    'patient_name', r.patient_name, 'address', r.address,
    'contact_phone', r.contact_phone, 'note', r.note
  ) else '{}'::jsonb end;
$function$;

CREATE OR REPLACE FUNCTION public.bd_public_requests(p_type text DEFAULT NULL::text, p_gov text DEFAULT NULL::text, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int;
begin
  v_lim := greatest(1, least(coalesce(p_limit, 40), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select count(*) into v_total
    from public.bd_requests r
   where r.status = 'open'
     and r.hospital_id in (select h.user_id from public.bd_hospitals h
                             join public.bd_users hu on hu.id = h.user_id
                            where h.verified and hu.is_active)
     and (p_type is null or p_type = '' or r.blood_type = p_type)
     and (p_gov is null or p_gov = '' or r.governorate = p_gov);
  select coalesce(jsonb_agg(x.j order by x.rank, x.sort_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.created_at, r.id
      from public.bd_requests r
     where r.status = 'open'
       and r.hospital_id in (select h.user_id from public.bd_hospitals h
                               join public.bd_users hu on hu.id = h.user_id
                              where h.verified and hu.is_active)
       and (p_type is null or p_type = '' or r.blood_type = p_type)
       and (p_gov is null or p_gov = '' or r.governorate = p_gov)
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_matching_requests(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; out jsonb; v_me jsonb;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب متبرع'); end if;
  select * into d from public.bd_donors where user_id = u.id;
  select coalesce(jsonb_agg(x.j order by x.same_gov desc, x.rank, x.sort_at desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.created_at
      from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by same_gov desc, rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc limit 60
  ) x;
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_set_status(p_code text, p_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_old text; v_id uuid; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  if p_status not in ('open','fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  if p_status = 'open' and exists (
       select 1 from public.bd_pledges where request_id = v_id and scrubbed_at is not null) then
    return jsonb_build_object('ok', false, 'error', 'أرقام المتبرعين اتمسحت خلاص — مش ممكن إعادة فتح الطلب');
  end if;
  select status into v_old from public.bd_requests where id = v_id;
  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;

  /* نفس اللي بيحصل لما المستشفى تقفل الطلب: المتبرعين اللي سجلوا استعداد لازم يعرفوا */
  if v_old = 'open' and p_status in ('fulfilled','closed') then
    insert into public.bd_notifications(user_id, kind, title, body, request_id)
    select distinct pl.donor_id, 'request_closed',
           case when p_status = 'fulfilled' then 'الطلب اتغطى — شكراً ليك' else 'الطلب اتقفل' end,
           r.hospital_name || ' — طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || '): ' ||
             case when p_status = 'fulfilled'
                  then 'لقينا متبرعين، مش محتاج تروح.'
                  else 'اتقفل، مش محتاج تروح.' end,
           r.id
      from public.bd_pledges pl
      join public.bd_requests r on r.id = pl.request_id
     where pl.request_id = v_id and pl.donor_id is not null;
  elsif v_old <> 'open' and p_status = 'open' then
    /* الترتيب بيتحرّك مع الإرجاع — لكن مرة واحدة كل ٢٤ ساعة كحد أقصى (حارس ضد اللعب) */
    update public.bd_requests
       set reopened_at = now()
     where id = v_id
       and now() - coalesce(reopened_at, created_at) > interval '24 hours';
    v_back := public.bd_notify_request_return(v_id);
  end if;
  return jsonb_build_object('ok', true, 'back', v_back);
end $function$;

grant execute on function public.bd_admin_set_status(text,text,text) to anon, authenticated;
grant execute on function public.bd_public_requests(text,text,integer,integer) to anon, authenticated;
grant execute on function public.bd_matching_requests(text) to anon, authenticated;
revoke execute on function public.bd_notify_request_return(uuid) from public, anon, authenticated;

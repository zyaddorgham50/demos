-- 047: بما إن تسجيل الاستعداد متاح لأي فصيلة (قرار المنتج، مع التحذير)، المستشفى لازم
-- تعرف مين من اللي سجلوا فصيلته متوافقة ومين لأ — وإشعار «فلان سجل استعداد» كان
-- بيقول فصيلة الطلب بس، مش فصيلة المتبرع نفسه.
-- التغيير: بd_request_pledges بيرجّع فصيلة الطلب (request_type)، وإشعار الاستعداد
-- بقى فيه فصيلة المتبرع.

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
                            'request_type', r.blood_type,
                            'shown', least(v_total, v_off + v_lim), 'limit', v_lim, 'offset', v_off);
end $$;

create or replace function public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare u public.bd_users; d public.bd_donors; r public.bd_requests; v_name text; v_phone text;
        v_days int; v_ip text; v_rid uuid; v_age int; v_type text;
begin
  if p_request_id is null or p_request_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_rid := p_request_id::uuid;
  select * into r from public.bd_requests where id = v_rid for update;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'الطلب ده اتقفل'); end if;
  if length(coalesce(p_note,'')) > 500 then
    return jsonb_build_object('ok', false, 'error', 'الملاحظة أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
  if not exists (select 1 from public.bd_users hu join public.bd_hospitals hh on hh.user_id = hu.id
                  where hu.id = r.hospital_id and hu.is_active and hh.verified) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  u := public.bd_auth(p_token);
  if u.id is not null and u.role <> 'donor' then
    return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  if u.id is not null and u.role = 'donor' then
    select * into d from public.bd_donors where user_id = u.id;
    v_age := case when d.birth_year is null then null
                  else extract(year from public.bd_today())::int - d.birth_year end;
    if v_age is not null and (v_age < 18 or v_age > 65) then
      return jsonb_build_object('ok', false, 'blocked', 'age',
        'error', 'القاعدة الطبية: التبرع من ١٨ لـ ٦٥ سنة. بياناتك بتقول سنك ' ||
                 public.bd_ar(v_age::text) || ' سنة — لو سنة الميلاد فيها غلط عدّلها من «حسابي».'); end if;
    if d.weight is not null and d.weight < 50 then
      return jsonb_build_object('ok', false, 'blocked', 'weight',
        'error', 'القاعدة الطبية: لازم وزنك ٥٠ كيلو أو أكتر. حدّث وزنك من «حسابي» لو اتغير.'); end if;
    v_days := public.bd_days_since_donation(d.last_donation);
    if v_days is not null and v_days < 90 then
      return jsonb_build_object('ok', false, 'error', 'لسه فاضل ' || public.bd_ar((90 - v_days)::text) || ' يوم على ما يحق لك تتبرع تاني (٣ شهور بين كل تبرعين)'); end if;
    v_name := left(u.name, 60); v_phone := u.phone; v_type := d.blood_type;
  else
    if coalesce(trim(p_name),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب اسمك'); end if;
    v_phone := public.bd_norm_phone(p_phone);
    if v_phone is null or v_phone !~ '^01[0125][0-9]{8}$' then return jsonb_build_object('ok', false, 'error', 'رقم الموبايل مش مظبوط'); end if;
    v_name := left(trim(p_name), 60);
  end if;
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('pledge:phone:' || v_phone, 5) or public.bd_throttle_over('pledge:ip:' || v_ip, 60) then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير من الرقم ده. استنى شوية وجرب تاني');
  end if;
  perform public.bd_throttle_hit('pledge:phone:' || v_phone, 3600);
  if exists (select 1 from public.bd_pledges where request_id = v_rid and donor_phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص'); end if;
  begin
    insert into public.bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, note)
    values (v_rid, case when u.id is not null and u.role = 'donor' then u.id end, v_name, v_phone,
            v_type, nullif(trim(coalesce(p_note,'')),''));
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص');
  end;
  /* الإشعار بيقول فصيلة المتبرع نفسه، مش فصيلة الطلب بس: المستشفى تعرف على طول
     إذا كانت الفصيلة متوافقة ولا لأ قبل ما تكلم حد */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  values (r.hospital_id, 'pledge',
          v_name || ' سجل استعداد على طلبك',
          'طلب ' || r.blood_type || ' — ' || public.bd_units_text(r.units) ||
            coalesce(' · فصيلة المتبرع ' || nullif(v_type, ''), '') ||
            coalesce(' · ' || nullif(trim(coalesce(p_note, '')), ''), ''),
          r.id);
  return jsonb_build_object('ok', true, 'message', 'وصل للمستشفى. هما هيكلموك على الرقم ' || v_phone);
end $$;

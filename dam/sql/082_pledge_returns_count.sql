/* ٠٨٢ — bd_pledge يرجّع عدد الاستعدادات الجديد في نفس الرد
   السبب: بعد ما المتبرع يدوس «ابعت رقمي للمستشفى»، التطبيق كان بيعمل نداء تاني
   (bd_public_request) عشان يعرف العدد الجديد — ~٤٠٠ مللي زيادة بعد كل استعداد.
   العدد بقى بييجي من نفس المعاملة اللي كتبت الاستعداد، فالنداء التاني مالوش لازمة. */
begin;

create or replace function public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; d public.bd_donors; r public.bd_requests; v_name text; v_phone text;
        v_days int; v_ip text; v_rid uuid; v_age int; v_type text;
        v_claim text; v_count int;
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
  if public.bd_throttle_hit('pledge:phone:' || v_phone, 3600) > 5 then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير من الرقم ده. استنى شوية وجرب تاني');
  end if;
  if public.bd_throttle_hit('pledge:ip:' || v_ip, 3600) > 60 then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
  if exists (select 1 from public.bd_pledges where request_id = v_rid and donor_phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص'); end if;
  v_claim := case when u.id is null then encode(extensions.gen_random_bytes(16), 'hex') end;
  begin
    insert into public.bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, note, claim_hash)
    values (v_rid, case when u.id is not null and u.role = 'donor' then u.id end, v_name, v_phone,
            v_type, nullif(trim(coalesce(p_note,'')),''),
            case when v_claim is null then null else encode(extensions.digest(v_claim, 'sha256'), 'hex') end);
  exception when unique_violation then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص');
  end;
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  values (r.hospital_id, 'pledge',
          v_name || ' سجل استعداد على طلبك',
          'طلب ' || r.blood_type || ' — ' || public.bd_units_text(r.units) ||
            coalesce(' · فصيلة المتبرع ' || nullif(v_type, ''), '') ||
            coalesce(' · ' || nullif(trim(coalesce(p_note, '')), ''), ''),
          r.id);
  select count(*) into v_count from public.bd_pledges where request_id = v_rid;
  return jsonb_build_object('ok', true, 'claim', v_claim, 'pledges', v_count,
    'message', 'وصل للمستشفى. هما هيكلموك على الرقم ' || v_phone);
end $function$;

grant execute on function public.bd_pledge(text, text, text, text, text) to anon, authenticated;

commit;

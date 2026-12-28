-- 075: استعداد الزائر يتّبنى بـ«إثبات» من نفس المتصفح، مش بمطابقة الرقم
--
-- ٠٧٤ ربطت استعداد الزائر بالحساب بمجرد تطابق رقم الموبايل. المشكلة إن الرقم في «دم»
-- مش متأكَّد منه بكود (مفيش SMS)، فأي حد يعمل حساب برقم شخص تاني كان هيتبنّى
-- استعدادات الزائر اللي صاحب الرقم عملها: اسمه، وملاحظته، والمستشفى اللي ساعدها،
-- وحالة الطلب — بيانات شخصية لحد تاني.
--
-- الحل: وقت ما الزائر يسجل استعداد، السيرفر بيعمل «إثبات» عشوائي (claim) ويرجّعه
-- للمتصفح، وبيخزّن هاشه على صف الاستعداد بس. الإثبات ده بيفضل في متصفح صاحب
-- الاستعداد، وبعد الدخول/التسجيل بينادي bd_claim_pledges بيه: الاستعداد بيتربط
-- بالحساب فقط لو الإثبات صح + الرقم بتاع الحساب هو نفسه رقم الاستعداد.
-- يعني: متصفح تاني بيعمل حساب بنفس الرقم ما يشوفش استعدادات حد تاني.
--
-- وبنلغي الربط بالمطابقة في bd_pledge كمان: حد يقدر يسجل استعداد برقم شخص تاني
-- ويخلّي الاستعداد يظهر في حسابه هو (تشويش على بياناته) — الاستعداد بيتربط
-- بالحساب بس لما يكون صاحبه داخل، أو بإثبات المتصفح.

alter table public.bd_pledges add column if not exists claim_hash text;

CREATE OR REPLACE FUNCTION public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; r public.bd_requests; v_name text; v_phone text;
        v_days int; v_ip text; v_rid uuid; v_age int; v_type text;
        v_claim text;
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
  /* الزائر: بنعمل إثبات عشوائي للمتصفح (claim) عشان الاستعداد يتربط بحسابه بعدين
     لو هو نفسه عمل حساب/دخل من نفس المتصفح — مش بمطابقة الرقم (شوف ٠٧٥) */
  v_claim := case when u.id is null then encode(extensions.gen_random_bytes(16), 'hex') end;
  begin
    insert into public.bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, note, claim_hash)
    values (v_rid, case when u.id is not null and u.role = 'donor' then u.id end, v_name, v_phone,
            v_type, nullif(trim(coalesce(p_note,'')),''),
            case when v_claim is null then null else encode(extensions.digest(v_claim, 'sha256'), 'hex') end);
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
  return jsonb_build_object('ok', true, 'claim', v_claim,
    'message', 'وصل للمستشفى. هما هيكلموك على الرقم ' || v_phone);
end $function$;

grant execute on function public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text) to anon, authenticated;

CREATE OR REPLACE FUNCTION public.bd_register_donor(p_phone text, p_password text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_phone text; u public.bd_users; v_token text; v_age int; v_ip text;
begin
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('reg:ip:' || v_ip, 20) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
  perform public.bd_throttle_hit('reg:ip:' || v_ip, 3600);
  v_phone := public.bd_norm_phone(p_phone);
  if coalesce(trim(p_name),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب الاسم'); end if;
  if v_phone is null or v_phone !~ '^01[0125][0-9]{8}$' then return jsonb_build_object('ok', false, 'error', 'رقم الموبايل لازم يبقى ١١ رقم ويبدأ بـ ٠١'); end if;
  if length(coalesce(p_password,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر لازم ٦ حروف أو أرقام على الأقل'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_name,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'الاسم أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_notes,'')) > 500 then return jsonb_build_object('ok', false, 'error', 'الملاحظات أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
  v_age := case when p_birth_year is null then null else extract(year from public.bd_today())::int - p_birth_year end;
  if v_age is not null and (v_age < 18 or v_age > 65) then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح من ١٨ لـ ٦٥ سنة'); end if;
  if p_weight is not null and (p_weight < 50 or p_weight > 300) then
    return jsonb_build_object('ok', false, 'error', 'الوزن لازم يكون بين ٥٠ و٣٠٠ كيلو'); end if;
  if p_last_donation is not null and p_last_donation > public.bd_today() then
    return jsonb_build_object('ok', false, 'error', 'تاريخ آخر تبرع مينفعش يكون في المستقبل'); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    -- نفس الرقم ونفس كلمة السر: ندخّله بدل ما نرفض التسجيل (بتحصل لو ضغط مرتين)
    if u.role = 'donor' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
  end if;
  begin
    insert into public.bd_users(role, phone, pass_hash, name)
    values ('donor', v_phone, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), left(trim(p_name), 60))
    returning * into u;
  exception when unique_violation then
    -- تسجيلين لنفس الرقم في نفس اللحظة: اللي خسر السباق يمشي في نفس المسار الودود
    select * into u from public.bd_users where phone = v_phone;
    if u.id is null then
      return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني');
    end if;
    if u.role = 'donor' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
  end;
  insert into public.bd_donors(user_id, blood_type, governorate, area, birth_year, weight, last_donation, notes)
  values (u.id, p_blood, trim(p_gov), nullif(trim(coalesce(p_area,'')),''), p_birth_year, p_weight, p_last_donation, nullif(trim(coalesce(p_notes,'')),''));
  /* المتبرع الجديد: إشعاره بالطلبات المفتوحة اللي فصيلته تنفع لها */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select u.id, 'new_request',
         'طلب دم ' || r.blood_type || ' في ' || r.governorate,
         r.hospital_name || ' محتاجة ' || public.bd_units_text(r.units) ||
           coalesce(' — ' || nullif(r.area, ''), ''),
         r.id
    from public.bd_requests r
    join public.bd_users hu on hu.id = r.hospital_id
   where r.status = 'open' and hu.is_active
     and public.bd_can_give_to(p_blood, r.blood_type)
   order by r.created_at desc
   limit 5;
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u));
end
$function$;

grant execute on function public.bd_register_donor(text,text,text,text,text,text,integer,integer,date,text) to anon, authenticated;

drop function if exists public.bd_claim_pledges(text, text[]);

CREATE OR REPLACE FUNCTION public.bd_claim_pledges(p_token text, p_claims text[])
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; v_total int := 0; v_n int := 0; v_i int; v_hash text;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  if p_claims is null or array_length(p_claims, 1) is null then
    return jsonb_build_object('ok', true, 'claimed', 0); end if;
  select * into d from public.bd_donors where user_id = u.id;
  /* أقصى عدد: ٢٠ إثبات في النداء الواحد — مفيش داعي أكتر */
  for v_i in 1 .. least(array_length(p_claims, 1), 20) loop
    v_hash := encode(extensions.digest(p_claims[v_i], 'sha256'), 'hex');
    update public.bd_pledges pl
       set donor_id = u.id, blood_type = coalesce(pl.blood_type, d.blood_type), claim_hash = null
     where pl.claim_hash = v_hash and pl.donor_id is null and pl.donor_phone = u.phone;
    get diagnostics v_n = row_count;
    v_total := v_total + v_n;
  end loop;
  return jsonb_build_object('ok', true, 'claimed', v_total);
end $function$;

grant execute on function public.bd_claim_pledges(text, text[]) to anon, authenticated;

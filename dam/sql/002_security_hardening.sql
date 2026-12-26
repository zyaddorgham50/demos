-- دم — تقوية أمنية (٢٠٢٦-١٢-٢٦)
-- 1) حد لمحاولات الدخول/التسجيل/التعهد (rate limiting) عشان كلمات السر القصيرة ما تتخمنش
-- 2) تكلفة bcrypt أعلى للهاشات الجديدة
-- 3) تنظيم الجلسات المنتهية + إندكس
-- 4) سحب صلاحيات الجداول القديمة/الداخلية من anon (المنصة بتشتغل بـ RPC بس)
-- كل ده داخل ترانزاكشن واحدة.

begin;

-- ---------- 1) جدول المحاولات ----------
create table if not exists public.bd_throttle (
  bucket     text primary key,
  hits       integer not null default 0,
  reset_at   timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.bd_throttle enable row level security;
revoke all on public.bd_throttle from anon, authenticated, public;
create index if not exists bd_throttle_reset_idx on public.bd_throttle (reset_at);

-- إندكس للجلسات عشان تنظيف المنتهي يبقى رخيص
create index if not exists bd_sessions_expires_idx on public.bd_sessions (expires_at);

-- ---------- 2) أدوات الحد ----------
create or replace function public.bd_client_ip()
returns text
language plpgsql
stable
security definer
set search_path to 'public'
as $$
declare h jsonb;
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    h := null;
  end;
  return coalesce(nullif(trim(split_part(coalesce(h ->> 'x-forwarded-for', ''), ',', 1)), ''), 'na');
end $$;
revoke execute on function public.bd_client_ip() from anon, authenticated, public;

create or replace function public.bd_throttle_over(p_bucket text, p_max integer)
returns boolean
language sql
security definer
set search_path to 'public'
as $$
  select coalesce((select t.hits from public.bd_throttle t
                    where t.bucket = p_bucket and t.reset_at > now()), 0)
         >= greatest(1, coalesce(p_max, 1));
$$;
revoke execute on function public.bd_throttle_over(text, integer) from anon, authenticated, public;

create or replace function public.bd_throttle_hit(p_bucket text, p_window_secs integer)
returns integer
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_hits integer; v_win integer;
begin
  v_win := greatest(60, coalesce(p_window_secs, 900));
  insert into public.bd_throttle as t (bucket, hits, reset_at)
  values (p_bucket, 1, now() + make_interval(secs => v_win))
  on conflict (bucket) do update
     set hits = case when t.reset_at <= now() then 1 else t.hits + 1 end,
         reset_at = case when t.reset_at <= now() then now() + make_interval(secs => v_win) else t.reset_at end,
         updated_at = now()
  returning t.hits into v_hits;
  if v_hits = 1 then
    delete from public.bd_throttle where reset_at < now() - interval '1 day';
  end if;
  return v_hits;
end $$;
revoke execute on function public.bd_throttle_hit(text, integer) from anon, authenticated, public;

create or replace function public.bd_throttle_clear(p_bucket text)
returns void
language sql
security definer
set search_path to 'public'
as $$
  delete from public.bd_throttle where bucket = p_bucket;
$$;
revoke execute on function public.bd_throttle_clear(text) from anon, authenticated, public;

-- ---------- 3) تسجيل الدخول ----------
create or replace function public.bd_login(p_phone text, p_password text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_phone text; u public.bd_users; v_token text; v_ip text; v_bucket text;
begin
  v_phone := public.bd_norm_phone(p_phone);
  v_ip := public.bd_client_ip();
  v_bucket := 'login:phone:' || coalesce(nullif(v_phone, ''), 'na');
  if public.bd_throttle_over(v_bucket, 8) or public.bd_throttle_over('login:ip:' || v_ip, 60) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات دخول كتير. استنى ربع ساعة وجرب تاني');
  end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is null then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'مفيش حساب بالرقم ده');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password, ''), u.pass_hash) then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'كلمة السر غلط');
  end if;
  if not u.is_active then return jsonb_build_object('ok', false, 'error', 'الحساب موقوف، كلم إدارة المنصة'); end if;
  perform public.bd_throttle_clear(v_bucket);
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (v_token, u.id);
  if u.role = 'donor' then return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u)); end if;
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $$;

-- ---------- 4) تسجيل المتبرع ----------
create or replace function public.bd_register_donor(p_phone text, p_password text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text DEFAULT NULL::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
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
  v_age := case when p_birth_year is null then null else extract(year from public.bd_today())::int - p_birth_year end;
  if v_age is not null and (v_age < 18 or v_age > 65) then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح من ١٨ لـ ٦٥ سنة'); end if;
  if p_weight is not null and p_weight < 50 then
    return jsonb_build_object('ok', false, 'error', 'التبرع مسموح للوزن ٥٠ كيلو أو أكتر'); end if;
  if p_last_donation is not null and p_last_donation > public.bd_today() then
    return jsonb_build_object('ok', false, 'error', 'تاريخ آخر تبرع مينفعش يكون في المستقبل'); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    -- نفس الرقم ونفس كلمة السر: ندخّله بدل ما نرفض التسجيل (بتحصل لو ضغط مرتين)
    if u.role = 'donor' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (v_token, u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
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
      insert into public.bd_sessions(token, user_id) values (v_token, u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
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
  insert into public.bd_sessions(token, user_id) values (v_token, u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u));
end $$;

-- ---------- 5) تسجيل المستشفى ----------
create or replace function public.bd_register_hospital(p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text DEFAULT NULL::text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_phone text; v_contact text; u public.bd_users; v_token text; v_ip text;
begin
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('reg:ip:' || v_ip, 20) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
  perform public.bd_throttle_hit('reg:ip:' || v_ip, 3600);
  v_phone := public.bd_norm_phone(p_phone);
  v_contact := public.bd_norm_phone(p_contact);
  if coalesce(trim(p_org),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب اسم المستشفى أو بنك الدم'); end if;
  if not public.bd_valid_phone(v_phone) then return jsonb_build_object('ok', false, 'error', 'رقم الدخول: ' || public.bd_phone_error(v_phone)); end if;
  if length(coalesce(p_password,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر لازم ٦ حروف أو أرقام على الأقل'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب العنوان'); end if;
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (v_token, u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end if;
  begin
    insert into public.bd_users(role, phone, pass_hash, name)
    values ('hospital', v_phone, extensions.crypt(p_password, extensions.gen_salt('bf', 10)), trim(p_org))
    returning * into u;
  exception when unique_violation then
    select * into u from public.bd_users where phone = v_phone;
    if u.id is null then
      return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني');
    end if;
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (v_token, u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end;
  insert into public.bd_hospitals(user_id, org_name, kind, governorate, area, address, contact_phone, license_no)
  values (u.id, trim(p_org), nullif(trim(coalesce(p_kind,'')),''), trim(p_gov),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address), v_contact,
          nullif(trim(coalesce(p_license,'')),''));
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (v_token, u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $$;

-- ---------- 6) دخول الأدمن ----------
create or replace function public.bd_admin_login(p_code text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare v_ip text;
begin
  v_ip := public.bd_client_ip();
  if public.bd_throttle_over('admin:ip:' || v_ip, 10) then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير، استنى ربع ساعة وجرب تاني');
  end if;
  if not public.bd_admin_ok(p_code) then
    perform public.bd_throttle_hit('admin:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  perform public.bd_throttle_clear('admin:ip:' || v_ip);
  return jsonb_build_object('ok', true, 'stats', jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'pledges', (select count(*) from public.bd_pledges)));
end $$;

-- ---------- 7) التعهد (متبرع أو زائر) ----------
create or replace function public.bd_pledge(p_token text, p_request_id uuid, p_name text, p_phone text, p_note text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare u public.bd_users; d public.bd_donors; r public.bd_requests; v_name text; v_phone text; v_days int; v_ip text;
begin
  select * into r from public.bd_requests where id = p_request_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'الطلب ده اتقفل'); end if;
  if not exists (select 1 from public.bd_users hu join public.bd_hospitals hh on hh.user_id = hu.id
                  where hu.id = r.hospital_id and hu.is_active and hh.verified) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  u := public.bd_auth(p_token);
  if u.id is not null and u.role <> 'donor' then
    return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  if u.id is not null and u.role = 'donor' then
    select * into d from public.bd_donors where user_id = u.id;
    v_days := public.bd_days_since_donation(d.last_donation);
    if v_days is not null and v_days < 90 then
      return jsonb_build_object('ok', false, 'error', 'لسه فاضل ' || public.bd_ar((90 - v_days)::text) || ' يوم على ما يحق لك تتبرع تاني (٣ شهور بين كل تبرعين)'); end if;
    v_name := left(u.name, 60); v_phone := u.phone;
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
  if exists (select 1 from public.bd_pledges where request_id = p_request_id and donor_phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص'); end if;
  begin
    insert into public.bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, note)
    values (p_request_id, case when u.id is not null and u.role = 'donor' then u.id end, v_name, v_phone,
            case when u.id is not null and u.role = 'donor' then d.blood_type end,
            nullif(trim(coalesce(p_note,'')),''));
  exception when unique_violation then
    -- نفس المتبرع سجل مرتين في نفس اللحظة: نفس رسالة التسجيل المكرر الودودة
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص');
  end;
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  values (r.hospital_id, 'pledge',
          v_name || ' سجل استعداد على طلبك',
          'طلب ' || r.blood_type || ' — ' || public.bd_units_text(r.units) ||
            coalesce(' · ' || nullif(trim(coalesce(p_note, '')), ''), ''),
          r.id);
  return jsonb_build_object('ok', true, 'message', 'وصل للمستشفى. هما هيكلموك على الرقم ' || v_phone);
end $$;

-- ---------- 8) سحب الصلاحيات ----------
-- المنصة كلها بتشتغل عبر RPC (SECURITY DEFINER)؛ مفيش داعي إن anon يلمس الجداول مباشرة
revoke all on public.bd_users, public.bd_donors, public.bd_hospitals, public.bd_requests,
              public.bd_pledges, public.bd_notifications, public.bd_sessions, public.bd_config
  from anon, authenticated;
-- فيو قديم من النسخة الأولى، كان مكشوف لـ anon
revoke all on public.donors_public from anon, authenticated;
-- دوال النسخة القديمة (localStorage era) — مفيش حاجة بتنادي عليها
revoke execute on function public.donor_register(text, text, text, text, text, date) from anon, authenticated, public;
revoke execute on function public.donor_update_last(text, date) from anon, authenticated, public;
revoke execute on function public.donor_delete(text) from anon, authenticated, public;
-- دوال داخلية: بناء JSON وأدوات الحد ما تتنداش من العميل
revoke execute on function public.bd_donor_json(public.bd_users) from anon, authenticated, public;
revoke execute on function public.bd_hospital_json(public.bd_users) from anon, authenticated, public;
revoke execute on function public.bd_request_json(public.bd_requests, bigint) from anon, authenticated, public;

commit;

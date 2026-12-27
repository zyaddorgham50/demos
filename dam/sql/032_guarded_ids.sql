-- 032: معرّفات جاية من بره — فحص في الدالة بدل خطأ Postgres بالإنجليزي
--
-- المشكلة: ١٢ دالة بتاخد معرّف من نوع uuid. لو المعرّف مش uuid صحيح (لينك متقطع،
-- مستخدم بيجرب الـAPI بإيده، أو عميل جديد فيه باج)، Postgres بيرفض النداء قبل ما
-- كود الدالة يشتغل، فبيرجع HTTP 400 برسالة إنجليزي فيها تفاصيل داخلية:
--   invalid input syntax for type uuid: "..."
-- الواجهة نفسها محمية (بتتحقق من شكل اللينك)، لكن أي حد بينادي الـAPI مباشرة
-- بيشوف الخطأ ده، والرسالة بتكشف إن ده Postgres وبتقول أسماء الأنواع.
--
-- الحل: الدوال بقت بتاخد المعرّف كنص (text) وبتتحقق منه جواها، وترجّع نفس رسالة
-- التطبيق العربي بدل خطأ قاعدة البيانات. نفس أسماء الباراميترات زي ما هي، فالواجهة
-- مش محتاجة أي تغيير. كل دالة اتعملها drop + create عشان توقيع الباراميتر اتغير.

drop function if exists public.bd_public_request(p_id uuid);

CREATE OR REPLACE FUNCTION public.bd_public_request(p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.bd_requests; h public.bd_hospitals; n int; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  select * into r from public.bd_requests where id = v_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود أو اتشال'); end if;
  if not exists (select 1 from public.bd_users hu where hu.id = r.hospital_id and hu.is_active) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  select * into h from public.bd_hospitals where user_id = r.hospital_id;
  if not coalesce(h.verified, false) then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش متاح دلوقتي'); end if;
  select count(*) into n from public.bd_pledges where request_id = r.id;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, n),
    'hospital_verified', coalesce(h.verified,false), 'hospital_kind', h.kind);
end $function$;

grant execute on function public.bd_public_request(p_id text) to anon, authenticated;

drop function if exists public.bd_notifications_read(p_token text, p_id uuid);

CREATE OR REPLACE FUNCTION public.bd_notifications_read(p_token text, p_id text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is not null and p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الإشعار مش موجود'); end if;
  v_id := case when p_id is null then null else p_id::uuid end;
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if v_id is null then
    update public.bd_notifications set read_at = now() where user_id = u.id and read_at is null;
  else
    update public.bd_notifications set read_at = now() where user_id = u.id and id = v_id and read_at is null;
  end if;
  return jsonb_build_object('ok', true,
    'unread', (select count(*) from public.bd_notifications n where n.user_id = u.id and n.read_at is null));
end $function$;

grant execute on function public.bd_notifications_read(p_token text, p_id text) to anon, authenticated;

drop function if exists public.bd_unpledge(p_token text, p_request_id uuid);

CREATE OR REPLACE FUNCTION public.bd_unpledge(p_token text, p_request_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; r public.bd_requests; v_n int; v_name text; v_rid uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_request_id is null or p_request_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_rid := p_request_id::uuid;
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  if u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  select * into r from public.bd_requests where id = v_rid;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'الطلب اتقفل، مفيش إلغاء'); end if;
  /* الاسم اللي اتبعت للمستشفى وقت الاستعداد (مش الاسم الحالي لو اتغيّر) */
  select pl.donor_name into v_name
    from public.bd_pledges pl
   where pl.request_id = v_rid and pl.donor_id = u.id
   limit 1;
  delete from public.bd_pledges where request_id = v_rid and donor_id = u.id;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'error', 'انت مش مسجل في الطلب ده'); end if;
  delete from public.bd_notifications
   where request_id = v_rid and user_id = r.hospital_id and kind = 'pledge'
     and title in (coalesce(v_name, '') || ' سجل استعداد على طلبك',
                   u.name || ' سجل استعداد على طلبك');
  return jsonb_build_object('ok', true);
end $function$;

grant execute on function public.bd_unpledge(p_token text, p_request_id text) to anon, authenticated;

drop function if exists public.bd_request_pledges(p_token text, p_id uuid, p_limit integer);

CREATE OR REPLACE FUNCTION public.bd_request_pledges(p_token text, p_id text, p_limit integer DEFAULT 200)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; r public.bd_requests; out jsonb; v_lim int; v_total int; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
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
  select count(*) into v_total from public.bd_pledges pl where pl.request_id = v_id;
  select coalesce(jsonb_agg(jsonb_build_object(
           'id', t.id, 'name', t.donor_name,
           'phone', case when t.scrubbed_at is null then t.donor_phone end,
           'scrubbed', t.scrubbed_at is not null,
           'blood_type', t.blood_type, 'note', t.note, 'created_at', t.created_at,
           'registered', t.donor_id is not null) order by t.created_at), '[]'::jsonb) into out
    from (select * from public.bd_pledges where request_id = v_id
           order by created_at desc limit v_lim) t;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total,
                            'shown', least(v_total, v_lim), 'limit', v_lim);
end $function$;

grant execute on function public.bd_request_pledges(p_token text, p_id text, p_limit integer) to anon, authenticated;

drop function if exists public.bd_set_request_status(p_token text, p_id uuid, p_status text);

CREATE OR REPLACE FUNCTION public.bd_set_request_status(p_token text, p_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; r public.bd_requests; v_old text; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if p_status not in ('fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  select * into r from public.bd_requests where id = v_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  v_old := r.status;
  update public.bd_requests set status = p_status,
    closed_at = coalesce(r.closed_at, now()) where id = v_id returning * into r;
  /* المتبرعين اللي سجلوا استعداد: يعرفوا إن الطلب اتقفل ومش محتاجين يروحوا */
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
     where pl.request_id = r.id and pl.donor_id is not null;
  end if;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
end $function$;

grant execute on function public.bd_set_request_status(p_token text, p_id text, p_status text) to anon, authenticated;

drop function if exists public.bd_pledge(p_token text, p_request_id uuid, p_name text, p_phone text, p_note text);

CREATE OR REPLACE FUNCTION public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; r public.bd_requests; v_name text; v_phone text; v_days int; v_ip text; v_rid uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_request_id is null or p_request_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_rid := p_request_id::uuid;
  select * into r from public.bd_requests where id = v_rid;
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
  if exists (select 1 from public.bd_pledges where request_id = v_rid and donor_phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'انت مسجل في الطلب ده خلاص'); end if;
  begin
    insert into public.bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, note)
    values (v_rid, case when u.id is not null and u.role = 'donor' then u.id end, v_name, v_phone,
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
end $function$;

grant execute on function public.bd_pledge(p_token text, p_request_id text, p_name text, p_phone text, p_note text) to anon, authenticated;

drop function if exists public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem uuid);

CREATE OR REPLACE FUNCTION public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem text DEFAULT NULL)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; h public.bd_hospitals; r public.bd_requests; v_contact text; v_idem uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_idem is not null and p_idem !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني'); end if;
  v_idem := case when p_idem is null then null else p_idem::uuid end;
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  /* نفس المفتاح اتبعت قبل كده: نرجّع نفس الطلب بدل ما نعمل واحد جديد */
  if v_idem is not null then
    select * into r from public.bd_requests where hospital_id = u.id and idem_key = v_idem;
    if r.id is not null then
      return jsonb_build_object('ok', true, 'existing', true,
        'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
    end if;
  end if;
  select * into h from public.bd_hospitals where user_id = u.id;
  if not h.verified then
    return jsonb_build_object('ok', false, 'error', 'حساب المستشفى لسه مستني تفعيل من الإدارة، مش هينفع تنشر طلب قبل كده'); end if;
  if public.bd_bad_type(p_blood) then return jsonb_build_object('ok', false, 'error', 'اختار الفصيلة'); end if;
  if coalesce(p_units,0) < 1 or p_units > 20 then return jsonb_build_object('ok', false, 'error', 'عدد الأكياس من ١ لـ ٢٠'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب عنوان المستشفى'); end if;
  if not public.bd_gov_ok(coalesce(nullif(trim(coalesce(p_gov,'')),''), h.governorate)) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_patient,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المريض أطول من 60 حرف'); end if;
  if length(coalesce(p_hospital_name,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_note,'')) > 500 then
    return jsonb_build_object('ok', false, 'error', 'الملاحظات أطول من ٥٠٠ حرف، اختصرها شوية'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  if coalesce(p_urgency,'normal') not in ('normal','urgent','critical') then p_urgency := 'normal'; end if;
  begin
    insert into public.bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area, address, contact_phone, note, urgency, idem_key)
    values (u.id, p_blood, p_units, nullif(trim(coalesce(p_patient,'')),''),
            coalesce(nullif(trim(coalesce(p_hospital_name,'')),''), h.org_name),
            coalesce(nullif(trim(coalesce(p_gov,'')),''), h.governorate),
            nullif(trim(coalesce(p_area,'')),''), trim(p_address),
            v_contact, nullif(trim(coalesce(p_note,'')),''), p_urgency, v_idem)
    returning * into r;
  exception when unique_violation then
    /* اتنين نداءات بنفس المفتاح في نفس اللحظة: اللي خسر السباق يرجع طلب اللي كسب */
    select * into r from public.bd_requests where hospital_id = u.id and idem_key = v_idem;
    if r.id is null then return jsonb_build_object('ok', false, 'error', 'حصلت مشكلة، جرب تاني'); end if;
    return jsonb_build_object('ok', true, 'existing', true,
      'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
  end;
  /* إشعار: نفس المحافظة أولاً، وبعدين الأقرب للتبرع، بحد أقصى ٥٠ متبرع */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select x.user_id, 'new_request',
         'طلب دم ' || r.blood_type || ' في ' || r.governorate,
         r.hospital_name || ' محتاجة ' || public.bd_units_text(r.units) ||
           coalesce(' — ' || nullif(r.area, ''), ''),
         r.id
    from (
      select dd.user_id
        from public.bd_donors dd
        join public.bd_users du on du.id = dd.user_id
       where du.is_active
         and public.bd_can_give_to(dd.blood_type, r.blood_type)
       order by (dd.governorate = r.governorate) desc,
                (coalesce(public.bd_days_since_donation(dd.last_donation), 9999) >= 90) desc,
                dd.last_donation asc nulls first,
                dd.user_id
       limit 50
    ) x;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, 0));
end 
$function$;

grant execute on function public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem text) to anon, authenticated;

drop function if exists public.bd_admin_verify(p_code text, p_id uuid, p_verified boolean);

CREATE OR REPLACE FUNCTION public.bd_admin_verify(p_code text, p_id text, p_verified boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  update public.bd_hospitals set verified = coalesce(p_verified, true),
    verified_at = case when coalesce(p_verified,true) then now() else null end
   where user_id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'المستشفى مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;

grant execute on function public.bd_admin_verify(p_code text, p_id text, p_verified boolean) to anon, authenticated;

drop function if exists public.bd_admin_set_user_active(p_code text, p_id uuid, p_active boolean);

CREATE OR REPLACE FUNCTION public.bd_admin_set_user_active(p_code text, p_id text, p_active boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  update public.bd_users set is_active = coalesce(p_active, true) where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;

grant execute on function public.bd_admin_set_user_active(p_code text, p_id text, p_active boolean) to anon, authenticated;

drop function if exists public.bd_admin_delete_user(p_code text, p_id uuid);

CREATE OR REPLACE FUNCTION public.bd_admin_delete_user(p_code text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_role text; v_pledges int; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select role into v_role from public.bd_users where id = v_id;
  if v_role is null then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  update public.bd_pledges pl
     set donor_phone = 'scrubbed:' || pl.id::text, scrubbed_at = coalesce(pl.scrubbed_at, now())
   where pl.donor_id = v_id and pl.scrubbed_at is null;
  get diagnostics v_pledges = row_count;
  /* الطلبات والإشعارات والجلسات بتتشال تلقائيًا مع الحساب (on delete cascade) */
  delete from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  return jsonb_build_object('ok', true, 'role', v_role, 'pledges_scrubbed', v_pledges);
end $function$;

grant execute on function public.bd_admin_delete_user(p_code text, p_id text) to anon, authenticated;

drop function if exists public.bd_admin_delete_request(p_code text, p_id uuid);

CREATE OR REPLACE FUNCTION public.bd_admin_delete_request(p_code text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  delete from public.bd_requests where id = v_id;
  return jsonb_build_object('ok', true);
end $function$;

grant execute on function public.bd_admin_delete_request(p_code text, p_id text) to anon, authenticated;

drop function if exists public.bd_admin_set_status(p_code text, p_id uuid, p_status text);

CREATE OR REPLACE FUNCTION public.bd_admin_set_status(p_code text, p_id text, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_old text; v_id uuid;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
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
  end if;
  return jsonb_build_object('ok', true);
end 
$function$;

grant execute on function public.bd_admin_set_status(p_code text, p_id text, p_status text) to anon, authenticated;

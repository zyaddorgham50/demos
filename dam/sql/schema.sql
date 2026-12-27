-- دم — لقطة من سكيما قاعدة البيانات (generated 2026-12-27)
-- المصدر: مشروع Supabase zyad-apps. الجداول والدوال اللي بتبدأ بـ bd_ بس.
-- الغرض: السكيما تبقى موثقة ومراجَعة في الريبو، وأي تغيير يتكتب هنا الأول.
-- ملاحظات:
--   * كل الجداول عليها RLS من غير أي policy = الدخول المباشر ممنوع، والمنصة بتشتغل عبر RPC (SECURITY DEFINER).
--   * صلاحيات anon/authenticated على الجداول مسحوبة (revoke) — شوف sql/002_security_hardening.sql.
--   * تطبيق «دوّاء فين» اللي على نفس المشروع (جداول pharmacies/pharmacy_stock/pm_* ودوال pm_*) اتقفل بالكامل:
--     RLS مفعّل، مفيش policies، وصلاحيات anon/authenticated مسحوبة، ومفيش صف واحد اتغير — شوف sql/039_dawa_fen_lockdown.sql.

-- ===================== bd_config =====================
create table if not exists public.bd_config (
  key text not null,
  value text not null
);
alter table public.bd_config add constraint bd_config_pkey PRIMARY KEY (key);
alter table public.bd_config enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_donors =====================
create table if not exists public.bd_donors (
  user_id uuid not null,
  blood_type text not null,
  governorate text not null,
  area text,
  birth_year integer,
  weight integer,
  last_donation date,
  notes text,
  updated_at timestamp with time zone default now() not null
);
alter table public.bd_donors add constraint bd_donors_pkey PRIMARY KEY (user_id);
alter table public.bd_donors add constraint bd_donors_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
alter table public.bd_donors enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_hospitals =====================
create table if not exists public.bd_hospitals (
  user_id uuid not null,
  org_name text not null,
  kind text default 'hospital'::text,
  governorate text not null,
  area text,
  address text,
  contact_phone text not null,
  license_no text,
  verified boolean default false not null,
  verified_at timestamp with time zone,
  notes text
);
alter table public.bd_hospitals add constraint bd_hospitals_pkey PRIMARY KEY (user_id);
alter table public.bd_hospitals add constraint bd_hospitals_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
alter table public.bd_hospitals enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_notifications =====================
create table if not exists public.bd_notifications (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  kind text not null,
  title text not null,
  body text,
  request_id uuid,
  read_at timestamp with time zone,
  created_at timestamp with time zone default now() not null
);
alter table public.bd_notifications add constraint bd_notifications_pkey PRIMARY KEY (id);
alter table public.bd_notifications add constraint bd_notifications_request_id_fkey FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE;
alter table public.bd_notifications add constraint bd_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
create index if not exists bd_notifications_created_idx ON public.bd_notifications USING btree (created_at);
create index if not exists bd_notifications_unread_idx ON public.bd_notifications USING btree (user_id) WHERE (read_at IS NULL);
create index if not exists bd_notifications_user_idx ON public.bd_notifications USING btree (user_id, created_at DESC);
alter table public.bd_notifications enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_pledges =====================
create table if not exists public.bd_pledges (
  id uuid default gen_random_uuid() not null,
  request_id uuid not null,
  donor_id uuid,
  donor_name text not null,
  donor_phone text not null,
  blood_type text,
  note text,
  created_at timestamp with time zone default now() not null,
  scrubbed_at timestamp with time zone
);
alter table public.bd_pledges add constraint bd_pledges_pkey PRIMARY KEY (id);
alter table public.bd_pledges add constraint bd_pledges_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES bd_users(id) ON DELETE SET NULL;
alter table public.bd_pledges add constraint bd_pledges_request_id_fkey FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE;
create index if not exists bd_pledges_donor_idx ON public.bd_pledges USING btree (donor_id);
create index if not exists bd_pledges_req_idx ON public.bd_pledges USING btree (request_id);
create unique index if not exists bd_pledges_uniq ON public.bd_pledges USING btree (request_id, donor_phone);
alter table public.bd_pledges enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_requests =====================
create table if not exists public.bd_requests (
  id uuid default gen_random_uuid() not null,
  hospital_id uuid not null,
  blood_type text not null,
  units integer default 1 not null,
  patient_name text,
  hospital_name text not null,
  governorate text not null,
  area text,
  address text not null,
  contact_phone text not null,
  note text,
  urgency text default 'normal'::text not null,
  status text default 'open'::text not null,
  created_at timestamp with time zone default now() not null,
  closed_at timestamp with time zone,
  idem_key uuid
);
alter table public.bd_requests add constraint bd_requests_pkey PRIMARY KEY (id);
alter table public.bd_requests add constraint bd_requests_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES bd_users(id) ON DELETE CASCADE;
alter table public.bd_requests add constraint bd_requests_status_check CHECK ((status = ANY (ARRAY['open'::text, 'fulfilled'::text, 'closed'::text])));
alter table public.bd_requests add constraint bd_requests_units_check CHECK (((units >= 1) AND (units <= 20)));
alter table public.bd_requests add constraint bd_requests_urgency_check CHECK ((urgency = ANY (ARRAY['normal'::text, 'urgent'::text, 'critical'::text])));
create index if not exists bd_requests_hospital_idx ON public.bd_requests USING btree (hospital_id, created_at DESC);
create unique index if not exists bd_requests_idem_uniq ON public.bd_requests USING btree (hospital_id, idem_key) WHERE (idem_key IS NOT NULL);
create index if not exists bd_requests_open_idx ON public.bd_requests USING btree (status, created_at DESC);
create index if not exists bd_requests_type_idx ON public.bd_requests USING btree (blood_type, status);
alter table public.bd_requests enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_sessions =====================
create table if not exists public.bd_sessions (
  token text not null,
  user_id uuid not null,
  created_at timestamp with time zone default now() not null,
  expires_at timestamp with time zone default (now() + '90 days'::interval) not null
);
alter table public.bd_sessions add constraint bd_sessions_pkey PRIMARY KEY (token);
alter table public.bd_sessions add constraint bd_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
create index if not exists bd_sessions_expires_idx ON public.bd_sessions USING btree (expires_at);
alter table public.bd_sessions enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_throttle =====================
create table if not exists public.bd_throttle (
  bucket text not null,
  hits integer default 0 not null,
  reset_at timestamp with time zone not null,
  updated_at timestamp with time zone default now() not null
);
alter table public.bd_throttle add constraint bd_throttle_pkey PRIMARY KEY (bucket);
create index if not exists bd_throttle_reset_idx ON public.bd_throttle USING btree (reset_at);
alter table public.bd_throttle enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== bd_users =====================
create table if not exists public.bd_users (
  id uuid default gen_random_uuid() not null,
  role text not null,
  phone text not null,
  pass_hash text not null,
  name text not null,
  is_active boolean default true not null,
  created_at timestamp with time zone default now() not null
);
alter table public.bd_users add constraint bd_users_pkey PRIMARY KEY (id);
alter table public.bd_users add constraint bd_users_phone_key UNIQUE (phone);
alter table public.bd_users add constraint bd_users_role_check CHECK ((role = ANY (ARRAY['donor'::text, 'hospital'::text])));
alter table public.bd_users enable row level security;
-- مفيش policies: الوصول المباشر مقفول بالكامل (المنصة بتستخدم RPC بس)

-- ===================== الدوال =====================
CREATE OR REPLACE FUNCTION public.bd_admin_delete_request(p_code text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid; v_n int;
begin
  /* معرّف جاي من بره: بنتحقق منه هنا بدل ما Postgres يرمي خطأ إنجليزي */
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select distinct pl.donor_id, 'request_closed', 'طلب اتشال من المنصة',
         r.hospital_name || ' — طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || '): الطلب اتشال، مش محتاج تروح.',
         null::uuid
    from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
   where pl.request_id = v_id and pl.donor_id is not null;
  get diagnostics v_n = row_count;
  delete from public.bd_requests where id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_delete_user(p_code text, p_id text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_role text; v_pledges int; v_id uuid; v_notified int;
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
  /* متبرعين سجلوا على طلبات المستشفى اللي هيتشال: يعرفوا إنهم مش محتاجين يروحوا */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select distinct pl.donor_id, 'request_closed', 'طلب اتشال من المنصة',
         r.hospital_name || ' — طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || '): الطلب اتشال، مش محتاج تروح.',
         null::uuid
    from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
   where r.hospital_id = v_id and pl.donor_id is not null;
  get diagnostics v_notified = row_count;
  /* الطلبات والإشعارات والجلسات بتتشال تلقائيًا مع الحساب (on delete cascade) */
  delete from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  return jsonb_build_object('ok', true, 'role', v_role, 'pledges_scrubbed', v_pledges, 'notified', v_notified);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_donors(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_users u join public.bd_donors d on d.user_id = u.id
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(u.name,'') ilike '%'||t||'%'
                    or coalesce(d.governorate,'') ilike '%'||t||'%'
                    or coalesce(d.area,'') ilike '%'||t||'%'
                    or coalesce(d.blood_type,'') ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone, 'blood_type', d.blood_type,
        'governorate', d.governorate, 'area', d.area, 'birth_year', d.birth_year, 'weight', d.weight,
        'last_donation', d.last_donation, 'created_at', u.created_at, 'is_active', u.is_active,
        'pledges', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j
      from public.bd_users u join public.bd_donors d on d.user_id = u.id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(u.name,'') ilike '%'||t||'%'
                      or coalesce(d.governorate,'') ilike '%'||t||'%'
                      or coalesce(d.area,'') ilike '%'||t||'%'
                      or coalesce(d.blood_type,'') ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(u.phone,'') like '%'||t||'%')))
     order by u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'donors', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_hospitals(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(h.org_name,'') ilike '%'||t||'%'
                    or coalesce(h.governorate,'') ilike '%'||t||'%'
                    or coalesce(h.area,'') ilike '%'||t||'%'
                    or coalesce(h.license_no,'') ilike '%'||t||'%'
                    or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))));
  select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select h.verified, u.created_at, u.id, jsonb_build_object(
        'id', u.id, 'org_name', h.org_name, 'kind', h.kind, 'phone', u.phone,
        'governorate', h.governorate, 'area', h.area, 'address', h.address,
        'contact_phone', h.contact_phone, 'license_no', h.license_no,
        'verified', h.verified, 'verified_at', h.verified_at, 'is_active', u.is_active, 'created_at', u.created_at,
        'requests', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j
      from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(h.org_name,'') ilike '%'||t||'%'
                      or coalesce(h.governorate,'') ilike '%'||t||'%'
                      or coalesce(h.area,'') ilike '%'||t||'%'
                      or coalesce(h.license_no,'') ilike '%'||t||'%'
                      or (t ~ '^[0-9]+$' and (coalesce(u.phone,'') like '%'||t||'%' or coalesce(h.contact_phone,'') like '%'||t||'%'))))
     order by h.verified, u.created_at desc, u.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'hospitals', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_login(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ip text; v_bucket text;
begin
  v_ip := public.bd_client_ip();
  v_bucket := 'admin:ip:' || v_ip;
  /* العدّاد جوه bd_admin_ok، وهنا بنقراه بس عشان نرجّع رسالة واضحة */
  if public.bd_throttle_over(v_bucket, 10) then
    return jsonb_build_object('ok', false, 'throttled', true, 'error', 'محاولات كتير، استنى ربع ساعة وجرب تاني');
  end if;
  if not public.bd_admin_ok(p_code) then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'stats', jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'pledges', (select count(*) from public.bd_pledges)));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_ok(p_code text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_hash text; v_bucket text;
begin
  v_bucket := 'admin:ip:' || public.bd_client_ip();
  if public.bd_throttle_over(v_bucket, 10) then return false; end if;
  select value into v_hash from public.bd_config where key = 'admin_code_hash';
  if v_hash is not null and extensions.crypt(coalesce(p_code,''), v_hash) = v_hash then
    perform public.bd_throttle_clear(v_bucket);
    return true;
  end if;
  perform public.bd_throttle_hit(v_bucket, 900);
  return false;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_admin_requests(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  select count(*) into v_total
    from public.bd_requests r
   where cardinality(v_tokens) = 0 or not exists (
           select 1 from unnest(v_tokens) t
            where not (coalesce(r.hospital_name,'') ilike '%'||t||'%'
                    or coalesce(r.governorate,'') ilike '%'||t||'%'
                    or coalesce(r.area,'') ilike '%'||t||'%'
                    or coalesce(r.blood_type,'') ilike t||'%'
                    or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select r.created_at, r.id, jsonb_build_object(
        'id', r.id, 'blood_type', r.blood_type, 'units', r.units, 'hospital_name', r.hospital_name,
        'governorate', r.governorate, 'area', r.area, 'address', r.address,
        'contact_phone', r.contact_phone, 'note', r.note, 'urgency', r.urgency, 'status', r.status,
        'created_at', r.created_at, 'patient_name', r.patient_name,
        'pledges', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),
        'hospital_verified', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j
      from public.bd_requests r
     where cardinality(v_tokens) = 0 or not exists (
             select 1 from unnest(v_tokens) t
              where not (coalesce(r.hospital_name,'') ilike '%'||t||'%'
                      or coalesce(r.governorate,'') ilike '%'||t||'%'
                      or coalesce(r.area,'') ilike '%'||t||'%'
                      or coalesce(r.blood_type,'') ilike t||'%'
                      or (t ~ '^[0-9]+$' and coalesce(r.contact_phone,'') like '%'||t||'%')))
     order by r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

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

CREATE OR REPLACE FUNCTION public.bd_admin_stats(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'donors_ready', (select count(*) from public.bd_donors where last_donation is null or last_donation <= public.bd_today() - 90),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'fulfilled', (select count(*) from public.bd_requests where status='fulfilled'),
    'pledges', (select count(*) from public.bd_pledges),
    'last_scrub', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub:done'),
    'last_scrub_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub'),
    'last_cleanup', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup:done'),
    'last_cleanup_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup'),
    'by_type', (select coalesce(jsonb_object_agg(t.blood_type, t.n), '{}'::jsonb) from (
        select blood_type, count(*) n from public.bd_requests where status='open' group by 1) t),
    'by_gov', (select coalesce(jsonb_object_agg(g.governorate, g.n), '{}'::jsonb) from (
        select governorate, count(*) n from public.bd_requests where status='open' group by 1) g)
  ) into out;
  return jsonb_build_object('ok', true, 'stats', out);
end $function$;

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

CREATE OR REPLACE FUNCTION public.bd_ar(p_text text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$ select translate(coalesce(p_text,''), '0123456789', '٠١٢٣٤٥٦٧٨٩') $function$;

CREATE OR REPLACE FUNCTION public.bd_auth(p_token text)
 RETURNS bd_users
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users;
begin
  if coalesce(p_token,'') = '' then return null; end if;
  select us.* into u from public.bd_sessions s join public.bd_users us on us.id = s.user_id
   where s.token = public.bd_token_hash(p_token) and s.expires_at > now() and us.is_active;
  if u.id is null then return null; end if;
  /* تمديد الجلسة مع الاستخدام — مرة كل يوم على الأكثر، عشان ما نكتبش في الداتابيز مع كل نداء */
  update public.bd_sessions set expires_at = now() + interval '90 days'
   where token = public.bd_token_hash(p_token) and expires_at < now() + interval '89 days';
  return u;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_bad_type(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$ select coalesce(p,'') not in ('O+','O-','A+','A-','B+','B-','AB+','AB-'); $function$;

CREATE OR REPLACE FUNCTION public.bd_can_give_to(p_donor text, p_recipient text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case p_donor
    when 'O-'  then p_recipient in ('O-','O+','A-','A+','B-','B+','AB-','AB+')
    when 'O+'  then p_recipient in ('O+','A+','B+','AB+')
    when 'A-'  then p_recipient in ('A-','A+','AB-','AB+')
    when 'A+'  then p_recipient in ('A+','AB+')
    when 'B-'  then p_recipient in ('B-','B+','AB-','AB+')
    when 'B+'  then p_recipient in ('B+','AB+')
    when 'AB-' then p_recipient in ('AB-','AB+')
    when 'AB+' then p_recipient in ('AB+')
    else false end;
$function$;

CREATE OR REPLACE FUNCTION public.bd_change_password(p_token text, p_old text, p_new text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_bucket text; v_cur text; v_n int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  v_bucket := 'pass:' || u.id::text;
  if public.bd_throttle_over(v_bucket, 5) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات كتير. استنى ربع ساعة وجرب تاني');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_old, ''), u.pass_hash) then
    perform public.bd_throttle_hit(v_bucket, 900);
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الحالية غلط');
  end if;
  if length(coalesce(p_new, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل');
  end if;
  if p_new = p_old then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الجديدة لازم تكون مختلفة عن القديمة');
  end if;
  perform public.bd_throttle_clear(v_bucket);
  v_cur := public.bd_token_hash(p_token);
  update public.bd_users set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)) where id = u.id;
  /* كل جلسة تانية لنفس الحساب تتقفل — الجلسة الحالية بس هي اللي تفضل */
  delete from public.bd_sessions where user_id = u.id and token <> v_cur;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'others_closed', v_n);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_client_ip()
 RETURNS text
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare h jsonb; v_raw text; v_parts text[];
begin
  begin
    h := nullif(current_setting('request.headers', true), '')::jsonb;
  exception when others then
    h := null;
  end;
  v_raw := coalesce(h ->> 'x-forwarded-for', '');
  v_parts := string_to_array(v_raw, ',');
  /* آخر عنوان = اللي البروكسي ضافه؛ أول عنوان ممكن يكتبه العميل بنفسه */
  return coalesce(nullif(trim(v_parts[array_length(v_parts, 1)]), ''), 'na');
end $function$;

CREATE OR REPLACE FUNCTION public.bd_create_request(p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem text DEFAULT NULL::text)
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

CREATE OR REPLACE FUNCTION public.bd_days_since_donation(p_last date)
 RETURNS integer
 LANGUAGE sql
 STABLE
AS $function$ select case when p_last is null then null else (public.bd_today() - p_last) end; $function$;

CREATE OR REPLACE FUNCTION public.bd_donor_json(u bd_users)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare d public.bd_donors; v_days int;
begin
  select * into d from public.bd_donors where user_id = u.id;
  v_days := public.bd_days_since_donation(d.last_donation);
  return jsonb_build_object(
    'id', u.id, 'role', u.role, 'name', u.name, 'phone', u.phone,
    'is_active', u.is_active, 'created_at', u.created_at,
    'blood_type', d.blood_type, 'governorate', d.governorate, 'area', d.area,
    'birth_year', d.birth_year, 'weight', d.weight, 'last_donation', d.last_donation,
    'notes', d.notes, 'days_since', v_days,
    'can_donate', (v_days is null or v_days >= 90),
    'days_left', greatest(0, 90 - coalesce(v_days, 90))
  );
end $function$;

CREATE OR REPLACE FUNCTION public.bd_gov_ok(p_gov text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select trim(coalesce(p_gov, '')) = any(public.bd_govs());
$function$;

CREATE OR REPLACE FUNCTION public.bd_govs()
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select array['أسيوط','القاهرة','الجيزة','الإسكندرية','الدقهلية','الشرقية','القليوبية','كفر الشيخ','الغربية','المنوفية','البحيرة','دمياط','بورسعيد','الإسماعيلية','السويس','شمال سيناء','جنوب سيناء','الفيوم','بني سويف','المنيا','سوهاج','قنا','الأقصر','أسوان','البحر الأحمر','الوادي الجديد','مطروح']::text[];
$function$;

CREATE OR REPLACE FUNCTION public.bd_hospital_json(u bd_users)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare h public.bd_hospitals;
begin
  select * into h from public.bd_hospitals where user_id = u.id;
  return jsonb_build_object(
    'id', u.id, 'role', u.role, 'name', u.name, 'phone', u.phone,
    'is_active', u.is_active, 'created_at', u.created_at,
    'org_name', h.org_name, 'kind', h.kind, 'governorate', h.governorate, 'area', h.area,
    'address', h.address, 'contact_phone', h.contact_phone, 'license_no', h.license_no,
    'verified', h.verified, 'verified_at', h.verified_at
  );
end $function$;

CREATE OR REPLACE FUNCTION public.bd_is_mobile(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$ select coalesce(p,'') ~ '^01[0125][0-9]{8}$'; $function$;

CREATE OR REPLACE FUNCTION public.bd_job_log(p_job text, p_result jsonb)
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  /* آخر محاولة (بتحصل كل ساعة، وأغلبها «اتخطّت» لأن الوقت مش وقتها) */
  insert into public.bd_config(key, value)
  values ('job:' || p_job, jsonb_build_object('at', now(), 'result', coalesce(p_result, '{}'::jsonb))::text)
  on conflict (key) do update set value = excluded.value;
  /* وآخر تشغيل اشتغل فعلاً — ده اللي يهم في وعد الخصوصية */
  if not coalesce((p_result ->> 'skipped')::boolean, false) then
    insert into public.bd_config(key, value)
    values ('job:' || p_job || ':done', jsonb_build_object('at', now(), 'result', coalesce(p_result, '{}'::jsonb))::text)
    on conflict (key) do update set value = excluded.value;
  end if;
end $function$;

CREATE OR REPLACE FUNCTION public.bd_login(p_phone text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  if u.role = 'donor' then return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u)); end if;
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_logout(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  delete from public.bd_sessions where token = public.bd_token_hash(p_token);
  return jsonb_build_object('ok', true);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_matching_requests(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; d public.bd_donors; out jsonb;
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
  return jsonb_build_object('ok', true, 'requests', out,
    'can_donate', (public.bd_days_since_donation(d.last_donation) is null or public.bd_days_since_donation(d.last_donation) >= 90),
    'days_left', greatest(0, 90 - coalesce(public.bd_days_since_donation(d.last_donation), 90)),
    'blood_type', d.blood_type, 'governorate', d.governorate);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_me_json(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if u.role = 'donor' then return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u)); end if;
  return jsonb_build_object('ok', true, 'user', public.bd_hospital_json(u));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_my_pledges(p_token text, p_limit integer DEFAULT 100)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_total int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 100), 200));
  select count(*) into v_total from public.bd_pledges pl where pl.donor_id = u.id;
  with mine as (
    select pl.id, pl.created_at, pl.request_id
      from public.bd_pledges pl
     where pl.donor_id = u.id
     order by pl.created_at desc
     limit v_lim
  ), cnt as (
    select p2.request_id, count(*) as n
      from public.bd_pledges p2
     where p2.request_id in (select request_id from mine)
     group by 1
  )
  select coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'created_at', m.created_at,
             'request', public.bd_request_json(r, coalesce(c.n, 0))) order by m.created_at desc), '[]'::jsonb)
    into out
    from mine m
    join public.bd_requests r on r.id = m.request_id
    left join cnt c on c.request_id = m.request_id;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $function$;

CREATE OR REPLACE FUNCTION public.bd_my_requests(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)) as j,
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
end $function$;

CREATE OR REPLACE FUNCTION public.bd_norm_phone(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case when p is null then null else (
    with d as (select regexp_replace(translate(p, '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789'), '[^0-9]', '', 'g') as v)
    select case
      when d.v like '0020%' then '0' || substr(d.v, 5)
      when d.v like '20%' and length(d.v) = 12 then '0' || substr(d.v, 3)
      when length(d.v) = 10 and d.v like '1%' then '0' || d.v
      else d.v end from d) end;
$function$;

CREATE OR REPLACE FUNCTION public.bd_notifications(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  begin
    if coalesce((select value from public.bd_config where key = 'notif_cleanup_at')::timestamptz, 'epoch'::timestamptz)
         < now() - interval '24 hours' then
      perform public.bd_notifications_cleanup();
      insert into public.bd_config(key, value) values ('notif_cleanup_at', now()::text)
      on conflict (key) do update set value = excluded.value;
    end if;
  exception when others then null;   -- التنظيف ما يعطّلش عرض الإشعارات أبدًا
  end;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body,
             'request_id', n.request_id, 'is_read', (n.read_at is not null), 'created_at', n.created_at) as j,
           n.created_at, n.id
      from public.bd_notifications n
     where n.user_id = u.id
     order by n.created_at desc, n.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'items', out,
    'unread', (select count(*) from public.bd_notifications n where n.user_id = u.id and n.read_at is null),
    'total', (select count(*) from public.bd_notifications n where n.user_id = u.id),
    'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_notifications_cleanup()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_read int; v_old int; v_thr jsonb;
begin
  delete from public.bd_notifications
   where read_at is not null and read_at < now() - interval '90 days';
  get diagnostics v_read = row_count;
  delete from public.bd_notifications
   where created_at < now() - interval '180 days';
  get diagnostics v_old = row_count;
  /* عناوين IP بتاعة الحماية: تتمسح بعد ما المدة تخلص (سياسة الخصوصية) */
  v_thr := public.bd_throttle_cleanup();
  return jsonb_build_object('ok', true, 'read_removed', v_read, 'old_removed', v_old,
                            'throttle_removed', (v_thr ->> 'removed')::int);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_notifications_cleanup_daily(p_hour integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if extract(hour from (now() at time zone 'Africa/Cairo'))::int <> coalesce(p_hour, 3) then
    return jsonb_build_object('ok', true, 'skipped', true,
      'cairo_hour', extract(hour from (now() at time zone 'Africa/Cairo'))::int);
  end if;
  return public.bd_notifications_cleanup();
end $function$;

CREATE OR REPLACE FUNCTION public.bd_notifications_read(p_token text, p_id text DEFAULT NULL::text)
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

CREATE OR REPLACE FUNCTION public.bd_phone_error(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when coalesce(p,'') = '' then 'اكتب رقم التليفون'
    when p ~ '^01' then 'رقم الموبايل لازم ١١ رقم ويبدأ بـ 010 أو 011 أو 012 أو 015'
    when p ~ '^0' then 'الرقم الأرضي لازم يبقى 0 + كود المحافظة + الرقم (٩ أو ١٠ أرقام)'
    else 'اكتب الرقم بالشكل ده: 010xxxxxxxx أو 0xx xxxxxxx'
  end;
$function$;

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
    /* قفل صف الطلب: لو المستشفى بتقفل الطلب في نفس اللحظة، الاستعداد يستنى التقفيل
     ويقرا الحالة الحقيقية — بدل ما يتحفظ على طلب مقفول ويقول للمتبرع «وصل» */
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

CREATE OR REPLACE FUNCTION public.bd_pledges_scrub()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
  update public.bd_pledges pl
     set donor_phone = 'scrubbed:' || pl.id::text,
         scrubbed_at = now()
   where pl.scrubbed_at is null
     and pl.request_id in (
       select r.id from public.bd_requests r
        where r.status <> 'open'
          and coalesce(r.closed_at, r.created_at) < now() - interval '30 days');
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'scrubbed', v_n);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_pledges_scrub_daily(p_hour integer DEFAULT 3)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if extract(hour from (now() at time zone 'Africa/Cairo'))::int <> coalesce(p_hour, 3) then
    return jsonb_build_object('ok', true, 'skipped', true,
      'cairo_hour', extract(hour from (now() at time zone 'Africa/Cairo'))::int);
  end if;
  return public.bd_pledges_scrub();
end $function$;

CREATE OR REPLACE FUNCTION public.bd_pledges_scrub_maybe()
 RETURNS void
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  if coalesce((select value from public.bd_config where key = 'pledge_scrub_at')::timestamptz, 'epoch'::timestamptz)
       < now() - interval '24 hours' then
    perform public.bd_pledges_scrub();
    insert into public.bd_config(key, value) values ('pledge_scrub_at', now()::text)
    on conflict (key) do update set value = excluded.value;
  end if;
exception when others then null;   -- التنظيف ما يعطّلش القراءة أبدًا
end $function$;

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
    join public.bd_hospitals h on h.user_id = r.hospital_id
    join public.bd_users hu on hu.id = r.hospital_id
   where r.status = 'open' and h.verified and hu.is_active
     and (p_type is null or p_type = '' or r.blood_type = p_type)
     and (p_gov is null or p_gov = '' or r.governorate = p_gov);
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank, r.created_at, r.id
      from public.bd_requests r join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and (p_type is null or p_type = '' or r.blood_type = p_type)
       and (p_gov is null or p_gov = '' or r.governorate = p_gov)
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_q_tokens(p text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(array_agg(t), '{}'::text[])
    from unnest(string_to_array(
           regexp_replace(
             lower(translate(trim(coalesce(p, '')), '٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹', '01234567890123456789')),
             '\s+', ' ', 'g'), ' ')) t
   where t <> '';
$function$;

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
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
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
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u));
end 
$function$;

CREATE OR REPLACE FUNCTION public.bd_register_hospital(p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_org,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_license,'')) > 40 then return jsonb_build_object('ok', false, 'error', 'رقم الترخيص أطول من 40 حرف'); end if;
  if coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital') not in ('hospital','bloodbank','center') then return jsonb_build_object('ok', false, 'error', 'نوع المنشأة غير معروف'); end if;
  if coalesce(trim(p_address),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب العنوان'); end if;
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is not null then
    if u.role = 'hospital' and u.pass_hash = extensions.crypt(coalesce(p_password,''), u.pass_hash) then
      v_token := encode(extensions.gen_random_bytes(24), 'hex');
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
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
      insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
      return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u), 'again', true);
    end if;
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده.');
  end;
  insert into public.bd_hospitals(user_id, org_name, kind, governorate, area, address, contact_phone, license_no)
  values (u.id, trim(p_org), coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital'), trim(p_gov),
          nullif(trim(coalesce(p_area,'')),''), trim(p_address), v_contact,
          nullif(trim(coalesce(p_license,'')),''));
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end 
$function$;

CREATE OR REPLACE FUNCTION public.bd_request_json(r bd_requests, p_pledges bigint DEFAULT 0)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select jsonb_build_object(
    'id', r.id, 'blood_type', r.blood_type, 'units', r.units, 'patient_name', r.patient_name,
    'hospital_name', r.hospital_name, 'governorate', r.governorate, 'area', r.area,
    'address', r.address, 'contact_phone', r.contact_phone, 'note', r.note,
    'urgency', r.urgency, 'status', r.status, 'created_at', r.created_at,
    'closed_at', r.closed_at, 'pledges', p_pledges
  );
$function$;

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

CREATE OR REPLACE FUNCTION public.bd_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  return jsonb_build_object('ok', true,
    'donors', (select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where u.is_active),
    'hospitals', (select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
                   where h.verified and u.is_active),
    'open_requests', (select count(*) from public.bd_requests r
                        join public.bd_hospitals h on h.user_id = r.hospital_id
                        join public.bd_users hu on hu.id = r.hospital_id
                       where r.status = 'open' and h.verified and hu.is_active),
    'fulfilled', (select count(*) from public.bd_requests where status = 'fulfilled'),
    'governorates', (select count(distinct r.governorate) from public.bd_requests r
                        join public.bd_hospitals h on h.user_id = r.hospital_id
                        join public.bd_users hu on hu.id = r.hospital_id
                       where r.status = 'open' and h.verified and hu.is_active)
  );
end $function$;

CREATE OR REPLACE FUNCTION public.bd_throttle_cleanup()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
  delete from public.bd_throttle where reset_at < now() - interval '1 day';
  get diagnostics v_n = row_count;
  return jsonb_build_object('removed', v_n);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_throttle_clear(p_bucket text)
 RETURNS void
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  delete from public.bd_throttle where bucket = p_bucket;
$function$;

CREATE OR REPLACE FUNCTION public.bd_throttle_hit(p_bucket text, p_window_secs integer)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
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
end $function$;

CREATE OR REPLACE FUNCTION public.bd_throttle_over(p_bucket text, p_max integer)
 RETURNS boolean
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  select coalesce((select t.hits from public.bd_throttle t
                    where t.bucket = p_bucket and t.reset_at > now()), 0)
         >= greatest(1, coalesce(p_max, 1));
$function$;

CREATE OR REPLACE FUNCTION public.bd_today()
 RETURNS date
 LANGUAGE sql
 STABLE
AS $function$ select (now() at time zone 'Africa/Cairo')::date $function$;

CREATE OR REPLACE FUNCTION public.bd_token_hash(p_token text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public', 'extensions'
AS $function$
  select encode(extensions.digest(convert_to(coalesce(p_token, ''), 'UTF8'), 'sha256'), 'hex');
$function$;

CREATE OR REPLACE FUNCTION public.bd_units_text(p_n integer)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when coalesce(p_n,0) = 1 then 'كيس واحد'
    when p_n = 2 then 'كيسين'
    when p_n between 3 and 10 then public.bd_ar(p_n::text) || ' أكياس'
    else public.bd_ar(coalesce(p_n,0)::text) || ' كيس' end;
$function$;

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

CREATE OR REPLACE FUNCTION public.bd_update_donor(p_token text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_age int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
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
  update public.bd_users set name = coalesce(nullif(left(trim(p_name),60),''), name) where id = u.id returning * into u;
  update public.bd_donors set blood_type = p_blood, governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), birth_year = p_birth_year, weight = p_weight,
    last_donation = p_last_donation, notes = case when p_notes is null then notes else nullif(trim(p_notes),'') end, updated_at = now()
   where user_id = u.id;
  return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u));
end 
$function$;

CREATE OR REPLACE FUNCTION public.bd_update_hospital(p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; v_contact text; h public.bd_hospitals; v_org text; v_lic text; v_reverify boolean;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if coalesce(trim(p_gov),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if not public.bd_gov_ok(p_gov) then return jsonb_build_object('ok', false, 'error', 'اختار محافظة من القايمة'); end if;
  if length(coalesce(p_org,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'اسم المستشفى أطول من 60 حرف'); end if;
  if length(coalesce(p_area,'')) > 60 then return jsonb_build_object('ok', false, 'error', 'المنطقة أطول من 60 حرف'); end if;
  if length(coalesce(p_address,'')) > 200 then return jsonb_build_object('ok', false, 'error', 'العنوان أطول من 200 حرف'); end if;
  if length(coalesce(p_license,'')) > 40 then return jsonb_build_object('ok', false, 'error', 'رقم الترخيص أطول من 40 حرف'); end if;
  if coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital') not in ('hospital','bloodbank','center') then return jsonb_build_object('ok', false, 'error', 'نوع المنشأة غير معروف'); end if;
  v_contact := public.bd_norm_phone(p_contact);
  if not public.bd_valid_phone(v_contact) then return jsonb_build_object('ok', false, 'error', 'رقم التواصل: ' || public.bd_phone_error(v_contact)); end if;

  select * into h from public.bd_hospitals where user_id = u.id;
  if h.user_id is null then return jsonb_build_object('ok', false, 'error', 'حساب المستشفى مش موجود'); end if;
  v_org := coalesce(nullif(trim(coalesce(p_org,'')),''), h.org_name);
  v_lic := nullif(trim(coalesce(p_license,'')),'');
  /* الهوية اتغيرت؟ (اسم مختلف أو رقم ترخيص مختلف) — التوثيق بيتشال لحد مراجعة الإدارة */
  v_reverify := coalesce(h.verified, false) and (
      lower(trim(v_org)) is distinct from lower(trim(coalesce(h.org_name,'')))
      or coalesce(v_lic,'') is distinct from coalesce(h.license_no,''));

  update public.bd_users set name = coalesce(nullif(trim(p_org),''), name) where id = u.id returning * into u;
  update public.bd_hospitals set org_name = v_org,
    kind = coalesce(nullif(trim(coalesce(p_kind,'')),''),'hospital'), governorate = trim(p_gov),
    area = nullif(trim(coalesce(p_area,'')),''), address = coalesce(nullif(trim(p_address),''), address),
    contact_phone = v_contact, license_no = v_lic,
    verified = case when v_reverify then false else verified end,
    verified_at = case when v_reverify then null else verified_at end
   where user_id = u.id;
  /* الطلبات المفتوحة بتاخد نفس بيانات التواصل الجديدة، عشان المتبرع مايتصلش برقم قديم غلط */
  update public.bd_requests r set
    contact_phone = v_contact,
    address = coalesce(nullif(trim(p_address),''), r.address),
    area = coalesce(nullif(trim(coalesce(p_area,'')),''), r.area),
    governorate = trim(p_gov),
    hospital_name = v_org
   where r.hospital_id = u.id and r.status = 'open';
  select * into u from public.bd_users where id = u.id;
  return jsonb_build_object('ok', true, 'user', public.bd_hospital_json(u), 'reverify', v_reverify);
end $function$;

CREATE OR REPLACE FUNCTION public.bd_valid_phone(p text)
 RETURNS boolean
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select coalesce(p,'') ~ '^01[0125][0-9]{8}$' or coalesce(p,'') ~ '^0[2-9][0-9]{7,8}$';
$function$;

-- ===================== الصلاحيات =====================
-- الجداول: مفيش وصول مباشر لـ anon/authenticated.
revoke all on public.bd_config from anon, authenticated;
revoke all on public.bd_donors from anon, authenticated;
revoke all on public.bd_hospitals from anon, authenticated;
revoke all on public.bd_notifications from anon, authenticated;
revoke all on public.bd_pledges from anon, authenticated;
revoke all on public.bd_requests from anon, authenticated;
revoke all on public.bd_sessions from anon, authenticated;
revoke all on public.bd_throttle from anon, authenticated;
revoke all on public.bd_users from anon, authenticated;
-- الدوال العامة بس هي المسموح تنادي عليها من العميل (اللي app.js بيستخدمها).

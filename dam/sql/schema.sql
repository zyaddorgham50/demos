-- schema.sql — مرجع الداتابيز الكامل، **متولّد آليًا**.
-- متعدّلوش بالإيد: أي تعديل بيتكتب في ملف ميجريشن جديد في نفس المجلد،
-- وبعدين: python3 tools/gen_schema.py
-- ويتأكد إنه مطابق بـ: python3 tests/schema_sync.py
--
-- فيه: الجداول والأعمدة، القيود، الفهارس، تشغيل RLS، كل الدوال بتعريفها
-- الحالي من الداتابيز، وصلاحيات النداء (المفتوح للزائر والمقفول).

set check_function_bodies = off;

-- ===================== الجداول =====================
create table if not exists public.bd_config (
  key text not null,
  value text not null
);
create table if not exists public.bd_donors (
  user_id uuid not null,
  blood_type text not null,
  governorate text not null,
  area text,
  birth_year integer,
  weight integer,
  last_donation date,
  notes text,
  updated_at timestamptz default now() not null,
  gov_norm text,
  area_norm text
);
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
  verified_at timestamptz,
  notes text,
  org_norm text,
  gov_norm text,
  area_norm text,
  license_norm text
);
create table if not exists public.bd_notifications (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  kind text not null,
  title text not null,
  body text,
  request_id uuid,
  read_at timestamptz,
  created_at timestamptz default now() not null,
  subject_id uuid,
  paired_at timestamptz
);
create table if not exists public.bd_pledges (
  id uuid default gen_random_uuid() not null,
  request_id uuid not null,
  donor_id uuid,
  donor_name text not null,
  donor_phone text not null,
  blood_type text,
  note text,
  created_at timestamptz default now() not null,
  scrubbed_at timestamptz,
  claim_hash text
);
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
  created_at timestamptz default now() not null,
  closed_at timestamptz,
  idem_key uuid,
  reopened_at timestamptz,
  search_norm text,
  name_norm text,
  gov_norm text,
  area_norm text
);
create table if not exists public.bd_sessions (
  token text not null,
  user_id uuid not null,
  created_at timestamptz default now() not null,
  expires_at timestamptz default (now() + '90 days'::interval) not null
);
create table if not exists public.bd_throttle (
  bucket text not null,
  hits integer default 0 not null,
  reset_at timestamptz not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.bd_users (
  id uuid default gen_random_uuid() not null,
  role text not null,
  phone text not null,
  pass_hash text not null,
  name text not null,
  is_active boolean default true not null,
  created_at timestamptz default now() not null,
  name_norm text
);
create table if not exists public.donors (
  id bigint not null,
  name text not null,
  blood_type text not null,
  governorate text,
  area text,
  phone text not null,
  last_donation_date date,
  created_at timestamptz default now() not null,
  token text
);
create table if not exists public.pharmacies (
  code text not null,
  name text not null,
  area text not null,
  phone text not null,
  open24 boolean default false not null,
  from_time text,
  to_time text,
  created_at timestamptz default now() not null
);
create table if not exists public.pharmacy_stock (
  pharmacy_code text not null,
  drug_id text not null,
  in_stock boolean default false not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.pm_config (
  key text not null,
  value text not null
);
create table if not exists public.pm_listings (
  id uuid default gen_random_uuid() not null,
  user_id uuid not null,
  kind text default 'خرز'::text not null,
  material text not null,
  quantity numeric not null,
  price numeric,
  city text not null,
  area text,
  description text,
  contact_phone text,
  images jsonb default '[]'::jsonb not null,
  status text default 'available'::text not null,
  views integer default 0 not null,
  created_at timestamptz default now() not null,
  updated_at timestamptz default now() not null
);
create table if not exists public.pm_sessions (
  token text not null,
  user_id uuid not null,
  created_at timestamptz default now() not null,
  expires_at timestamptz default (now() + '120 days'::interval) not null
);
create table if not exists public.pm_users (
  id uuid default gen_random_uuid() not null,
  name text not null,
  phone text not null,
  pass_hash text not null,
  city text,
  is_active boolean default false not null,
  active_until timestamptz,
  created_at timestamptz default now() not null
);
create table if not exists public.requests (
  id bigint not null,
  blood_type text not null,
  units integer default 1 not null,
  hospital text not null,
  address text,
  contact_phone text not null,
  note text,
  status text default 'open'::text not null,
  created_at timestamptz default now() not null
);
create table if not exists public.rest_orders (
  id bigint default nextval('rest_orders_id_seq'::regclass) not null,
  order_ref text not null,
  created_at timestamptz default now() not null,
  shop text default 'abu-hanafi'::text not null,
  customer_name text,
  customer_phone text,
  address text,
  notes text,
  items jsonb default '[]'::jsonb not null,
  items_count integer default 0 not null,
  total numeric default 0 not null,
  channel text default 'site'::text not null,
  is_demo boolean default false not null,
  status text default 'new'::text not null,
  branch text,
  chain text
);

-- ===================== القيود =====================
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_config_pkey' and conrelid = 'public.bd_config'::regclass) then
    alter table public.bd_config add constraint bd_config_pkey PRIMARY KEY (key);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_donors_pkey' and conrelid = 'public.bd_donors'::regclass) then
    alter table public.bd_donors add constraint bd_donors_pkey PRIMARY KEY (user_id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_hospitals_pkey' and conrelid = 'public.bd_hospitals'::regclass) then
    alter table public.bd_hospitals add constraint bd_hospitals_pkey PRIMARY KEY (user_id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_notifications_pkey' and conrelid = 'public.bd_notifications'::regclass) then
    alter table public.bd_notifications add constraint bd_notifications_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_pledges_pkey' and conrelid = 'public.bd_pledges'::regclass) then
    alter table public.bd_pledges add constraint bd_pledges_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_requests_pkey' and conrelid = 'public.bd_requests'::regclass) then
    alter table public.bd_requests add constraint bd_requests_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_sessions_pkey' and conrelid = 'public.bd_sessions'::regclass) then
    alter table public.bd_sessions add constraint bd_sessions_pkey PRIMARY KEY (token);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_throttle_pkey' and conrelid = 'public.bd_throttle'::regclass) then
    alter table public.bd_throttle add constraint bd_throttle_pkey PRIMARY KEY (bucket);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_users_pkey' and conrelid = 'public.bd_users'::regclass) then
    alter table public.bd_users add constraint bd_users_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'donors_pkey' and conrelid = 'public.donors'::regclass) then
    alter table public.donors add constraint donors_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pharmacies_pkey' and conrelid = 'public.pharmacies'::regclass) then
    alter table public.pharmacies add constraint pharmacies_pkey PRIMARY KEY (code);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pharmacy_stock_pkey' and conrelid = 'public.pharmacy_stock'::regclass) then
    alter table public.pharmacy_stock add constraint pharmacy_stock_pkey PRIMARY KEY (pharmacy_code, drug_id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_config_pkey' and conrelid = 'public.pm_config'::regclass) then
    alter table public.pm_config add constraint pm_config_pkey PRIMARY KEY (key);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_listings_pkey' and conrelid = 'public.pm_listings'::regclass) then
    alter table public.pm_listings add constraint pm_listings_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_sessions_pkey' and conrelid = 'public.pm_sessions'::regclass) then
    alter table public.pm_sessions add constraint pm_sessions_pkey PRIMARY KEY (token);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_users_pkey' and conrelid = 'public.pm_users'::regclass) then
    alter table public.pm_users add constraint pm_users_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'requests_pkey' and conrelid = 'public.requests'::regclass) then
    alter table public.requests add constraint requests_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'rest_orders_pkey' and conrelid = 'public.rest_orders'::regclass) then
    alter table public.rest_orders add constraint rest_orders_pkey PRIMARY KEY (id);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_users_phone_key' and conrelid = 'public.bd_users'::regclass) then
    alter table public.bd_users add constraint bd_users_phone_key UNIQUE (phone);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_users_phone_key' and conrelid = 'public.pm_users'::regclass) then
    alter table public.pm_users add constraint pm_users_phone_key UNIQUE (phone);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'rest_orders_order_ref_key' and conrelid = 'public.rest_orders'::regclass) then
    alter table public.rest_orders add constraint rest_orders_order_ref_key UNIQUE (order_ref);
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_donors_user_id_fkey' and conrelid = 'public.bd_donors'::regclass) then
    alter table public.bd_donors add constraint bd_donors_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_hospitals_user_id_fkey' and conrelid = 'public.bd_hospitals'::regclass) then
    alter table public.bd_hospitals add constraint bd_hospitals_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_notifications_request_id_fkey' and conrelid = 'public.bd_notifications'::regclass) then
    alter table public.bd_notifications add constraint bd_notifications_request_id_fkey FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_notifications_user_id_fkey' and conrelid = 'public.bd_notifications'::regclass) then
    alter table public.bd_notifications add constraint bd_notifications_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_pledges_donor_id_fkey' and conrelid = 'public.bd_pledges'::regclass) then
    alter table public.bd_pledges add constraint bd_pledges_donor_id_fkey FOREIGN KEY (donor_id) REFERENCES bd_users(id) ON DELETE SET NULL;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_pledges_request_id_fkey' and conrelid = 'public.bd_pledges'::regclass) then
    alter table public.bd_pledges add constraint bd_pledges_request_id_fkey FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_requests_hospital_id_fkey' and conrelid = 'public.bd_requests'::regclass) then
    alter table public.bd_requests add constraint bd_requests_hospital_id_fkey FOREIGN KEY (hospital_id) REFERENCES bd_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_sessions_user_id_fkey' and conrelid = 'public.bd_sessions'::regclass) then
    alter table public.bd_sessions add constraint bd_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_listings_user_id_fkey' and conrelid = 'public.pm_listings'::regclass) then
    alter table public.pm_listings add constraint pm_listings_user_id_fkey FOREIGN KEY (user_id) REFERENCES pm_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'pm_sessions_user_id_fkey' and conrelid = 'public.pm_sessions'::regclass) then
    alter table public.pm_sessions add constraint pm_sessions_user_id_fkey FOREIGN KEY (user_id) REFERENCES pm_users(id) ON DELETE CASCADE;
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_requests_status_check' and conrelid = 'public.bd_requests'::regclass) then
    alter table public.bd_requests add constraint bd_requests_status_check CHECK ((status = ANY (ARRAY['open'::text, 'fulfilled'::text, 'closed'::text])));
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_requests_units_check' and conrelid = 'public.bd_requests'::regclass) then
    alter table public.bd_requests add constraint bd_requests_units_check CHECK (((units >= 1) AND (units <= 20)));
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_requests_urgency_check' and conrelid = 'public.bd_requests'::regclass) then
    alter table public.bd_requests add constraint bd_requests_urgency_check CHECK ((urgency = ANY (ARRAY['normal'::text, 'urgent'::text, 'critical'::text])));
  end if;
end $$;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'bd_users_role_check' and conrelid = 'public.bd_users'::regclass) then
    alter table public.bd_users add constraint bd_users_role_check CHECK ((role = ANY (ARRAY['donor'::text, 'hospital'::text])));
  end if;
end $$;

-- ===================== الفهارس =====================
CREATE INDEX IF NOT EXISTS bd_notifications_created_idx ON public.bd_notifications USING btree (created_at);
CREATE INDEX IF NOT EXISTS bd_notifications_subject_idx ON public.bd_notifications USING btree (subject_id) WHERE ((subject_id IS NOT NULL) AND (paired_at IS NULL));
CREATE INDEX IF NOT EXISTS bd_notifications_unread_idx ON public.bd_notifications USING btree (user_id) WHERE (read_at IS NULL);
CREATE INDEX IF NOT EXISTS bd_notifications_user_idx ON public.bd_notifications USING btree (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS bd_pledges_donor_idx ON public.bd_pledges USING btree (donor_id);
CREATE INDEX IF NOT EXISTS bd_pledges_req_idx ON public.bd_pledges USING btree (request_id);
CREATE UNIQUE INDEX IF NOT EXISTS bd_pledges_uniq ON public.bd_pledges USING btree (request_id, donor_phone);
CREATE INDEX IF NOT EXISTS bd_requests_created_idx ON public.bd_requests USING btree (created_at DESC, id DESC);
CREATE INDEX IF NOT EXISTS bd_requests_hospital_idx ON public.bd_requests USING btree (hospital_id, created_at DESC);
CREATE UNIQUE INDEX IF NOT EXISTS bd_requests_idem_uniq ON public.bd_requests USING btree (hospital_id, idem_key) WHERE (idem_key IS NOT NULL);
CREATE INDEX IF NOT EXISTS bd_requests_open_feed_idx ON public.bd_requests USING btree ((
CASE urgency
    WHEN 'critical'::text THEN 0
    WHEN 'urgent'::text THEN 1
    ELSE 2
END), GREATEST(created_at, COALESCE(reopened_at, created_at)) DESC, id DESC) WHERE (status = 'open'::text);
CREATE INDEX IF NOT EXISTS bd_requests_open_gov_idx ON public.bd_requests USING btree (hospital_id, governorate) WHERE (status = 'open'::text);
CREATE INDEX IF NOT EXISTS bd_requests_open_idx ON public.bd_requests USING btree (status, created_at DESC);
CREATE INDEX IF NOT EXISTS bd_requests_open_type_hosp_idx ON public.bd_requests USING btree (blood_type, hospital_id) WHERE (status = 'open'::text);
CREATE INDEX IF NOT EXISTS bd_requests_search_trgm_idx ON public.bd_requests USING gin (search_norm gin_trgm_ops);
CREATE INDEX IF NOT EXISTS bd_requests_type_idx ON public.bd_requests USING btree (blood_type, status);
CREATE INDEX IF NOT EXISTS bd_sessions_expires_idx ON public.bd_sessions USING btree (expires_at);
CREATE INDEX IF NOT EXISTS bd_throttle_reset_idx ON public.bd_throttle USING btree (reset_at);
CREATE UNIQUE INDEX IF NOT EXISTS donors_phone_key ON public.donors USING btree (phone);
CREATE INDEX IF NOT EXISTS pm_listings_city_idx ON public.pm_listings USING btree (city);
CREATE INDEX IF NOT EXISTS pm_listings_created_idx ON public.pm_listings USING btree (created_at DESC);
CREATE INDEX IF NOT EXISTS pm_listings_material_idx ON public.pm_listings USING btree (material);
CREATE INDEX IF NOT EXISTS pm_listings_status_idx ON public.pm_listings USING btree (status);
CREATE INDEX IF NOT EXISTS rest_orders_created_idx ON public.rest_orders USING btree (created_at DESC);

-- ===================== RLS =====================
-- كل الجداول مقفولة: مفيش سياسات، والوصول كله عن طريق الدوال (SECURITY DEFINER).
alter table public.bd_config enable row level security;
alter table public.bd_donors enable row level security;
alter table public.bd_hospitals enable row level security;
alter table public.bd_notifications enable row level security;
alter table public.bd_pledges enable row level security;
alter table public.bd_requests enable row level security;
alter table public.bd_sessions enable row level security;
alter table public.bd_throttle enable row level security;
alter table public.bd_users enable row level security;
alter table public.donors enable row level security;
alter table public.pharmacies enable row level security;
alter table public.pharmacy_stock enable row level security;
alter table public.pm_config enable row level security;
alter table public.pm_listings enable row level security;
alter table public.pm_sessions enable row level security;
alter table public.pm_users enable row level security;
alter table public.requests enable row level security;
alter table public.rest_orders enable row level security;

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
        v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    v_exact := v_exact || format(' and (u.name_norm like %L or d.gov_norm like %L or d.area_norm like %L or lower(coalesce(d.blood_type,'''')) ilike %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or coalesce(u.phone,'''') like %L', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where true' || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select u.created_at, u.id, jsonb_build_object('
       || '''id'', u.id, ''name'', u.name, ''phone'', u.phone, ''blood_type'', d.blood_type,'
       || '''governorate'', d.governorate, ''area'', d.area,'
       || '''last_donation'', d.last_donation, ''created_at'', u.created_at, ''is_active'', u.is_active,'
       || '''pledges'', (select count(*) from public.bd_pledges pl where pl.donor_id = u.id)) as j'
       || ' from public.bd_users u join public.bd_donors d on d.user_id = u.id where true' || v_exact
       || ' order by u.created_at desc, u.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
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
        v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    v_exact := v_exact || format(' and (h.org_norm like %L or h.gov_norm like %L or h.area_norm like %L or h.license_norm like %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', '%' || t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or coalesce(u.phone,'''') like %L or coalesce(h.contact_phone,'''') like %L',
                                   '%' || t || '%', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id where true' || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.verified, x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select h.verified, u.created_at, u.id, jsonb_build_object('
       || '''id'', u.id, ''org_name'', h.org_name, ''kind'', h.kind, ''phone'', u.phone,'
       || '''governorate'', h.governorate, ''area'', h.area, ''license_no'', h.license_no,'
       || '''verified'', h.verified, ''is_active'', u.is_active, ''created_at'', u.created_at,'
       || '''requests'', (select count(*) from public.bd_requests r where r.hospital_id = u.id)) as j'
       || ' from public.bd_hospitals h join public.bd_users u on u.id = h.user_id where true' || v_exact
       || ' order by h.verified, u.created_at desc, u.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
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
  /* ذرّي: تزويد ومقارنة في خطوة واحدة (جولة ٢٥٤) */
  if public.bd_throttle_hit(v_bucket, 900) > 10 then return false; end if;
  select value into v_hash from public.bd_config where key = 'admin_code_hash';
  if v_hash is not null and extensions.crypt(coalesce(p_code,''), v_hash) = v_hash then
    perform public.bd_throttle_clear(v_bucket);
    return true;
  end if;
  return false;
end $function$;
CREATE OR REPLACE FUNCTION public.bd_admin_requests(p_code text, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_total bigint; v_lim int; v_off int; v_tokens text[];
        v_blob text := ''; v_exact text := ''; t text; i int;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 200), 500));
  v_off := greatest(0, coalesce(p_offset, 0));
  v_tokens := public.bd_q_tokens(p_q);
  for i in 1 .. coalesce(cardinality(v_tokens), 0) loop
    t := v_tokens[i];
    /* شرط «لازم» على العمود المجمّع: بيتنفّذ بفهرس trigram */
    v_blob := v_blob || format(' and r.search_norm like %L', '%' || t || '%');
    /* ونفس شروط البحث القديمة بالحرف (كل كلمة تلاقي مكان في أي عمود).
       شرط «أرقام» بيتقرر مرة واحدة للكلمة، مش لكل صف. */
    v_exact := v_exact || format(' and (r.name_norm like %L or r.gov_norm like %L'
                                 || ' or r.area_norm like %L or r.blood_type ilike %L',
                                 '%' || t || '%', '%' || t || '%', '%' || t || '%', t || '%');
    if t ~ '^[0-9]+$' then
      v_exact := v_exact || format(' or r.contact_phone like %L', '%' || t || '%');
    end if;
    v_exact := v_exact || ')';
  end loop;
  execute 'select count(*) from public.bd_requests r where true' || v_blob || v_exact
    into v_total;
  execute 'select coalesce(jsonb_agg(x.j order by x.created_at desc, x.id desc), ''[]''::jsonb) from ('
       || 'select r.created_at, r.id, jsonb_build_object('
       || '''id'', r.id, ''blood_type'', r.blood_type, ''units'', r.units, ''hospital_name'', r.hospital_name,'
       || '''governorate'', r.governorate, ''area'', r.area, ''address'', r.address,'
       || '''contact_phone'', r.contact_phone, ''note'', r.note, ''urgency'', r.urgency, ''status'', r.status,'
       || '''created_at'', r.created_at,'
       || '''pledges'', (select count(*) from public.bd_pledges pl where pl.request_id = r.id),'
       || '''hospital_verified'', (select h.verified from public.bd_hospitals h where h.user_id = r.hospital_id)) as j'
       || ' from public.bd_requests r where true' || v_blob || v_exact
       || ' order by r.created_at desc, r.id desc limit ' || v_lim || ' offset ' || v_off || ') x'
    into out;
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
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
  if v_old is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if v_old = p_status then
    /* مفيش تغيير حقيقي: مفيش إشعارات ولا لمس للتواريخ */
    return jsonb_build_object('ok', true, 'back', 0);
  end if;

  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = v_id;

  /* المستشفى صاحبة الطلب: لازم تعرف إن الإدارة غيّرت حالة طلبها */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select r.hospital_id, 'request_status',
         case when p_status = 'fulfilled' then 'الإدارة قفلت طلبك: اتغطى'
              when p_status = 'closed' then 'الإدارة قفلت طلبك'
              else 'طلبك رجع مفتوح' end,
         'طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || ') — ' || r.governorate || ' ' ||
         case when p_status = 'open' then 'رجع ظاهر للمتبرعين تاني.'
              else 'اتقفل ومش هيظهر للمتبرعين تاني. لو ده مش صح كلم إدارة المنصة.' end,
         r.id
    from public.bd_requests r where r.id = v_id;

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
CREATE OR REPLACE FUNCTION public.bd_admin_set_user_active(p_code text, p_id text, p_active boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid; v_was boolean; v_n int := 0; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select is_active into v_was from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  if coalesce(p_active, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id)
    select pl.donor_id, 'request_closed', 'الطلب اتوقف مؤقتًا',
           max(r.hospital_name) || ' — ' ||
           case when count(distinct r.id) = 1
                then 'طلب ' || max(r.blood_type) || ' (' || public.bd_units_text(max(r.units)) || ')'
                else public.bd_ar(count(distinct r.id)::text) || ' طلبات: اتوقفوا مؤقتًا' end ||
           '، مش محتاج تروح.', null::uuid, v_id
      from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
     where r.hospital_id = v_id and r.status = 'open' and pl.donor_id is not null
     group by pl.donor_id;
    get diagnostics v_n = row_count;
  elsif coalesce(p_active, true) = true and coalesce(v_was, false) = false then
    v_back := public.bd_notify_return(v_id);
  end if;
  update public.bd_users set is_active = coalesce(p_active, true) where id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n, 'back', v_back);
end $function$;
CREATE OR REPLACE FUNCTION public.bd_admin_stats(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare out jsonb; v_req bigint := 0; v_open bigint := 0; v_ful bigint := 0; v_vis bigint := 0;
        v_by_type jsonb := '{}'::jsonb; v_by_gov jsonb := '{}'::jsonb;
        r record; v_t bigint; v_g bigint;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  /* مسحة واحدة: كل الأرقام وخريطتي الفصايل والمحافظات من نفس التجميع */
  for r in
    with ok as materialized (
      select h.user_id from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
       where h.verified and u.is_active)
    select q.blood_type, q.governorate, q.status, q.vis, count(*) as n
      from (select r2.blood_type, r2.governorate, r2.status,
                   (r2.hospital_id in (select user_id from ok)) as vis
              from public.bd_requests r2) q
     group by 1, 2, 3, 4
  loop
    v_req := v_req + r.n;
    if r.status = 'open' then
      v_open := v_open + r.n;
      if r.vis then v_vis := v_vis + r.n; end if;
      v_t := coalesce((v_by_type ->> r.blood_type)::bigint, 0) + r.n;
      v_by_type := jsonb_set(v_by_type, array[r.blood_type], to_jsonb(v_t));
      v_g := coalesce((v_by_gov ->> r.governorate)::bigint, 0) + r.n;
      v_by_gov := jsonb_set(v_by_gov, array[r.governorate], to_jsonb(v_g));
    elsif r.status = 'fulfilled' then
      v_ful := v_ful + r.n;
    end if;
  end loop;
  select jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'donors_ready', (select count(*) from public.bd_donors d join public.bd_users u on u.id = d.user_id
                      where u.is_active and (d.last_donation is null or d.last_donation <= public.bd_today() - 90)),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', v_req,
    'open_requests', v_open,
    'open_requests_visible', v_vis,
    'fulfilled', v_ful,
    'pledges', (select count(*) from public.bd_pledges),
    'last_scrub', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub:done'),
    'last_scrub_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:pledges_scrub'),
    'last_cleanup', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup:done'),
    'last_cleanup_try', (select nullif(value,'')::jsonb from public.bd_config where key='job:notifications_cleanup'),
    'by_type', v_by_type,
    'by_gov', v_by_gov
  ) into out;
  return jsonb_build_object('ok', true, 'stats', out);
end $function$;
CREATE OR REPLACE FUNCTION public.bd_admin_verify(p_code text, p_id text, p_verified boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_id uuid; v_was boolean; v_n int := 0; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select verified into v_was from public.bd_hospitals where user_id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'المستشفى مش موجود'); end if;

  /* المستشفى نفسها: إشعار واحد على كل تغيير في حالة التوثيق */
  if coalesce(p_verified, true) = true and coalesce(v_was, false) = false then
    insert into public.bd_notifications(user_id, kind, title, body)
    values (v_id, 'account', 'حسابك اتفعّل',
      'مستشفاك اتفعّلت. تقدر تنشر طلبات دم، والمتبرعين المتوافقين هيشوفوها.');
  elsif coalesce(p_verified, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body)
    values (v_id, 'account', 'حسابك محتاج تفعيل تاني',
      'حساب المستشفى رجع للمراجعة. الطلبات المفتوحة مش هتظهر للمتبرعين لحد ما يتم التفعيل.');
  end if;

  if coalesce(p_verified, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id)
    select pl.donor_id, 'request_closed', 'الطلب اتوقف مؤقتًا',
           max(r.hospital_name) || ' — ' ||
           case when count(distinct r.id) = 1
                then 'طلب ' || max(r.blood_type) || ' (' || public.bd_units_text(max(r.units)) || ')'
                else public.bd_ar(count(distinct r.id)::text) || ' طلبات: اتوقفوا مؤقتًا' end ||
           '، مش محتاج تروح.', null::uuid, v_id
      from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
     where r.hospital_id = v_id and r.status = 'open' and pl.donor_id is not null
     group by pl.donor_id;
    get diagnostics v_n = row_count;
  elsif coalesce(p_verified, true) = true and coalesce(v_was, false) = false then
    v_back := public.bd_notify_return(v_id);
  end if;

  update public.bd_hospitals set verified = coalesce(p_verified, true),
    verified_at = case when coalesce(p_verified, true) then now() else null end
   where user_id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n, 'back', v_back);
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
  /* ذرّي: تزويد ومقارنة في خطوة واحدة — قبل كده كان بيقرا ثم يزوّد (جولة ٢٥٤) */
  if public.bd_throttle_hit(v_bucket, 900) > 5 then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات كتير. استنى ربع ساعة وجرب تاني');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_old, ''), u.pass_hash) then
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
  /* p_hospital_name بقى متجاهَل: الاسم بيتاخد من bd_hospitals.org_name فوق */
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
            h.org_name   /* جولة ١٨١: الاسم من حساب المستشفى نفسه — p_hospital_name من العميل ومش موثوق */,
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
CREATE OR REPLACE FUNCTION public.bd_donor_blocked_reason(p_user_id uuid)
 RETURNS text
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
end $function$;
CREATE OR REPLACE FUNCTION public.bd_donor_json(u bd_users)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare d public.bd_donors; v_days int; v_age int; v_reason text; v_next date;
begin
  select * into d from public.bd_donors where user_id = u.id;
  v_days := public.bd_days_since_donation(d.last_donation);
  v_age := case when d.birth_year is null then null
                else extract(year from public.bd_today())::int - d.birth_year end;
  v_next := case when d.last_donation is null then null else d.last_donation + 90 end;
  v_reason := case
    when v_age is not null and (v_age < 18 or v_age > 65) then 'age'
    when d.weight is not null and d.weight < 50 then 'weight'
    when v_days is not null and v_days < 90 then 'wait'
    else null end;
  return jsonb_build_object(
    'id', u.id, 'role', u.role, 'name', u.name, 'phone', u.phone,
    'is_active', u.is_active, 'created_at', u.created_at,
    'blood_type', d.blood_type, 'governorate', d.governorate, 'area', d.area,
    'birth_year', d.birth_year, 'weight', d.weight, 'last_donation', d.last_donation,
    'next_donation', case when v_reason = 'wait' then v_next end,
    'notes', d.notes, 'days_since', v_days, 'age', v_age,
    'blocked_reason', v_reason,
    'can_donate', (v_reason is null),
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
  /* الحد بقى ذرّي: بنزوّد العدّاد ونقارن بالرقم اللي رجع في نفس الخطوة (upsert
     بقفل صف). قبل كده كنا بنقرا (throttle_over) وبعدين نزوّد في فرع الفشل،
     فمحاولات متزامنة كلها كانت بتقرا صفر وتعدّي (جولة ٢٥٤). */
  if public.bd_throttle_hit(v_bucket, 900) > 8 then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات دخول كتير. استنى ربع ساعة وجرب تاني');
  end if;
  if public.bd_throttle_hit('login:ip:' || v_ip, 900) > 60 then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات دخول كتير. استنى ربع ساعة وجرب تاني');
  end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is null then
    /* نفس رسالة كلمة السر الغلط — عشان ما نكشفش إذا كان الرقم مسجل ولا لأ */
    return jsonb_build_object('ok', false, 'error', 'الرقم أو كلمة السر غلط');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password, ''), u.pass_hash) then
    return jsonb_build_object('ok', false, 'error', 'الرقم أو كلمة السر غلط');
  end if;
  /* كلمة السر صح: من هنا الرسايل تقدر تكون مفصّلة (صاحب الحساب بس بيشوفها) */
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
declare u public.bd_users; d public.bd_donors; out jsonb; v_me jsonb; v_total int := 0;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب متبرع'); end if;
  select * into d from public.bd_donors where user_id = u.id;
  /* العدد الحقيقي للمتوافق (مش عدد الصفوف اللي رجعت، اللي محدود بـ٦٠) */
  select count(*) into v_total
    from public.bd_requests r
   where r.status = 'open'
     and r.hospital_id in (select h.user_id from public.bd_hospitals h
                             join public.bd_users hu on hu.id = h.user_id
                            where h.verified and hu.is_active)
     and public.bd_can_give_to(d.blood_type, r.blood_type);
  /* الترتيب: نفس محافظة المتبرع الأول، وبعدها الاستعجال، وبعدها الأحدث.
     عشان منفرزش كل الصفوف عشان ناخد ٦٠: أعلى ٦٠ بالترتيب العام من الفهرس +
     أعلى ٦٠ من نفس المحافظة، وندمجهم ونرتب ١٢٠ صف بس. أي صف داخل أعلى ٦٠
     عالميًا لازم يكون داخل أعلى ٦٠ في واحد من الفرعين. */
  with a as (
    select r.id, (r.governorate = d.governorate) as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at
      from public.bd_requests r
      join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit 60),
  b as (
    select r.id, true as same_gov,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at
      from public.bd_requests r
      join public.bd_hospitals h on h.user_id = r.hospital_id
      join public.bd_users hu on hu.id = r.hospital_id
     where r.status = 'open' and h.verified and hu.is_active
       and public.bd_can_give_to(d.blood_type, r.blood_type)
       and r.governorate = d.governorate
     order by rank, greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) desc, r.id desc
     limit 60),
  m as (select * from a union select * from b),
  top as (select * from m order by same_gov desc, rank, sort_at desc limit 60)
  select coalesce(jsonb_agg(public.bd_request_json(rr, (select count(*) from public.bd_pledges pl where pl.request_id = rr.id), false)
                            order by t.same_gov desc, t.rank, t.sort_at desc), '[]'::jsonb) into out
    from top t join public.bd_requests rr on rr.id = t.id;
  /* مصدر واحد للحقيقة: نفس اللي بيرجع في bd_me_json */
  v_me := public.bd_donor_json(u);
  return jsonb_build_object('ok', true, 'requests', out, 'total', v_total,
    'can_donate', (v_me->>'can_donate')::boolean,
    'blocked_reason', v_me->'blocked_reason',
    'days_left', (v_me->>'days_left')::int,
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
             'request', public.bd_request_json(r, coalesce(c.n, 0), false)) order by m.created_at desc), '[]'::jsonb)
    into out
    from mine m
    join public.bd_requests r on r.id = m.request_id
    left join cnt c on c.request_id = m.request_id;
  return jsonb_build_object('ok', true, 'pledges', out, 'total', v_total, 'shown', least(v_total, v_lim));
end $function$;
CREATE OR REPLACE FUNCTION public.bd_my_requests(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0, p_status text DEFAULT 'all'::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int; v_status text; v_total bigint;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  /* أي قيمة مش معروفة = كل الطلبات (مش خطأ) */
  v_status := case when p_status in ('open','fulfilled','closed') then p_status else null end;
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb),
         coalesce(max(x.total), 0) into out, v_total
    from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false)
             || jsonb_build_object('pledges_ok',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and public.bd_can_give_to(pl.blood_type, r.blood_type)),
                  'pledges_ready',
                  (select count(*) from public.bd_pledges pl
                    where pl.request_id = r.id and pl.donor_id is not null
                      and public.bd_can_give_to(pl.blood_type, r.blood_type)
                      and public.bd_donor_blocked_reason(pl.donor_id) is null)) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id,
           count(*) over () as total
      from public.bd_requests r
     where r.hospital_id = u.id and (v_status is null or r.status = v_status)
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  if jsonb_array_length(out) = 0 then
    select count(*) into v_total from public.bd_requests r
     where r.hospital_id = u.id and (v_status is null or r.status = v_status);
  end if;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', v_total,
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;
CREATE OR REPLACE FUNCTION public.bd_norm_ar(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  /* تطبيع عربي: تشيل التشكيل والتطويل، توحّد الهمزات والياء والتاء المربوطة،
     تحوّل الأرقام العربية ← إنجليزي، وتضغط المسافات */
  select btrim(regexp_replace(
           translate(
             regexp_replace(lower(coalesce(p, '')), E'[\u0640\u064B-\u0652]', '', 'g'),
             'أإآٱىةؤئ٠١٢٣٤٥٦٧٨٩۰۱۲۳۴۵۶۷۸۹',
             'اااايهوي01234567890123456789'),
           '\s+', ' ', 'g'));
$function$;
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
CREATE OR REPLACE FUNCTION public.bd_notify_request_return(p_request uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ids uuid[]; v_users uuid[]; v_n int := 0; v_row public.bd_requests;
begin
  /* إشعارات القفلة اللي لسه ما اتردّتش على الطلب ده (مش إشعارات إيقاف المستشفى:
     دي request_id فيها null وsubject_id فيه حساب المستشفى) */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where request_id = p_request and kind = 'request_closed'
       and paired_at is null and subject_id is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select * into v_row from public.bd_requests where id = p_request;
  if v_row.id is null then return 0; end if;
  insert into public.bd_notifications(user_id, kind, title, body, request_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(nullif(trim(v_row.hospital_name), ''), 'المستشفى') || ' — طلب ' || v_row.blood_type ||
         ' (' || public.bd_units_text(v_row.units) || '): الطلب رجع ومحتاج متبرعين تاني. استعدادك لسه مسجل عند المستشفى — لو مش هتقدر تروح، الغِ استعدادك من صفحة الطلب.',
         p_request, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl where pl.request_id = p_request and pl.donor_id = u);
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $function$;
CREATE OR REPLACE FUNCTION public.bd_notify_return(p_hospital uuid)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_ids uuid[]; v_users uuid[]; v_name text; v_n int := 0;
begin
  /* القفل جوه subquery: for update ممنوع مع aggregate في نفس المستوى */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where subject_id = p_hospital and kind = 'request_closed' and paired_at is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select coalesce(nullif(trim(org_name), ''), 'المستشفى') into v_name
    from public.bd_hospitals where user_id = p_hospital;
  /* paired_at = now() على إشعار الرجوع نفسه: عشان ما يتقراش هو كمان كإشعار
     «مستني رجوع» في المرة الجاية (كان بيتبعت رجوع لكل رجوع → تكرار) */
  insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(v_name, 'المستشفى') || ' — الطلبات رجعت تاني ومحتاجة متبرعين. استعدادك لسه مسجل عند المستشفى — لو مش هتقدر تروح، الغِ استعدادك من صفحة الطلب.',
         null::uuid, p_hospital, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl
                   join public.bd_requests r on r.id = pl.request_id
                  where pl.donor_id = u and r.hospital_id = p_hospital and r.status = 'open');
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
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
  if public.bd_throttle_hit('pledge:ip:' || v_ip, 3600) > 300 then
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
CREATE OR REPLACE FUNCTION public.bd_public_request(p_id text, p_token text DEFAULT ''::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare r public.bd_requests; h public.bd_hospitals; n int; v_id uuid; u public.bd_users; v_mine boolean := false;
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
  /* «هل أنا سجلت في الطلب ده؟» بدل ما التطبيق ينزّل كل استعدادات المتبرع */
  if coalesce(p_token, '') <> '' then
    u := public.bd_auth(p_token);
    if u.id is not null and u.role = 'donor' then
      select exists(select 1 from public.bd_pledges pl
                     where pl.request_id = v_id and pl.donor_id = u.id) into v_mine;
    end if;
  end if;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, n),
    'hospital_verified', coalesce(h.verified,false), 'hospital_kind', h.kind, 'mine', v_mine);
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
   where r.status = 'open'
     and r.hospital_id in (select h.user_id from public.bd_hospitals h
                             join public.bd_users hu on hu.id = h.user_id
                            where h.verified and hu.is_active)
     and (p_type is null or p_type = '' or r.blood_type = p_type)
     and (p_gov is null or p_gov = '' or r.governorate = p_gov);
  select coalesce(jsonb_agg(x.j order by x.rank, x.sort_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false) as j,
           case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end as rank,
           greatest(r.created_at, coalesce(r.reopened_at, r.created_at)) as sort_at, r.id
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
CREATE OR REPLACE FUNCTION public.bd_q_tokens(p text)
 RETURNS text[]
 LANGUAGE sql
 IMMUTABLE
 SET search_path TO 'public'
AS $function$
  select coalesce(array_agg(t), '{}'::text[])
    from unnest(string_to_array(public.bd_norm_ar(p), ' ')) t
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
  /* ذرّي: تزويد ومقارنة في خطوة واحدة (جولة ٢٥٤) */
  if public.bd_throttle_hit('reg:ip:' || v_ip, 3600) > 60 then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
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
CREATE OR REPLACE FUNCTION public.bd_register_hospital(p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_phone text; v_contact text; u public.bd_users; v_token text; v_ip text;
begin
  v_ip := public.bd_client_ip();
  /* ذرّي: تزويد ومقارنة في خطوة واحدة (جولة ٢٥٤) */
  if public.bd_throttle_hit('reg:ip:' || v_ip, 3600) > 60 then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات تسجيل كتير من الشبكة دي. استنى شوية وجرب تاني');
  end if;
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
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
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
    return jsonb_build_object('ok', false, 'error', 'مش قادرين نكمل التسجيل بالرقم ده — جرّب تدخل أو كلم الدعم.');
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
CREATE OR REPLACE FUNCTION public.bd_request_json(r bd_requests, p_pledges bigint DEFAULT 0, p_full boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select jsonb_build_object(
    'id', r.id, 'blood_type', r.blood_type, 'units', r.units,
    'hospital_name', r.hospital_name, 'governorate', r.governorate, 'area', r.area,
    'urgency', r.urgency, 'status', r.status, 'created_at', r.created_at,
    'reopened_at', r.reopened_at, 'pledges', p_pledges
  ) || case when p_full then jsonb_build_object(
    'patient_name', r.patient_name, 'address', r.address,
    'contact_phone', r.contact_phone, 'note', r.note
  ) else '{}'::jsonb end;
$function$;
CREATE OR REPLACE FUNCTION public.bd_request_pledges(p_token text, p_id text, p_limit integer DEFAULT 200, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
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
     and public.bd_can_give_to(pl.blood_type, r.blood_type)
     and public.bd_donor_blocked_reason(pl.donor_id) is null;
  select coalesce(jsonb_agg(jsonb_build_object(
           'name', t.donor_name,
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
end $function$;
CREATE OR REPLACE FUNCTION public.bd_sessions_cleanup()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_n int;
begin
  /* يوم سماح بعد الانتهاء: لو حد فتح التطبيق بالظبط وقت الحدود مايتطردش بالغلط */
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  get diagnostics v_n = row_count;
  return jsonb_build_object('removed', v_n);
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
declare v_open bigint; v_govs bigint; v_ful bigint;
begin
  /* عدد الطلبات المفتوحة المحسوبة + عدد المحافظات اللي فيها طلبات — مسحة واحدة */
  with ok as materialized (
    select h.user_id from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where h.verified and u.is_active),
  g as (
    select r.governorate, count(*) c
      from public.bd_requests r
     where r.status = 'open' and r.hospital_id in (select user_id from ok)
     group by 1)
  select coalesce(sum(c), 0), count(*) into v_open, v_govs from g;
  select count(*) into v_ful from public.bd_requests where status = 'fulfilled';
  return jsonb_build_object('ok', true,
    'donors', (select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where u.is_active),
    'hospitals', (select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
                   where h.verified and u.is_active),
    'open_requests', v_open,
    'fulfilled', v_ful,
    'governorates', v_govs);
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
declare u public.bd_users; r public.bd_requests; v_n int; v_name text; v_rid uuid; v_count int;
begin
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
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  values (r.hospital_id, 'unpledge',
          coalesce(nullif(v_name, ''), u.name, 'متبرع') || ' لغى استعداده',
          'طلب ' || r.blood_type || ' — ' || public.bd_units_text(r.units) ||
            coalesce(' · ' || nullif(trim(coalesce(r.area, '')), ''), ''),
          r.id);
  select count(*) into v_count from public.bd_pledges where request_id = v_rid;
  return jsonb_build_object('ok', true, 'pledges', v_count);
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
  /* الفصيلة الجديدة تروح للاستعدادات اللي مسجلها، عشان المستشفى متشوفش فصيلة قديمة */
  update public.bd_pledges set blood_type = p_blood
   where donor_id = u.id and blood_type is distinct from p_blood;
  return jsonb_build_object('ok', true, 'user', public.bd_donor_json(u));
end $function$;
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
CREATE OR REPLACE FUNCTION public.donor_delete(p_token text)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  delete from donors where token = p_token and p_token is not null and length(p_token) >= 16;
  return found;
end $function$;
CREATE OR REPLACE FUNCTION public.donor_register(p_phone text, p_name text, p_type text, p_gov text, p_area text, p_last date)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
declare v_id bigint; v_token text;
begin
  if p_phone is null or length(p_phone) < 10 then
    raise exception 'phone required';
  end if;

  select id into v_id from donors where phone = p_phone limit 1;

  if v_id is not null then
    v_token := replace(gen_random_uuid()::text, '-', '');
    update donors
       set name = p_name, blood_type = p_type, governorate = p_gov, area = p_area,
           last_donation_date = p_last, token = v_token
     where id = v_id;
    return jsonb_build_object('id', v_id, 'token', v_token);
  end if;

  v_token := replace(gen_random_uuid()::text, '-', '');
  insert into donors(name, blood_type, governorate, area, phone, last_donation_date, token)
    values (p_name, p_type, p_gov, p_area, p_phone, p_last, v_token)
    returning id into v_id;
  return jsonb_build_object('id', v_id, 'token', v_token);
end $function$;
CREATE OR REPLACE FUNCTION public.donor_update_last(p_token text, p_date date)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  update donors set last_donation_date = p_date where token = p_token and p_token is not null and length(p_token) >= 16;
  return found;
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_activate(p_code text, p_user_id uuid, p_months integer DEFAULT 1)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text; u public.pm_users;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  update public.pm_users set
    is_active = true,
    active_until = greatest(coalesce(active_until, now()), now()) + (greatest(coalesce(p_months,1),1) || ' months')::interval
  where id = p_user_id returning * into u;
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'المستخدم مش موجود'); end if;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_check(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'stats', jsonb_build_object(
    'users', (select count(*) from public.pm_users),
    'active_users', (select count(*) from public.pm_users where is_active),
    'listings', (select count(*) from public.pm_listings),
    'available', (select count(*) from public.pm_listings where status='available')
  ));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_config(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'config', public.pm_public_config());
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_deactivate(p_code text, p_user_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text; u public.pm_users;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  update public.pm_users set is_active = false, active_until = now() where id = p_user_id returning * into u;
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'المستخدم مش موجود'); end if;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_delete_listing(p_code text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  delete from public.pm_listings where id = p_id;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_listings(p_code text, p_q text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'listings', (
    select coalesce(jsonb_agg(public.pm_listing_json(l, u.name, u.phone) order by l.created_at desc), '[]'::jsonb)
    from public.pm_listings l join public.pm_users u on u.id = l.user_id
    where p_q is null or p_q = '' or l.material ilike '%'||p_q||'%' or u.name ilike '%'||p_q||'%' or l.city ilike '%'||p_q||'%'
  ));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_set_config(p_code text, p_key text, p_value text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  if p_key not in ('monthly_fee','vodafone_cash','whatsapp','app_name','enforce_subscription','grace_days') then
    return jsonb_build_object('ok', false, 'error', 'مفتاح غير مسموح');
  end if;
  insert into public.pm_config(key, value) values (p_key, coalesce(p_value,''))
  on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_subs(p_code text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true,
    'grace_days', (select value from public.pm_config where key='grace_days'),
    'expiring', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone,
        'active_until', u.active_until,
        'grace_until', u.active_until + public.pm_grace_interval(),
        'in_grace', (u.active_until < now())
      ) order by u.active_until), '[]'::jsonb)
      from public.pm_users u
      where u.is_active
        and u.active_until is not null
        and u.active_until + public.pm_grace_interval() > now()
        and u.active_until <= now() + interval '7 days'
    ),
    'expired', (
      select coalesce(jsonb_agg(jsonb_build_object(
        'id', u.id, 'name', u.name, 'phone', u.phone,
        'active_until', u.active_until,
        'grace_until', u.active_until + public.pm_grace_interval(),
        'in_grace', false
      ) order by u.active_until desc), '[]'::jsonb)
      from public.pm_users u
      where u.active_until is not null
        and u.active_until + public.pm_grace_interval() <= now()
    ),
    'active_count', (select count(*) from public.pm_users where is_active and (active_until is null or active_until + public.pm_grace_interval() > now())),
    'expired_count', (select count(*) from public.pm_users where active_until is not null and active_until + public.pm_grace_interval() <= now())
  );
end $function$;
CREATE OR REPLACE FUNCTION public.pm_admin_users(p_code text, p_q text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'users', (
    select coalesce(jsonb_agg(jsonb_build_object(
      'id', u.id, 'name', u.name, 'phone', u.phone, 'city', u.city,
      'is_active', u.is_active, 'active_until', u.active_until, 'created_at', u.created_at,
      'listings', (select count(*) from public.pm_listings l where l.user_id = u.id)
    ) order by u.created_at desc), '[]'::jsonb)
    from public.pm_users u
    where p_q is null or p_q = '' or u.name ilike '%'||p_q||'%' or u.phone ilike '%'||p_q||'%'
  ));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_auth(p_token text)
 RETURNS pm_users
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  if coalesce(p_token,'') = '' then return null; end if;
  select us.* into u
    from public.pm_sessions s join public.pm_users us on us.id = s.user_id
   where s.token = p_token and s.expires_at > now();
  return u;
end $function$;
CREATE OR REPLACE FUNCTION public.pm_change_password(p_token text, p_old text, p_new text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_old,''), u.pass_hash) then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر القديمة غلط');
  end if;
  if length(coalesce(p_new,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر الجديدة قصيرة'); end if;
  update public.pm_users set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf')) where id = u.id;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_create_listing(p_token text, p_kind text, p_material text, p_quantity numeric, p_price numeric, p_city text, p_area text, p_description text, p_contact_phone text, p_images jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users; l public.pm_listings;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  if not (u.is_active and (u.active_until is null or u.active_until + public.pm_grace_interval() > now())) then
    return jsonb_build_object('ok', false, 'error', 'حسابك لسه مش مفعّل. فعّل اشتراكك الأول عشان تقدر تنشر إعلان.', 'need_activation', true);
  end if;
  if coalesce(trim(p_material),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار نوع البلاستيك'); end if;
  if p_quantity is null or p_quantity <= 0 then return jsonb_build_object('ok', false, 'error', 'اكتب الكمية بالطن'); end if;
  if coalesce(trim(p_city),'') = '' then return jsonb_build_object('ok', false, 'error', 'اختار المحافظة'); end if;
  if coalesce(public.pm_norm_phone(p_contact_phone), u.phone) is null then
    return jsonb_build_object('ok', false, 'error', 'اكتب رقم للتواصل');
  end if;
  insert into public.pm_listings(user_id, kind, material, quantity, price, city, area, description, contact_phone, images)
  values (u.id, coalesce(nullif(trim(p_kind),''), 'خرز'), trim(p_material), p_quantity, p_price,
          trim(p_city), nullif(trim(coalesce(p_area,'')), ''), nullif(trim(coalesce(p_description,'')), ''),
          coalesce(public.pm_norm_phone(p_contact_phone), u.phone),
          coalesce(p_images, '[]'::jsonb))
  returning * into l;
  return jsonb_build_object('ok', true, 'id', l.id);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_delete_listing(p_token text, p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  delete from public.pm_listings where id = p_id and user_id = u.id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الإعلان مش بتاعك أو مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_grace_interval()
 RETURNS interval
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select (greatest(coalesce(nullif((select value from public.pm_config where key='grace_days'),''),'5')::numeric, 0) || ' days')::interval;
$function$;
CREATE OR REPLACE FUNCTION public.pm_listing(p_id uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare l public.pm_listings; u public.pm_users;
begin
  select * into l from public.pm_listings where id = p_id;
  if l.id is null then return jsonb_build_object('ok', false, 'error', 'الإعلان مش موجود'); end if;
  select * into u from public.pm_users where id = l.user_id;
  update public.pm_listings set views = views + 1 where id = p_id;
  return jsonb_build_object('ok', true,
    'listing', public.pm_listing_json(l, u.name, u.phone) || jsonb_build_object('owner_id', u.id, 'owner_since', u.created_at));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_listing_json(l pm_listings, owner_name text, owner_phone text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select jsonb_build_object(
    'id', l.id,
    'kind', l.kind,
    'material', l.material,
    'quantity', l.quantity,
    'price', l.price,
    'city', l.city,
    'area', l.area,
    'description', l.description,
    'contact_phone', coalesce(l.contact_phone, owner_phone),
    'images', l.images,
    'status', l.status,
    'views', l.views,
    'created_at', l.created_at,
    'updated_at', l.updated_at,
    'owner_name', owner_name
  );
$function$;
CREATE OR REPLACE FUNCTION public.pm_login(p_phone text, p_password text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_phone text; u public.pm_users; v_token text;
begin
  v_phone := public.pm_norm_phone(p_phone);
  select * into u from public.pm_users where phone = v_phone;
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مفيش حساب بالرقم ده'); end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password,''), u.pass_hash) then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر غلط');
  end if;
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.pm_sessions(token, user_id) values (v_token, u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_logout(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
begin
  delete from public.pm_sessions where token = p_token;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_me(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_my_listings(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  return jsonb_build_object('ok', true, 'listings', (
    select coalesce(jsonb_agg(public.pm_listing_json(l, u.name, u.phone) order by l.created_at desc), '[]'::jsonb)
    from public.pm_listings l where l.user_id = u.id
  ));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_norm_phone(p text)
 RETURNS text
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select case
    when p is null then null
    else (
      with d as (select regexp_replace(p, '[^0-9]', '', 'g') as v)
      select case
        when d.v like '0020%' then '0' || substr(d.v, 5)
        when d.v like '20%' and length(d.v) = 12 then '0' || substr(d.v, 3)
        when length(d.v) = 10 and d.v like '1%' then '0' || d.v
        else d.v
      end from d
    )
  end;
$function$;
CREATE OR REPLACE FUNCTION public.pm_public_config()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'monthly_fee', coalesce((select value from public.pm_config where key='monthly_fee'), '1000'),
    'vodafone_cash', coalesce((select value from public.pm_config where key='vodafone_cash'), ''),
    'whatsapp', coalesce((select value from public.pm_config where key='whatsapp'), ''),
    'app_name', coalesce((select value from public.pm_config where key='app_name'), 'سوق البلاستيك'),
    'enforce_subscription', coalesce((select value from public.pm_config where key='enforce_subscription'), '0'),
    'grace_days', coalesce((select value from public.pm_config where key='grace_days'), '5')
  );
$function$;
CREATE OR REPLACE FUNCTION public.pm_register(p_name text, p_phone text, p_password text, p_city text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare v_phone text; u public.pm_users; v_token text;
begin
  v_phone := public.pm_norm_phone(p_phone);
  if coalesce(trim(p_name),'') = '' then return jsonb_build_object('ok', false, 'error', 'اكتب اسمك'); end if;
  if v_phone is null or length(v_phone) < 10 then return jsonb_build_object('ok', false, 'error', 'رقم الموبايل مش مظبوط'); end if;
  if length(coalesce(p_password,'')) < 6 then return jsonb_build_object('ok', false, 'error', 'كلمة السر لازم ٦ حروف أو أرقام على الأقل'); end if;
  if exists (select 1 from public.pm_users where phone = v_phone) then
    return jsonb_build_object('ok', false, 'error', 'الرقم ده متسجل قبل كده، ادخل بكلمة السر');
  end if;
  insert into public.pm_users(name, phone, pass_hash, city)
  values (trim(p_name), v_phone, extensions.crypt(p_password, extensions.gen_salt('bf')), nullif(trim(coalesce(p_city,'')), ''))
  returning * into u;
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.pm_sessions(token, user_id) values (v_token, u.id);
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_search(p_material text DEFAULT NULL::text, p_city text DEFAULT NULL::text, p_kind text DEFAULT NULL::text, p_min numeric DEFAULT NULL::numeric, p_max numeric DEFAULT NULL::numeric, p_q text DEFAULT NULL::text, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select coalesce(jsonb_agg(x order by created_at desc), '[]'::jsonb)
  from (
    select public.pm_listing_json(l, u.name, u.phone) as x, l.created_at
    from public.pm_listings l join public.pm_users u on u.id = l.user_id
    where l.status = 'available'
      and (coalesce((select value from public.pm_config where key='enforce_subscription'),'0') <> '1'
           or (u.is_active and (u.active_until is null or u.active_until + public.pm_grace_interval() > now())))
      and (p_material is null or p_material = '' or p_material = 'الكل' or l.material = p_material)
      and (p_city is null or p_city = '' or p_city = 'كل المحافظات' or l.city = p_city)
      and (p_kind is null or p_kind = '' or p_kind = 'الكل' or l.kind = p_kind)
      and (p_min is null or l.price is null or l.price >= p_min)
      and (p_max is null or l.price is null or l.price <= p_max)
      and (p_q is null or p_q = '' or l.description ilike '%'||p_q||'%' or l.material ilike '%'||p_q||'%' or l.area ilike '%'||p_q||'%')
    order by l.created_at desc
    limit least(coalesce(p_limit,40), 100) offset greatest(coalesce(p_offset,0),0)
  ) s;
$function$;
CREATE OR REPLACE FUNCTION public.pm_set_listing_status(p_token text, p_id uuid, p_status text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  if p_status not in ('available','sold') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  update public.pm_listings set status = p_status, updated_at = now() where id = p_id and user_id = u.id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الإعلان مش بتاعك أو مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_stats()
 RETURNS jsonb
 LANGUAGE sql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
  select jsonb_build_object(
    'listings', (select count(*) from public.pm_listings where status='available'),
    'users', (select count(*) from public.pm_users),
    'cities', (select count(distinct city) from public.pm_listings where status='available')
  );
$function$;
CREATE OR REPLACE FUNCTION public.pm_update_listing(p_token text, p_id uuid, p_kind text, p_material text, p_quantity numeric, p_price numeric, p_city text, p_area text, p_description text, p_contact_phone text, p_images jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول');
  end if;
  update public.pm_listings set
    kind = coalesce(nullif(trim(coalesce(p_kind,'')),''), kind),
    material = coalesce(nullif(trim(coalesce(p_material,'')),''), material),
    quantity = coalesce(p_quantity, quantity),
    price = p_price,
    city = coalesce(nullif(trim(coalesce(p_city,'')),''), city),
    area = p_area,
    description = p_description,
    contact_phone = coalesce(public.pm_norm_phone(p_contact_phone), contact_phone),
    images = coalesce(p_images, images),
    updated_at = now()
  where id = p_id and user_id = u.id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الإعلان مش بتاعك أو مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;
CREATE OR REPLACE FUNCTION public.pm_update_profile(p_token text, p_name text, p_city text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions', 'pg_temp'
AS $function$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  update public.pm_users set
    name = coalesce(nullif(trim(coalesce(p_name,'')), ''), name),
    city = coalesce(nullif(trim(coalesce(p_city,'')), ''), city)
  where id = u.id returning * into u;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $function$;
CREATE OR REPLACE FUNCTION public.pm_user_json(u pm_users)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
AS $function$
  select jsonb_build_object(
    'id', u.id,
    'name', u.name,
    'phone', u.phone,
    'city', u.city,
    'is_active', u.is_active,
    'active_until', u.active_until,
    'created_at', u.created_at
  );
$function$;
CREATE OR REPLACE FUNCTION public.rls_auto_enable()
 RETURNS event_trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog', 'pg_temp'
AS $function$
DECLARE
  cmd record;
BEGIN
  FOR cmd IN
    SELECT *
    FROM pg_event_trigger_ddl_commands()
    WHERE command_tag IN ('CREATE TABLE', 'CREATE TABLE AS', 'SELECT INTO')
      AND object_type IN ('table','partitioned table')
  LOOP
     IF cmd.schema_name IS NOT NULL AND cmd.schema_name IN ('public') AND cmd.schema_name NOT IN ('pg_catalog','information_schema') AND cmd.schema_name NOT LIKE 'pg_toast%' AND cmd.schema_name NOT LIKE 'pg_temp%' THEN
      BEGIN
        EXECUTE format('alter table if exists %s enable row level security', cmd.object_identity);
        RAISE LOG 'rls_auto_enable: enabled RLS on %', cmd.object_identity;
      EXCEPTION
        WHEN OTHERS THEN
          RAISE LOG 'rls_auto_enable: failed to enable RLS on %', cmd.object_identity;
          RAISE;
      END;
     ELSE
        RAISE LOG 'rls_auto_enable: skip % (either system schema or not in enforced list: %.)', cmd.object_identity, cmd.schema_name;
     END IF;
  END LOOP;
END;
$function$;

-- ===================== الصلاحيات =====================
alter default privileges for role postgres in schema public revoke execute on functions from public;
revoke execute on all functions in schema public from public, anon, authenticated;
grant execute on all functions in schema public to service_role;
do $$
declare f text;
begin
  foreach f in array array[
    'bd_login(text,text)',
    'bd_logout(text)',
    'bd_me_json(text)',
    'bd_change_password(text,text,text)',
    'bd_register_donor(text,text,text,text,text,text,integer,integer,date,text)',
    'bd_register_hospital(text,text,text,text,text,text,text,text,text)',
    'bd_update_donor(text,text,text,text,text,integer,integer,date,text)',
    'bd_update_hospital(text,text,text,text,text,text,text,text)',
    'bd_public_requests(text,text,integer,integer)',
    'bd_public_request(text)',
    'bd_stats()',
    'bd_matching_requests(text)',
    'bd_pledge(text,text,text,text,text)',
    'bd_unpledge(text,text)',
    'bd_my_pledges(text,integer)',
    'bd_my_requests(text,integer,integer,text)',
    'bd_create_request(text,text,integer,text,text,text,text,text,text,text,text,text)',
    'bd_set_request_status(text,text,text)',
    'bd_request_pledges(text,text,integer)',
    'bd_notifications(text,integer,integer)',
    'bd_notifications_read(text,text)',
    'bd_admin_login(text)',
    'bd_admin_stats(text)',
    'bd_admin_hospitals(text,text,integer,integer)',
    'bd_admin_donors(text,text,integer,integer)',
    'bd_admin_requests(text,text,integer,integer)',
    'bd_admin_verify(text,text,boolean)',
    'bd_admin_set_status(text,text,text)',
    'bd_admin_set_user_active(text,text,boolean)',
    'bd_admin_delete_user(text,text)',
    'bd_admin_delete_request(text,text)'
  ] loop
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

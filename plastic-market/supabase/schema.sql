-- ============================================================
-- سوق البلاستيك — schema
-- كل الوصول للبيانات بيمشي من خلال دوال RPC بس (SECURITY DEFINER)
-- مفيش صلاحية مباشرة على الجداول للـ anon
-- ============================================================

create extension if not exists pgcrypto with schema extensions;

-- ---------- tables ----------
create table if not exists public.pm_users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null unique,
  pass_hash text not null,
  city text,
  is_active boolean not null default false,
  active_until timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.pm_sessions (
  token text primary key,
  user_id uuid not null references public.pm_users(id) on delete cascade,
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default (now() + interval '120 days')
);

create table if not exists public.pm_listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.pm_users(id) on delete cascade,
  kind text not null default 'خرز',
  material text not null,
  quantity numeric not null,
  price numeric,
  city text not null,
  area text,
  description text,
  contact_phone text,
  images jsonb not null default '[]'::jsonb,
  status text not null default 'available',
  views integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.pm_config (
  key text primary key,
  value text not null
);

create index if not exists pm_listings_created_idx on public.pm_listings (created_at desc);
create index if not exists pm_listings_material_idx on public.pm_listings (material);
create index if not exists pm_listings_city_idx on public.pm_listings (city);
create index if not exists pm_listings_status_idx on public.pm_listings (status);

alter table public.pm_users enable row level security;
alter table public.pm_sessions enable row level security;
alter table public.pm_listings enable row level security;
alter table public.pm_config enable row level security;

revoke all on public.pm_users, public.pm_sessions, public.pm_listings, public.pm_config from anon, authenticated;

-- ---------- helpers ----------
create or replace function public.pm_norm_phone(p text)
returns text language sql immutable as $$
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
$$;

create or replace function public.pm_user_json(u public.pm_users)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', u.id,
    'name', u.name,
    'phone', u.phone,
    'city', u.city,
    'is_active', u.is_active,
    'active_until', u.active_until,
    'created_at', u.created_at
  );
$$;

create or replace function public.pm_listing_json(l public.pm_listings, owner_name text, owner_phone text)
returns jsonb language sql stable as $$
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
$$;

create or replace function public.pm_auth(p_token text)
returns public.pm_users language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  if coalesce(p_token,'') = '' then return null; end if;
  select us.* into u
    from public.pm_sessions s join public.pm_users us on us.id = s.user_id
   where s.token = p_token and s.expires_at > now();
  return u;
end $$;

-- ---------- auth ----------
create or replace function public.pm_register(p_name text, p_phone text, p_password text, p_city text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_login(p_phone text, p_password text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_me(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $$;

create or replace function public.pm_logout(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
begin
  delete from public.pm_sessions where token = p_token;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pm_change_password(p_token text, p_old text, p_new text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_update_profile(p_token text, p_name text, p_city text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  update public.pm_users set
    name = coalesce(nullif(trim(coalesce(p_name,'')), ''), name),
    city = coalesce(nullif(trim(coalesce(p_city,'')), ''), city)
  where id = u.id returning * into u;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $$;

-- ---------- listings ----------
create or replace function public.pm_create_listing(
  p_token text, p_kind text, p_material text, p_quantity numeric, p_price numeric,
  p_city text, p_area text, p_description text, p_contact_phone text, p_images jsonb
) returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users; l public.pm_listings;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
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
end $$;

create or replace function public.pm_update_listing(
  p_token text, p_id uuid, p_kind text, p_material text, p_quantity numeric, p_price numeric,
  p_city text, p_area text, p_description text, p_contact_phone text, p_images jsonb
) returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_delete_listing(p_token text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  delete from public.pm_listings where id = p_id and user_id = u.id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الإعلان مش بتاعك أو مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pm_set_listing_status(p_token text, p_id uuid, p_status text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  if p_status not in ('available','sold') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  update public.pm_listings set status = p_status, updated_at = now() where id = p_id and user_id = u.id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الإعلان مش بتاعك أو مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pm_search(
  p_material text default null, p_city text default null, p_kind text default null,
  p_min numeric default null, p_max numeric default null, p_q text default null,
  p_limit int default 40, p_offset int default 0
) returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $$
  select coalesce(jsonb_agg(x order by created_at desc), '[]'::jsonb)
  from (
    select public.pm_listing_json(l, u.name, u.phone) as x, l.created_at
    from public.pm_listings l join public.pm_users u on u.id = l.user_id
    where l.status = 'available'
      and (p_material is null or p_material = '' or p_material = 'الكل' or l.material = p_material)
      and (p_city is null or p_city = '' or p_city = 'كل المحافظات' or l.city = p_city)
      and (p_kind is null or p_kind = '' or p_kind = 'الكل' or l.kind = p_kind)
      and (p_min is null or l.price is null or l.price >= p_min)
      and (p_max is null or l.price is null or l.price <= p_max)
      and (p_q is null or p_q = '' or l.description ilike '%'||p_q||'%' or l.material ilike '%'||p_q||'%' or l.area ilike '%'||p_q||'%')
    order by l.created_at desc
    limit least(coalesce(p_limit,40), 100) offset greatest(coalesce(p_offset,0),0)
  ) s;
$$;

create or replace function public.pm_listing(p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare l public.pm_listings; u public.pm_users;
begin
  select * into l from public.pm_listings where id = p_id;
  if l.id is null then return jsonb_build_object('ok', false, 'error', 'الإعلان مش موجود'); end if;
  select * into u from public.pm_users where id = l.user_id;
  update public.pm_listings set views = views + 1 where id = p_id;
  return jsonb_build_object('ok', true,
    'listing', public.pm_listing_json(l, u.name, u.phone) || jsonb_build_object('owner_id', u.id, 'owner_since', u.created_at));
end $$;

create or replace function public.pm_my_listings(p_token text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare u public.pm_users;
begin
  u := public.pm_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'لازم تسجل دخول الأول'); end if;
  return jsonb_build_object('ok', true, 'listings', (
    select coalesce(jsonb_agg(public.pm_listing_json(l, u.name, u.phone) order by l.created_at desc), '[]'::jsonb)
    from public.pm_listings l where l.user_id = u.id
  ));
end $$;

create or replace function public.pm_stats()
returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'listings', (select count(*) from public.pm_listings where status='available'),
    'users', (select count(*) from public.pm_users),
    'cities', (select count(distinct city) from public.pm_listings where status='available')
  );
$$;

-- ---------- public config ----------
create or replace function public.pm_public_config()
returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'monthly_fee', coalesce((select value from public.pm_config where key='monthly_fee'), '1000'),
    'vodafone_cash', coalesce((select value from public.pm_config where key='vodafone_cash'), ''),
    'app_name', coalesce((select value from public.pm_config where key='app_name'), 'سوق البلاستيك')
  );
$$;

-- ---------- admin ----------
create or replace function public.pm_admin_check(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_admin_users(p_code text, p_q text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_admin_activate(p_code text, p_user_id uuid, p_months int default 1)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_admin_deactivate(p_code text, p_user_id uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_hash text; u public.pm_users;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  update public.pm_users set is_active = false, active_until = now() where id = p_user_id returning * into u;
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'المستخدم مش موجود'); end if;
  return jsonb_build_object('ok', true, 'user', public.pm_user_json(u));
end $$;

create or replace function public.pm_admin_listings(p_code text, p_q text default null)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

create or replace function public.pm_admin_delete_listing(p_code text, p_id uuid)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  delete from public.pm_listings where id = p_id;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pm_admin_config(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  return jsonb_build_object('ok', true, 'config', public.pm_public_config());
end $$;

create or replace function public.pm_admin_set_config(p_code text, p_key text, p_value text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  if p_key not in ('monthly_fee','vodafone_cash','app_name') then
    return jsonb_build_object('ok', false, 'error', 'مفتاح غير مسموح');
  end if;
  insert into public.pm_config(key, value) values (p_key, coalesce(p_value,''))
  on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', true);
end $$;

-- ---------- grants ----------
grant execute on function
  public.pm_register(text,text,text,text),
  public.pm_login(text,text),
  public.pm_me(text),
  public.pm_logout(text),
  public.pm_change_password(text,text,text),
  public.pm_update_profile(text,text,text),
  public.pm_create_listing(text,text,text,numeric,numeric,text,text,text,text,jsonb),
  public.pm_update_listing(text,uuid,text,text,numeric,numeric,text,text,text,text,jsonb),
  public.pm_delete_listing(text,uuid),
  public.pm_set_listing_status(text,uuid,text),
  public.pm_search(text,text,text,numeric,numeric,text,int,int),
  public.pm_listing(uuid),
  public.pm_my_listings(text),
  public.pm_stats(),
  public.pm_public_config(),
  public.pm_admin_check(text),
  public.pm_admin_users(text,text),
  public.pm_admin_activate(text,uuid,int),
  public.pm_admin_deactivate(text,uuid),
  public.pm_admin_listings(text,text),
  public.pm_admin_delete_listing(text,uuid),
  public.pm_admin_config(text),
  public.pm_admin_set_config(text,text,text)
to anon, authenticated;

-- ---------- seed config ----------
insert into public.pm_config(key, value) values
  ('monthly_fee', '1000'),
  ('vodafone_cash', '01031733142'),
  ('app_name', 'سوق البلاستيك')
on conflict (key) do nothing;

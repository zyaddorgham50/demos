-- مهلة سماح بعد انتهاء الاشتراك
insert into public.pm_config(key,value) values ('grace_days','5')
on conflict (key) do nothing;

create or replace function public.pm_grace_interval()
returns interval language sql stable security definer set search_path = public, extensions, pg_temp as $$
  select (greatest(coalesce(nullif((select value from public.pm_config where key='grace_days'),''),'5')::numeric, 0) || ' days')::interval;
$$;
grant execute on function public.pm_grace_interval() to anon, authenticated;

create or replace function public.pm_public_config()
returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'monthly_fee', coalesce((select value from public.pm_config where key='monthly_fee'), '1000'),
    'vodafone_cash', coalesce((select value from public.pm_config where key='vodafone_cash'), ''),
    'app_name', coalesce((select value from public.pm_config where key='app_name'), 'سوق البلاستيك'),
    'enforce_subscription', coalesce((select value from public.pm_config where key='enforce_subscription'), '0'),
    'grace_days', coalesce((select value from public.pm_config where key='grace_days'), '5')
  );
$$;

create or replace function public.pm_admin_set_config(p_code text, p_key text, p_value text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
declare v_hash text;
begin
  select value into v_hash from public.pm_config where key='admin_code_hash';
  if v_hash is null or extensions.crypt(coalesce(p_code,''), v_hash) <> v_hash then
    return jsonb_build_object('ok', false, 'error', 'الكود غلط');
  end if;
  if p_key not in ('monthly_fee','vodafone_cash','app_name','enforce_subscription','grace_days') then
    return jsonb_build_object('ok', false, 'error', 'مفتاح غير مسموح');
  end if;
  insert into public.pm_config(key, value) values (p_key, coalesce(p_value,''))
  on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.pm_search(
  p_material text default null, p_city text default null, p_kind text default null,
  p_min numeric default null, p_max numeric default null, p_q text default null,
  p_limit int default 40, p_offset int default 0
) returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $fn$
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
$fn$;

create or replace function public.pm_admin_subs(p_code text)
returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

grant execute on function public.pm_public_config() to anon, authenticated;
grant execute on function public.pm_admin_set_config(text,text,text) to anon, authenticated;
grant execute on function public.pm_search(text,text,text,numeric,numeric,text,int,int) to anon, authenticated;
grant execute on function public.pm_admin_subs(text) to anon, authenticated;

-- رقم واتساب منفصل لطلبات التفعيل (غير رقم فودافون كاش)
insert into public.pm_config(key,value) values ('whatsapp','01068980328')
on conflict (key) do update set value = '01068980328';

create or replace function public.pm_public_config()
returns jsonb language sql security definer set search_path = public, extensions, pg_temp as $$
  select jsonb_build_object(
    'monthly_fee', coalesce((select value from public.pm_config where key='monthly_fee'), '1000'),
    'vodafone_cash', coalesce((select value from public.pm_config where key='vodafone_cash'), ''),
    'whatsapp', coalesce((select value from public.pm_config where key='whatsapp'), ''),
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
  if p_key not in ('monthly_fee','vodafone_cash','whatsapp','app_name','enforce_subscription','grace_days') then
    return jsonb_build_object('ok', false, 'error', 'مفتاح غير مسموح');
  end if;
  insert into public.pm_config(key, value) values (p_key, coalesce(p_value,''))
  on conflict (key) do update set value = excluded.value;
  return jsonb_build_object('ok', true);
end $$;

grant execute on function public.pm_public_config() to anon, authenticated;
grant execute on function public.pm_admin_set_config(text,text,text) to anon, authenticated;

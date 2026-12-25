-- منع النشر قبل تفعيل الاشتراك + إخفاء إعلانات غير المفعّل دايمًا
insert into public.pm_config(key,value) values ('enforce_subscription','1')
on conflict (key) do update set value = '1';

create or replace function public.pm_create_listing(
  p_token text, p_kind text, p_material text, p_quantity numeric, p_price numeric,
  p_city text, p_area text, p_description text, p_contact_phone text, p_images jsonb
) returns jsonb language plpgsql security definer set search_path = public, extensions, pg_temp as $$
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
end $$;

grant execute on function public.pm_create_listing(text,text,text,numeric,numeric,text,text,text,text,jsonb) to anon, authenticated;

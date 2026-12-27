-- 031: الصفحات — قايمة الطلبات والإشعارات بقى ليها «شوف المزيد»
--
-- المشكلة: قايمة الطلبات كانت بتجيب أول ٦٠ طلب مفتوح وبس، والإشعارات أول ٣٠ وبس،
-- ومفيش أي طريقة تشوف الأقدم. في محافظة فيها طلبات كتير، الطلبات الأقدم (اللي لسه
-- محتاجة دم) كانت بتختفي من المتبرع نهائي — مع إن السيرفر أصلاً بيرجّع «total».
--
-- الحل: الاتنين بقوا بياخدوا p_offset وبيرجّعوا total، والواجهة بتزود زر
-- «شوف المزيد» لما يكون فيه باقي. الترتيب بقى ثابت (بيضيف id ككسر تعادل)
-- عشان الصفحة التانية متكررش أو تفوّت صفوف.

drop function if exists public.bd_public_requests(text, text, integer);

create or replace function public.bd_public_requests(p_type text DEFAULT NULL::text, p_gov text DEFAULT NULL::text, p_limit integer DEFAULT 40, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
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

grant execute on function public.bd_public_requests(text, text, integer, integer) to anon, authenticated;

drop function if exists public.bd_notifications(text, integer);

create or replace function public.bd_notifications(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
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

grant execute on function public.bd_notifications(text, integer, integer) to anon, authenticated;

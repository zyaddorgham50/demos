-- 046: «طلبات مفتوحة» في لوحة الإدارة كانت بتعد كل الطلبات المفتوحة، حتى طلبات
-- مستشفيات لسه متأكدتش أو حساباتها متوقفة — يعني رقم أكبر من اللي المتبرعين شايفينه
-- فعلًا. بنضيف العدّاد الظاهر جنب الإجمالي، و«متبرعين جاهزين» بقى يستثني الحسابات
-- المتوقفة (كان بيعدّها مع إن «المتبرعين» فوقه بيستثنيها).

create or replace function public.bd_admin_stats(p_code text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare out jsonb;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select jsonb_build_object(
    'donors', (select count(*) from public.bd_users where role='donor' and is_active),
    'donors_ready', (select count(*) from public.bd_donors d join public.bd_users u on u.id = d.user_id
                      where u.is_active and (d.last_donation is null or d.last_donation <= public.bd_today() - 90)),
    'hospitals', (select count(*) from public.bd_hospitals),
    'hospitals_pending', (select count(*) from public.bd_hospitals where not verified),
    'requests', (select count(*) from public.bd_requests),
    'open_requests', (select count(*) from public.bd_requests where status='open'),
    'open_requests_visible', (select count(*) from public.bd_requests r
                                join public.bd_hospitals h on h.user_id = r.hospital_id
                                join public.bd_users hu on hu.id = r.hospital_id
                               where r.status='open' and h.verified and hu.is_active),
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
end $$;

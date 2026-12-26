-- دم — تقادم الإشعارات (٢٠٢٦-١٢-٢٦، جولة ٦٩)
-- قرار زياد (عن طريق main):
--   * الإشعارات المقروءة الأقدم من ٩٠ يوم تتشال.
--   * أي إشعار (مقروء أو لأ) أقدم من ١٨٠ يوم يتشال.
--   * التشغيل دوري.
-- التنفيذ: دالة واحدة bd_notifications_cleanup() بتعمل الحاجتين وبترجّع عدد اللي اتشال،
-- وبتتنادى مرة كل ٢٤ ساعة كحد أقصى من جوه bd_notifications (أول ما حد يفتح التطبيق)،
-- ولو pg_cron متاح بتتجدول كمان يوميًا الساعة ٣:١٥ صباحًا.

begin;

-- إندكس على التاريخ عشان المسح يبقى رخيص
create index if not exists bd_notifications_created_idx on public.bd_notifications (created_at);

create or replace function public.bd_notifications_cleanup()
returns jsonb
language plpgsql
security definer
set search_path to 'public'
as $$
declare v_read int; v_old int;
begin
  delete from public.bd_notifications
   where read_at is not null and read_at < now() - interval '90 days';
  get diagnostics v_read = row_count;
  delete from public.bd_notifications
   where created_at < now() - interval '180 days';
  get diagnostics v_old = row_count;
  return jsonb_build_object('ok', true, 'read_removed', v_read, 'old_removed', v_old);
end $$;
revoke execute on function public.bd_notifications_cleanup() from anon, authenticated, public;

-- نداء دوري خفيف من جوه قايمة الإشعارات (مرة كل ٢٤ ساعة)
create or replace function public.bd_notifications(p_token text, p_limit integer DEFAULT 30)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare u public.bd_users; out jsonb;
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
  select coalesce(jsonb_agg(x.j order by x.created_at desc), '[]'::jsonb) into out from (
    select jsonb_build_object('id', n.id, 'kind', n.kind, 'title', n.title, 'body', n.body,
             'request_id', n.request_id, 'is_read', (n.read_at is not null), 'created_at', n.created_at) as j,
           n.created_at
      from public.bd_notifications n
     where n.user_id = u.id
     order by n.created_at desc
     limit greatest(1, least(coalesce(p_limit, 30), 100))
  ) x;
  return jsonb_build_object('ok', true, 'items', out,
    'unread', (select count(*) from public.bd_notifications n where n.user_id = u.id and n.read_at is null));
end $$;

commit;

-- ===== التشغيل الدوري =====
-- pg_cron اتسطّب على المشروع، والمهمة متجدولة يوميًا ٣:١٥ صباحًا:
--   select cron.schedule('bd-notifications-cleanup','15 3 * * *','select public.bd_notifications_cleanup()');
-- (jobid = 1، شوفها بـ select * from cron.job)
-- وكمان مسار احتياطي جوه bd_notifications: لو عدّى ٢٤ ساعة على آخر تشغيل (bd_config.notif_cleanup_at)
-- بينفّذ نفس التنظيف، عشان التقادم يشتغل حتى لو الـcron اتوقف.

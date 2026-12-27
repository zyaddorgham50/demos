-- 059: في جولة ٠٢٩ قفلنا ٢٠ دالة داخلية. بعدها جولة ٠٤٩ أعادت تعريف
-- bd_request_json بوسيط ثالث (p_full) — التوقيع الجديد يعني دالة جديدة،
-- والصلاحيات الافتراضية في Postgres بتدي EXECUTE لـPUBLIC تلقائيًا، فالدالة
-- رجعت مكشوفة للزائر من غير ما حد ياخد باله.
-- الإصلاح: (١) نسحب الصلاحية من النسخة الحالية، (٢) نغيّر الافتراضي نفسه
-- بحيث أي دالة جديدة تتولد مقفولة، والفتح بيبقى قرار صريح لـAPI العام.

revoke execute on function public.bd_request_json(public.bd_requests, bigint, boolean)
  from public, anon, authenticated;

-- من هنا ورايح: أي دالة جديدة في public مش هتتفتح للزائر لوحدها
alter default privileges for role postgres in schema public revoke execute on functions from public;

-- الدوال اللي التطبيق فعلًا بينداها تفضل مفتوحة (صريح، مش بالوراثة)
do $$
declare f text;
begin
  foreach f in array array[
    'bd_login(text,text)', 'bd_logout(text)', 'bd_me_json(text)', 'bd_change_password(text,text,text)',
    'bd_register_donor(text,text,text,text,text,text,integer,integer,date,text)',
    'bd_register_hospital(text,text,text,text,text,text,text,text,text)',
    'bd_update_donor(text,text,text,text,text,integer,integer,date,text)',
    'bd_update_hospital(text,text,text,text,text,text,text,text)',
    'bd_public_requests(text,text,integer,integer)', 'bd_public_request(text)', 'bd_stats()',
    'bd_matching_requests(text)', 'bd_pledge(text,text,text,text,text)', 'bd_unpledge(text,text)',
    'bd_my_pledges(text,integer)', 'bd_my_requests(text,integer,integer,text)',
    'bd_create_request(text,text,integer,text,text,text,text,text,text,text,text,text)',
    'bd_set_request_status(text,text,text)', 'bd_request_pledges(text,text,integer,integer)',
    'bd_notifications(text,integer,integer)', 'bd_notifications_read(text,text)',
    'bd_admin_login(text)', 'bd_admin_stats(text)', 'bd_admin_hospitals(text,text,integer,integer)',
    'bd_admin_donors(text,text,integer,integer)', 'bd_admin_requests(text,text,integer,integer)',
    'bd_admin_verify(text,text,boolean)', 'bd_admin_set_status(text,text,text)',
    'bd_admin_set_user_active(text,text,boolean)', 'bd_admin_delete_user(text,text)',
    'bd_admin_delete_request(text,text)'
  ] loop
    execute format('grant execute on function public.%s to anon, authenticated', f);
  end loop;
end $$;

-- 027: إلغاء الاستعداد يشيل إشعار المستشفى حتى لو المتبرع غيّر اسمه
--
-- المشكلة: bd_unpledge كان بيمسح إشعار «فلان سجل استعداد على طلبك» من عند المستشفى
-- بمطابقة اسم المتبرع الحالي. لو المتبرع عدّل اسمه بعد الاستعداد، المطابقة بتفشل،
-- فالاستعداد بيتشال من القايمة لكن الإشعار القديم يفضل — والمستشفى تفتكر إن فيه متبرع
-- لسه مسجل وتتصل بواحد لغى.
--
-- الحل: بنجيب الاسم اللي اتسجل بيه الاستعداد من صف الاستعداد نفسه قبل الحذف،
-- ونمسح الإشعار بالاسم ده أو بالاسم الحالي (أي واحد فيهم).

create or replace function public.bd_unpledge(p_token text, p_request_id uuid)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; r public.bd_requests; v_n int; v_name text;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'مش مسجل دخول'); end if;
  if u.role <> 'donor' then return jsonb_build_object('ok', false, 'error', 'الحساب ده مش حساب متبرع'); end if;
  select * into r from public.bd_requests where id = p_request_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if r.status <> 'open' then return jsonb_build_object('ok', false, 'error', 'الطلب اتقفل، مفيش إلغاء'); end if;
  /* الاسم اللي اتبعت للمستشفى وقت الاستعداد (مش الاسم الحالي لو اتغيّر) */
  select pl.donor_name into v_name
    from public.bd_pledges pl
   where pl.request_id = p_request_id and pl.donor_id = u.id
   limit 1;
  delete from public.bd_pledges where request_id = p_request_id and donor_id = u.id;
  get diagnostics v_n = row_count;
  if v_n = 0 then return jsonb_build_object('ok', false, 'error', 'انت مش مسجل في الطلب ده'); end if;
  delete from public.bd_notifications
   where request_id = p_request_id and user_id = r.hospital_id and kind = 'pledge'
     and title in (coalesce(v_name, '') || ' سجل استعداد على طلبك',
                   u.name || ' سجل استعداد على طلبك');
  return jsonb_build_object('ok', true);
end $function$;

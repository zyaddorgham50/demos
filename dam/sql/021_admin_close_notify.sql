-- 021: الأدمن لما يقفل طلب — المتبرعين لازم ياخدوا نفس الإشعار
--
-- المشكلة: bd_admin_set_status كان بيغيّر حالة الطلب وبس. فلما الإدارة تقفل طلب
-- (مثلاً المستشفى كلّمتهم)، المتبرعين اللي سجلوا استعداد ما بياخدوش أي إشعار،
-- فممكن يروحوا المستشفى على الفاضي — عكس مسار المستشفى اللي بيبعت «الطلب اتقفل».
--
-- الحل: نفس إشعارات bd_set_request_status بتبعت من مسار الأدمن كمان، مرة واحدة بس
-- (لما الطلب يتحول من «مفتوح» لـ«اتغطى/مقفول»).

create or replace function public.bd_admin_set_status(p_code text, p_id uuid, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare v_old text;
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  if p_status not in ('open','fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  if p_status = 'open' and exists (
       select 1 from public.bd_pledges where request_id = p_id and scrubbed_at is not null) then
    return jsonb_build_object('ok', false, 'error', 'أرقام المتبرعين اتمسحت خلاص — مش ممكن إعادة فتح الطلب');
  end if;
  select status into v_old from public.bd_requests where id = p_id;
  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;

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
     where pl.request_id = p_id and pl.donor_id is not null;
  end if;
  return jsonb_build_object('ok', true);
end 
$function$;

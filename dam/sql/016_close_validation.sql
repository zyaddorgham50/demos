-- 016: تقفيل الطلب — التحقق من الحالة المسموحة والحفاظ على تاريخ أول تقفيل
--
-- المشكلة: bd_set_request_status و bd_admin_set_status كانوا بيقبلوا p_status = 'open'،
-- فممكن طلب مقفول يرجع «مفتوح» تاني. ولو الأرقام كانت اتمسحت بعد ٣٠ يوم، الطلب بيرجع
-- للمتبرعين والمستشفى شايفة «٢ متبرع سجل» ومفيش أي رقم يتواصل بيه. كمان كل تقفيل تاني
-- كان بيحدّث closed_at، فبيمدّ فترة الاحتفاظ بالأرقام.
--
-- الحل: التقفيل بقى بيقبل fulfilled/closed بس، و closed_at بيتسجل أول مرة ومش بيتغير.
-- الأدمن لسه يقدر يرجّع طلب مفتوح لو حصل تقفيل بالغلط، بس بشرط إن أرقام المتبرعين لسه موجودة.

create or replace function public.bd_set_request_status(p_token text, p_id uuid, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; r public.bd_requests; v_old text;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if p_status not in ('fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  select * into r from public.bd_requests where id = p_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  v_old := r.status;
  update public.bd_requests set status = p_status,
    closed_at = coalesce(r.closed_at, now()) where id = p_id returning * into r;
  /* المتبرعين اللي سجلوا استعداد: يعرفوا إن الطلب اتقفل ومش محتاجين يروحوا */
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
     where pl.request_id = r.id and pl.donor_id is not null;
  end if;
  return jsonb_build_object('ok', true, 'request', public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)));
end $function$;

create or replace function public.bd_admin_set_status(p_code text, p_id uuid, p_status text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
begin
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  if p_status not in ('open','fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  if p_status = 'open' and exists (
       select 1 from public.bd_pledges where request_id = p_id and scrubbed_at is not null) then
    return jsonb_build_object('ok', false, 'error', 'أرقام المتبرعين اتمسحت خلاص — مش ممكن إعادة فتح الطلب');
  end if;
  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = p_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  return jsonb_build_object('ok', true);
end $function$;

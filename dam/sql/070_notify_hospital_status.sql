-- جولة ٢١٦: إشعار للمستشفى لما الإدارة تغيّر حالة طلبها.
-- قبل كده: لو الأدمن قفل/غطّى طلب مستشفى أو رجّعه مفتوح، المتبرعين اللي سجلوا
-- استعداد بيوصلهم إشعار — لكن المستشفى صاحبة الطلب مكانش بيوصلها أي حاجة،
-- فكانت بتلاقي طلبها اتقفل أو رجع من غير ما تعرف مين عملها ولا ليه.

create or replace function public.bd_admin_set_status(p_code text, p_id text, p_status text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_old text; v_id uuid; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  if p_status not in ('open','fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  if p_status = 'open' and exists (
       select 1 from public.bd_pledges where request_id = v_id and scrubbed_at is not null) then
    return jsonb_build_object('ok', false, 'error', 'أرقام المتبرعين اتمسحت خلاص — مش ممكن إعادة فتح الطلب');
  end if;
  select status into v_old from public.bd_requests where id = v_id;
  if v_old is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if v_old = p_status then
    /* مفيش تغيير حقيقي: مفيش إشعارات ولا لمس للتواريخ */
    return jsonb_build_object('ok', true, 'back', 0);
  end if;

  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = v_id;

  /* المستشفى صاحبة الطلب: لازم تعرف إن الإدارة غيّرت حالة طلبها */
  insert into public.bd_notifications(user_id, kind, title, body, request_id)
  select r.hospital_id, 'request_status',
         case when p_status = 'fulfilled' then 'الإدارة قفلت طلبك: اتغطى'
              when p_status = 'closed' then 'الإدارة قفلت طلبك'
              else 'طلبك رجع مفتوح' end,
         'طلب ' || r.blood_type || ' (' || public.bd_units_text(r.units) || ') — ' || r.governorate || ' ' ||
         case when p_status = 'open' then 'رجع ظاهر للمتبرعين تاني.'
              else 'اتقفل ومش هيظهر للمتبرعين تاني. لو ده مش صح كلم إدارة المنصة.' end,
         r.id
    from public.bd_requests r where r.id = v_id;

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
     where pl.request_id = v_id and pl.donor_id is not null;
  elsif v_old <> 'open' and p_status = 'open' then
    /* الترتيب بيتحرّك مع الإرجاع — لكن مرة واحدة كل ٢٤ ساعة كحد أقصى (حارس ضد اللعب) */
    update public.bd_requests
       set reopened_at = now()
     where id = v_id
       and now() - coalesce(reopened_at, created_at) > interval '24 hours';
    v_back := public.bd_notify_request_return(v_id);
  end if;
  return jsonb_build_object('ok', true, 'back', v_back);
end $$;

grant execute on function public.bd_admin_set_status(text,text,text) to anon, authenticated;

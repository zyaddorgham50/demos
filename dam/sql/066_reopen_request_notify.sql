-- 066: قرار زياد (جولة ٢٠٤): لما طلب مقفول يرجع مفتوح، المتبرعين اللي كانوا سجلوا
-- استعداد قبل القفلة يوصلم إشعار واحد إن الطلب رجع — نفس قاعدة إشعار الرجوع اللي
-- عملناها لحساب المستشفى (٠٦٤/٠٦٥): إشعار رجوع واحد لكل قفلة، مفيش تكرار، ومفيش
-- إشعار لو الطلب مفتوح أصلًا.
-- المطابقة: إشعارات «الطلب اتقفل» اللي بتتبعت للمتبرعين وقت القفلة مربوطة بالطلب
-- (request_id = الطلب)، فبنعلّمها paired_at وقت ما نبعت الرجوع عشان ما تتبعتش تاني.

create or replace function public.bd_notify_request_return(p_request uuid)
returns int language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_ids uuid[]; v_users uuid[]; v_n int := 0; v_row public.bd_requests;
begin
  /* إشعارات القفلة اللي لسه ما اتردّتش على الطلب ده (مش إشعارات إيقاف المستشفى:
     دي request_id فيها null وsubject_id فيه حساب المستشفى) */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where request_id = p_request and kind = 'request_closed'
       and paired_at is null and subject_id is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select * into v_row from public.bd_requests where id = p_request;
  if v_row.id is null then return 0; end if;
  insert into public.bd_notifications(user_id, kind, title, body, request_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(nullif(trim(v_row.hospital_name), ''), 'المستشفى') || ' — طلب ' || v_row.blood_type ||
         ' (' || public.bd_units_text(v_row.units) || '): الطلب رجع ومحتاج متبرعين تاني. لو لسه تقدر تساعد، افتح الطلب وسجل استعدادك.',
         p_request, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl where pl.request_id = p_request and pl.donor_id = u);
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $$;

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
  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else coalesce(closed_at, now()) end
   where id = v_id;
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
     where pl.request_id = v_id and pl.donor_id is not null;
  elsif v_old <> 'open' and p_status = 'open' then
    v_back := public.bd_notify_request_return(v_id);
  end if;
  return jsonb_build_object('ok', true, 'back', v_back);
end $$;

grant execute on function public.bd_admin_set_status(text,text,text) to anon, authenticated;
revoke execute on function public.bd_notify_request_return(uuid) from public, anon, authenticated;

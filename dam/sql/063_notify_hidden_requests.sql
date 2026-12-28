-- 063: طلبات المستشفى بتختفي من المنصة لما الإدارة تلغي توثيقه أو توقف حسابه
-- (bd_public_requests وbd_pledge بيرفضوا الطلبات دي)، لكن المتبرع اللي سجل
-- استعداد قبل كده ما كان بياخد أي إشعار: كان بيفضل شايف الطلب في «استعداداتي»
-- برقم المستشفى، وممكن يروح مستشفى مش محتاج دمه خلاص.
-- نفس اللي بيحصل لما الطلب نفسه يتشال (٠٤٥/١٨٢)، بس من ناحية الحساب.
-- التوقيع زي ما هو، فـcreate or replace بيستبدل من غير نسخة زيادة.

create or replace function public.bd_admin_verify(p_code text, p_id text, p_verified boolean)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_id uuid; v_was boolean; v_n int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select verified into v_was from public.bd_hospitals where user_id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'المستشفى مش موجود'); end if;
  /* بنبلّغ بس لما التوثيق كان شغال واتقفل دلوقتي — مش مع كل ضغطة على نفس الحالة */
  if coalesce(p_verified, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body, request_id)
    select pl.donor_id, 'request_closed', 'الطلب اتوقف مؤقتًا',
           max(r.hospital_name) || ' — ' ||
           case when count(distinct r.id) = 1
                then 'طلب ' || max(r.blood_type) || ' (' || public.bd_units_text(max(r.units)) || ')'
                else public.bd_ar(count(distinct r.id)::text) || ' طلبات: اتوقفوا مؤقتًا' end ||
           '، مش محتاج تروح.', null::uuid
      from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
     where r.hospital_id = v_id and r.status = 'open' and pl.donor_id is not null
     group by pl.donor_id;
    get diagnostics v_n = row_count;
  end if;
  update public.bd_hospitals set verified = coalesce(p_verified, true),
    verified_at = case when coalesce(p_verified, true) then now() else null end
   where user_id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n);
end $$;

create or replace function public.bd_admin_set_user_active(p_code text, p_id text, p_active boolean)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_id uuid; v_was boolean; v_n int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select is_active into v_was from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  if coalesce(p_active, true) = false and coalesce(v_was, false) then
    /* لو الحساب ده مستشفى: متبرعينه لازم يعرفوا إن طلباته مش ظاهرة خلاص */
    insert into public.bd_notifications(user_id, kind, title, body, request_id)
    select pl.donor_id, 'request_closed', 'الطلب اتوقف مؤقتًا',
           max(r.hospital_name) || ' — ' ||
           case when count(distinct r.id) = 1
                then 'طلب ' || max(r.blood_type) || ' (' || public.bd_units_text(max(r.units)) || ')'
                else public.bd_ar(count(distinct r.id)::text) || ' طلبات: اتوقفوا مؤقتًا' end ||
           '، مش محتاج تروح.', null::uuid
      from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
     where r.hospital_id = v_id and r.status = 'open' and pl.donor_id is not null
     group by pl.donor_id;
    get diagnostics v_n = row_count;
  end if;
  update public.bd_users set is_active = coalesce(p_active, true) where id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n);
end $$;

-- الدالتين اتولدوا من جديد بالصلاحيات الافتراضية (مقفولة من ٠٥٩) — بنفتحهم صريح
grant execute on function public.bd_admin_verify(text,text,boolean) to anon, authenticated;
grant execute on function public.bd_admin_set_user_active(text,text,boolean) to anon, authenticated;

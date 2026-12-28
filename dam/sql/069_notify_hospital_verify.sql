-- جولة ٢١٥: إشعار للمستشفى نفسها لما حسابها يتفعّل أو يرجع للمراجعة.
-- قبل كده: التوثيق كان بيتغير من لوحة الإدارة والمتبرعين اللي سجلوا استعداد
-- بيوصلهم إشعار، لكن المستشفى صاحبة الحساب مكانش بيوصلها أي حاجة — كانت لازم
-- تفتح التطبيق وتلاحظ إن الشارة اتغيرت.

create or replace function public.bd_admin_verify(p_code text, p_id text, p_verified boolean)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_id uuid; v_was boolean; v_n int := 0; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select verified into v_was from public.bd_hospitals where user_id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'المستشفى مش موجود'); end if;

  /* المستشفى نفسها: إشعار واحد على كل تغيير في حالة التوثيق */
  if coalesce(p_verified, true) = true and coalesce(v_was, false) = false then
    insert into public.bd_notifications(user_id, kind, title, body)
    values (v_id, 'account', 'حسابك اتفعّل',
      'مستشفاك اتفعّلت. تقدر تنشر طلبات دم، والمتبرعين المتوافقين هيشوفوها.');
  elsif coalesce(p_verified, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body)
    values (v_id, 'account', 'حسابك محتاج تفعيل تاني',
      'حساب المستشفى رجع للمراجعة. الطلبات المفتوحة مش هتظهر للمتبرعين لحد ما يتم التفعيل.');
  end if;

  if coalesce(p_verified, true) = false and coalesce(v_was, false) then
    insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id)
    select pl.donor_id, 'request_closed', 'الطلب اتوقف مؤقتًا',
           max(r.hospital_name) || ' — ' ||
           case when count(distinct r.id) = 1
                then 'طلب ' || max(r.blood_type) || ' (' || public.bd_units_text(max(r.units)) || ')'
                else public.bd_ar(count(distinct r.id)::text) || ' طلبات: اتوقفوا مؤقتًا' end ||
           '، مش محتاج تروح.', null::uuid, v_id
      from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
     where r.hospital_id = v_id and r.status = 'open' and pl.donor_id is not null
     group by pl.donor_id;
    get diagnostics v_n = row_count;
  elsif coalesce(p_verified, true) = true and coalesce(v_was, false) = false then
    v_back := public.bd_notify_return(v_id);
  end if;

  update public.bd_hospitals set verified = coalesce(p_verified, true),
    verified_at = case when coalesce(p_verified, true) then now() else null end
   where user_id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n, 'back', v_back);
end $$;

grant execute on function public.bd_admin_verify(text,text,boolean) to anon, authenticated;

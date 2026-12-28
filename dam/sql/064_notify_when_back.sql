-- 064: إشعار الرجوع — قرار زياد (جولة ١٩٢): لما مستشفى ترجع تتوثّق أو حسابها يرجع،
-- المتبرع اللي أخد «الطلب اتوقف مؤقتًا» لازم يوصله إشعار واحد إن الطلب رجع.
-- الشرط: إشعار رجوع واحد لكل إشعار توقف سابق — لو اتوثّقت واتلغت كذا مرة، كل توقف
-- ليه رجوع واحد بالظبط، ومافيش رجوع من غير توقف.
-- الطريقة: عمودين على bd_notifications:
--   subject_id = حساب المستشفى اللي الإشعار بيتكلم عنه (بيتحط على إشعار التوقف بس)
--   paired_at  = وقت ما إشعار الرجوع اتبعت، فإشعار التوقف ما يتبعتلهوش رجوع تاني

alter table public.bd_notifications add column if not exists subject_id uuid;
alter table public.bd_notifications add column if not exists paired_at timestamptz;

create index if not exists bd_notifications_subject_idx
  on public.bd_notifications (subject_id) where subject_id is not null and paired_at is null;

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

create or replace function public.bd_admin_set_user_active(p_code text, p_id text, p_active boolean)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_id uuid; v_was boolean; v_n int := 0; v_back int := 0;
begin
  if p_id is null or p_id !~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
    return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  v_id := p_id::uuid;
  if not public.bd_admin_ok(p_code) then return jsonb_build_object('ok', false, 'error', 'الكود غلط'); end if;
  select is_active into v_was from public.bd_users where id = v_id;
  if not found then return jsonb_build_object('ok', false, 'error', 'الحساب مش موجود'); end if;
  if coalesce(p_active, true) = false and coalesce(v_was, false) then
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
  elsif coalesce(p_active, true) = true and coalesce(v_was, false) = false then
    v_back := public.bd_notify_return(v_id);
  end if;
  update public.bd_users set is_active = coalesce(p_active, true) where id = v_id;
  return jsonb_build_object('ok', true, 'notified', v_n, 'back', v_back);
end $$;

-- إشعار الرجوع: لكل إشعار توقف لسه ما اتبعتلهوش رجوع، رجوع واحد — مش أكتر
create or replace function public.bd_notify_return(p_hospital uuid)
returns int language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_ids uuid[]; v_users uuid[]; v_name text; v_n int := 0;
begin
  /* القفل جوه subquery: for update ممنوع مع aggregate في نفس المستوى */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where subject_id = p_hospital and kind = 'request_closed' and paired_at is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select coalesce(nullif(trim(org_name), ''), 'المستشفى') into v_name
    from public.bd_hospitals where user_id = p_hospital;
  /* paired_at = now() على إشعار الرجوع نفسه: عشان ما يتقراش هو كمان كإشعار
     «مستني رجوع» في المرة الجاية (كان بيتبعت رجوع لكل رجوع → تكرار) */
  insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(v_name, 'المستشفى') || ' — الطلب رجع ومحتاج متبرعين تاني. لو لسه تقدر تساعد، افتح الطلب وسجل استعدادك.',
         null::uuid, p_hospital, now()
    from unnest(v_users) u;
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $$;

grant execute on function public.bd_admin_verify(text,text,boolean) to anon, authenticated;
grant execute on function public.bd_admin_set_user_active(text,text,boolean) to anon, authenticated;
revoke execute on function public.bd_notify_return(uuid) from public, anon, authenticated;

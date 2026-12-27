-- 054: «فاضل ٧٨ يوم» رقم مجرد — المتبرع محتاج يعرف اليوم اللي يقدر يتبرع فيه فعلًا
-- عشان يخطط. بنرجّع التاريخ نفسه (آخر تبرع + ٩٠ يوم) في بيانات المتبرع، والواجهة
-- بتكتبه جنب عدد الأيام.

create or replace function public.bd_donor_json(u bd_users)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare d public.bd_donors; v_days int; v_age int; v_reason text; v_next date;
begin
  select * into d from public.bd_donors where user_id = u.id;
  v_days := public.bd_days_since_donation(d.last_donation);
  v_age := case when d.birth_year is null then null
                else extract(year from public.bd_today())::int - d.birth_year end;
  v_next := case when d.last_donation is null then null else d.last_donation + 90 end;
  v_reason := case
    when v_age is not null and (v_age < 18 or v_age > 65) then 'age'
    when d.weight is not null and d.weight < 50 then 'weight'
    when v_days is not null and v_days < 90 then 'wait'
    else null end;
  return jsonb_build_object(
    'id', u.id, 'role', u.role, 'name', u.name, 'phone', u.phone,
    'is_active', u.is_active, 'created_at', u.created_at,
    'blood_type', d.blood_type, 'governorate', d.governorate, 'area', d.area,
    'birth_year', d.birth_year, 'weight', d.weight, 'last_donation', d.last_donation,
    'next_donation', case when v_reason = 'wait' then v_next end,
    'notes', d.notes, 'days_since', v_days, 'age', v_age,
    'blocked_reason', v_reason,
    'can_donate', (v_reason is null),
    'days_left', greatest(0, 90 - coalesce(v_days, 90))
  );
end $$;

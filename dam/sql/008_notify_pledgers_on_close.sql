-- دم — إشعار المتبرعين لما المستشفى تقفل الطلب (٢٠٢٦-١٢-٢٦، جولة ٧٣)
-- قرار زياد (عن طريق main): المتبرعين اللي سجلوا استعداد في طلب، يوصلهم إشعار لما المستشفى تقفله
-- بإن الطلب اتقفل ومش محتاجين حد.
-- التفاصيل:
--   * الإشعار بيتبعت للمتبرعين المسجلين بس (اللي ليهم حساب) — تعهدات الزوار مالهاش حساب يتبعت عليه.
--   * بيتبعت مرة واحدة عند التحول من «مفتوح» لحالة مقفولة (اتغطى / مقفول)، مش مع كل تحديث.
--   * النص بيفرق: «اتغطى — لقينا متبرعين» مقابل «اتقفل».

begin;

create or replace function public.bd_set_request_status(p_token text, p_id uuid, p_status text)
returns jsonb
language plpgsql
security definer
set search_path to 'public', 'extensions'
as $$
declare u public.bd_users; r public.bd_requests; v_old text;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  if p_status not in ('open','fulfilled','closed') then return jsonb_build_object('ok', false, 'error', 'حالة غير معروفة'); end if;
  select * into r from public.bd_requests where id = p_id;
  if r.id is null then return jsonb_build_object('ok', false, 'error', 'الطلب مش موجود'); end if;
  if u.role <> 'hospital' or r.hospital_id <> u.id then return jsonb_build_object('ok', false, 'error', 'الطلب ده مش بتاعك'); end if;
  v_old := r.status;
  update public.bd_requests set status = p_status,
    closed_at = case when p_status = 'open' then null else now() end where id = p_id returning * into r;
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
end $$;

commit;

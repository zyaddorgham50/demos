-- 033: لوحة المستشفى — صفحات + أرقام الهيدر من السيرفر
--
-- المشكلة: bd_my_requests كانت بترجّع كل طلبات المستشفى مرة واحدة من غير أي حد.
-- مع ١٢٠ طلب بقى الرد ٤٦ كيلوبايت و٢٦٦ مللي (بنداء واحد على الشبكة)، والمتصفح
-- بيرسم ١٢٠ كارت مرة واحدة. مستشفى بتشتغل سنة هتوصل لضعف الرقم ده، وأول ما تفتح
-- لوحتها على نت ضعيف هتستنى.
-- وكمان أرقام الهيدر («N طلب مفتوح» و«N متبرع») كانت بتتحسب في المتصفح من القايمة
-- نفسها — فأول ما نعمل صفحات، الأرقام كانت هتبقى غلط.
--
-- الحل: الدالة بقت بتاخد p_limit/p_offset وبترجّع total، ومعاها open و pledges
-- محسوبين على كل طلبات المستشفى (مش على الصفحة)، والواجهة بتعرض ٣٠ وتزود بزر.

drop function if exists public.bd_my_requests(text);

create or replace function public.bd_my_requests(p_token text, p_limit integer DEFAULT 30, p_offset integer DEFAULT 0)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; out jsonb; v_lim int; v_off int;
begin
  u := public.bd_auth(p_token);
  if u.id is null or u.role <> 'hospital' then return jsonb_build_object('ok', false, 'error', 'لازم تدخل بحساب مستشفى'); end if;
  v_lim := greatest(1, least(coalesce(p_limit, 30), 100));
  v_off := greatest(0, coalesce(p_offset, 0));
  select coalesce(jsonb_agg(x.j order by x.rank, x.created_at desc, x.id desc), '[]'::jsonb) into out from (
    select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id)) as j,
           case r.status when 'open' then 0 else 1 end as rank, r.created_at, r.id
      from public.bd_requests r
     where r.hospital_id = u.id
     order by rank, r.created_at desc, r.id desc
     limit v_lim offset v_off
  ) x;
  return jsonb_build_object('ok', true, 'requests', out,
    'total', (select count(*) from public.bd_requests r where r.hospital_id = u.id),
    'open', (select count(*) from public.bd_requests r where r.hospital_id = u.id and r.status = 'open'),
    'pledges', (select count(*) from public.bd_pledges pl join public.bd_requests r on r.id = pl.request_id
                 where r.hospital_id = u.id),
    'shown', (select count(*) from jsonb_array_elements(out)), 'offset', v_off);
end $function$;

grant execute on function public.bd_my_requests(text, integer, integer) to anon, authenticated;

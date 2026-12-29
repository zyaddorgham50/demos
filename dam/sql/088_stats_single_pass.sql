/* ٠٨٨ — bd_stats: الأرقام اللي بتظهر في الرئيسية كانت بتتعمل بخمس مسحات منفصلة،
   وواحد منها (count distinct governorate) كان بيعمل فرز خارجي على الديسك لكل صفوف
   الطلبات المفتوحة — ده كان أغلى جزء في فتحة الصفحة الرئيسية.
   دلوقتي: مسحة واحدة للطلبات المفتوحة بتجمّع بالمحافظة (hash aggregate، مفيش فرز)،
   ومنها بيطلع عدد الطلبات وعدد المحافظات مع بعض. و«اتغطى» بقى index-only scan
   على الفهرس الموجود (status, created_at). وفهرس جزئي صغير بيساعد عدّ المفتوحة.
   الأرقام نفسها بالحرف — اتأكدنا بمقارنة md5 لرد الدالة قبل وبعد. */
begin;

create index if not exists bd_requests_open_gov_idx
  on public.bd_requests (hospital_id, governorate) where status = 'open';

CREATE OR REPLACE FUNCTION public.bd_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare v_open bigint; v_govs bigint; v_ful bigint;
begin
  /* عدد الطلبات المفتوحة المحسوبة + عدد المحافظات اللي فيها طلبات — مسحة واحدة */
  with ok as materialized (
    select h.user_id from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
     where h.verified and u.is_active),
  g as (
    select r.governorate, count(*) c
      from public.bd_requests r
     where r.status = 'open' and r.hospital_id in (select user_id from ok)
     group by 1)
  select coalesce(sum(c), 0), count(*) into v_open, v_govs from g;
  select count(*) into v_ful from public.bd_requests where status = 'fulfilled';
  return jsonb_build_object('ok', true,
    'donors', (select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where u.is_active),
    'hospitals', (select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
                   where h.verified and u.is_active),
    'open_requests', v_open,
    'fulfilled', v_ful,
    'governorates', v_govs);
end $function$;

commit;

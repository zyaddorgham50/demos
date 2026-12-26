-- دم — فهارس للأداء (٢٠٢٦-١٢-٢٦، جولة ٦٥)
-- كل فهرس هنا مبني على استعلام حقيقي في app.js/SQL:
--   1) bd_requests(hospital_id, created_at desc): لوحة المستشفى (bd_my_requests) كانت بتعمل Seq Scan على كل الطلبات.
--   2) bd_pledges(donor_id): «تعهداتي» (bd_my_pledges) كانت بتعمل Seq Scan على كل التعهدات.
--   3) bd_notifications(user_id) where read_at is null: عدّاد غير المقروء (بيتنفذ مع كل فتح للتطبيق).

begin;

create index if not exists bd_requests_hospital_idx
  on public.bd_requests (hospital_id, created_at desc);

create index if not exists bd_pledges_donor_idx
  on public.bd_pledges (donor_id);

create index if not exists bd_notifications_unread_idx
  on public.bd_notifications (user_id) where read_at is null;

commit;

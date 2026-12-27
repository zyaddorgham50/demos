-- دم — أرقام الصفحة الرئيسية كانت بتعدّ حاجات مش ظاهرة للمتبرعين (٢٠٢٦-١٢-٢٧، جولة ١٢٥)
-- المشكلة: bd_stats() كانت بتعدّ كل الطلبات المفتوحة وكل المستشفيات الموثّقة من غير ما تسأل
--   إذا كان حساب المستشفى لسه شغّال. لو الإدارة وقفت حساب مستشفى (أو شالت توثيقها)،
--   طلباتها بتختفي من قايمة المتبرعين (bd_public_requests و bd_matching_requests بيفلتروا
--   بـ is_active و verified) — بس العداد على الرئيسية كان بيفضل يقول «فيه طلب مفتوح»
--   و«مستشفى موثّق». الزائر يدوس على العدد ويلاقي القايمة فاضية.
-- الإصلاح: نفس شروط الظهور بالظبط اللي في القايمة (مستشفى موثّق + حسابه شغّال).
--   عدّاد «اتغطى» سايبينه تاريخي (كل الطلبات اللي اتغطت من أول ما المنصة اشتغلت).

CREATE OR REPLACE FUNCTION public.bd_stats()
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
begin
  return jsonb_build_object('ok', true,
    'donors', (select count(*) from public.bd_users u join public.bd_donors d on d.user_id = u.id where u.is_active),
    'hospitals', (select count(*) from public.bd_hospitals h join public.bd_users u on u.id = h.user_id
                   where h.verified and u.is_active),
    'open_requests', (select count(*) from public.bd_requests r
                        join public.bd_hospitals h on h.user_id = r.hospital_id
                        join public.bd_users hu on hu.id = r.hospital_id
                       where r.status = 'open' and h.verified and hu.is_active),
    'fulfilled', (select count(*) from public.bd_requests where status = 'fulfilled'),
    'governorates', (select count(distinct r.governorate) from public.bd_requests r
                        join public.bd_hospitals h on h.user_id = r.hospital_id
                        join public.bd_users hu on hu.id = r.hospital_id
                       where r.status = 'open' and h.verified and hu.is_active)
  );
end $function$;

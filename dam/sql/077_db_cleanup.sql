-- 077: تنظيف صغير في الداتابيز (مراجعة كود جولة ٢٣٧)
--
-- ١) bd_is_mobile(text): دالة قديمة بتعمل نفس شغل bd_valid_phone، ومفيش أي دالة أو
--    تريجر أو كود في التطبيق بيناديها (اتأكدنا بالبحث في كل تعريفات الدوال والتريجرات
--    والكود). بنشيلها عشان ما يفضلش تعريفين لنفس القاعدة.
--
-- ٢) rls_auto_enable(): دالة جاهزة من Supabase (event trigger) وكانت مكشوفة للزائر على
--    /rest/v1/rpc — مش بتسرّب حاجة (بترمي خطأ بره سياق الـevent trigger) لكنها سطح
--    زيادة مش بتاعنا. بنسحب صلاحية التنفيذ منها؛ الـevent trigger نفسه شغال عادي لأن
--    التريجرات بتشتغل بصلاحيات صاحب الدالة.

drop function if exists public.bd_is_mobile(text);

revoke execute on function public.rls_auto_enable() from public;

revoke execute on function public.rls_auto_enable() from anon;

revoke execute on function public.rls_auto_enable() from authenticated;

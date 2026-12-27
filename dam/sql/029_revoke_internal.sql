-- 029: سحب صلاحية النداء المباشر من الدوال الداخلية (مبدأ أقل صلاحية)
--
-- المشكلة: ٢١ دالة داخلية كانت مكشوفة لأي حد عنده المفتاح العام (anon)، رغم إن
-- الواجهة ما بتناديش ولا واحدة فيهم. أخطرها:
--   * bd_auth: بترجّع صف المستخدم كامل — بما فيه pass_hash (هاش كلمة السر). أي حد
--     معاه توكن صالح كان يقدر يجيب الهاش ويعمل عليه تخمين offline بدون rate limit.
--   * bd_job_log: أي حد كان يقدر يكتب في سجل المهام اللي لوحة الأدمن بتعرضه.
--   * bd_pledges_scrub / bd_notifications_cleanup_daily / bd_throttle_cleanup:
--     عمليات صيانة ثقيلة كانت قابلة للتنفيذ من أي حد بدون أي مصادقة.
--
-- الحل: سحب EXECUTE من public/anon/authenticated على الدوال الداخلية بس.
-- الدوال اللي الواجهة بتناديها فعلاً (٣١ دالة) زي ما هي، والدوال الداخلية بتتنادى
-- من جوه دوال SECURITY DEFINER (بتشتغل بصلاحية المالك) فمفيش أي تأثير على التطبيق.


revoke all on function public.bd_admin_ok(text) from public, anon, authenticated;
revoke all on function public.bd_ar(text) from public, anon, authenticated;
revoke all on function public.bd_auth(text) from public, anon, authenticated;
revoke all on function public.bd_bad_type(text) from public, anon, authenticated;
revoke all on function public.bd_can_give_to(text,text) from public, anon, authenticated;
revoke all on function public.bd_days_since_donation(date) from public, anon, authenticated;
revoke all on function public.bd_gov_ok(text) from public, anon, authenticated;
revoke all on function public.bd_govs() from public, anon, authenticated;
revoke all on function public.bd_is_mobile(text) from public, anon, authenticated;
revoke all on function public.bd_job_log(text,jsonb) from public, anon, authenticated;
revoke all on function public.bd_norm_phone(text) from public, anon, authenticated;
revoke all on function public.bd_notifications_cleanup_daily(integer) from public, anon, authenticated;
revoke all on function public.bd_phone_error(text) from public, anon, authenticated;
revoke all on function public.bd_pledges_scrub() from public, anon, authenticated;
revoke all on function public.bd_pledges_scrub_daily(integer) from public, anon, authenticated;
revoke all on function public.bd_pledges_scrub_maybe() from public, anon, authenticated;
revoke all on function public.bd_throttle_cleanup() from public, anon, authenticated;
revoke all on function public.bd_today() from public, anon, authenticated;
revoke all on function public.bd_token_hash(text) from public, anon, authenticated;
revoke all on function public.bd_units_text(integer) from public, anon, authenticated;
revoke all on function public.bd_valid_phone(text) from public, anon, authenticated;

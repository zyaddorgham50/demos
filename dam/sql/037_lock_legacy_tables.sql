-- دم — تقفيل جداول النسخة القديمة (٢٠٢٦-١٢-٢٧، جولة ١٢٢)
-- المشكلة: جداول النسخة الأولى من «دم» (donors, donors_public, requests) لسه موجودة.
--   التلاتة فاضيين (٠ صف) ومش مستخدمين في الكود الحالي (كل الشغل على bd_*)،
--   بس جدول requests كان لسه متاح للزوار (anon) بالقراءة والكتابة — سطح هجوم من غير أي فايدة.
-- الإصلاح: سحب كل الصلاحيات من anon/authenticated عن التلاتة. الجداول نفسها سايبينها
--   (مسح جداول قرار، مش إصلاح) — بس مبقتش متاحة لحد.

revoke all on public.donors from anon, authenticated;
revoke all on public.donors_public from anon, authenticated;
revoke all on public.requests from anon, authenticated;

-- ملاحظة: جداول تطبيق تاني على نفس المشروع (pharmacies, pharmacy_stock, pm_*)
-- فيها داتا حقيقية (١٠ صفوف مخزون) — مستنية قرار زياد، مش بتتلمس من هنا.

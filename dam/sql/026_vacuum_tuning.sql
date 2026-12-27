-- 026: ضبط الـautovacuum للجداول اللي بتتكتب وبتتمسح كتير
--
-- المشكلة: بعد جولات التست المتكررة (إدخال ومسح) الجداول كانت منتفخة: bd_notifications
-- ٧ ميجا وbd_pledges ٤.٨ ميجا وهما فاضيين (٤٨ و٤ صفوف ميتة)، وإجمالي الجداول ١٤ ميجا
-- مقابل ٣٢٨ كيلوبايت بعد VACUUM FULL. الافتراضي (scale_factor = 0.2) معناها إن الجدول
-- لازم يكبر ٢٠٪ قبل ما يتنضف، وده بيخلي الجداول الصغيرة الغزيرة في الكتابة تتضخم.
--
-- الحل: إعدادات autovacuum أدق للجداول دي، عشان تتنضف بسرعة بعد الحذف.

alter table public.bd_notifications set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.02);
alter table public.bd_pledges      set (autovacuum_vacuum_scale_factor = 0.02, autovacuum_analyze_scale_factor = 0.02);
alter table public.bd_throttle     set (autovacuum_vacuum_scale_factor = 0.05, autovacuum_analyze_scale_factor = 0.05);
alter table public.bd_sessions     set (autovacuum_vacuum_scale_factor = 0.05, autovacuum_analyze_scale_factor = 0.05);

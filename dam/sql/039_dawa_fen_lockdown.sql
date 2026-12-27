-- دم — تقفيل تطبيق «دوّاء فين» على نفس مشروع Supabase (٢٠٢٦-١٢-٢٧، جولة ١٢٤)
-- القرار: زياد وافق إن التطبيق التاني يتقفل. الداتا بتفضل زي ما هي — بنسحب الصلاحيات بس.
--
-- اللي كان مكشوف قبل الميجريشن دي (اتأكدت منه بنداء حقيقي بالمفتاح العام):
--   * /rest/v1/pharmacies       -> 200 وقايمة صيدليات بأرقام تليفوناتها (١٠ صفوف)
--   * /rest/v1/pharmacy_stock   -> 200 (صف مخزون)
--   * rpc/pm_public_config      -> 200 وبيسرّب أرقام فودافون كاش وواتساب
--   * rpc/pm_stats, pm_search   -> 200
--   * ٢٩ دالة pm_* متاحة للزوار
--   والسبب: جداول عليها RLS مفعّل بس عليها policies مفتوحة لـ public/anon،
--   وصلاحيات جدول كاملة لـ anon و authenticated.
--
-- اللي بتعمله الميجريشن:
--   ١. تشيل الـ policies المفتوحة من جداول التطبيق التاني (ومن جداول النسخة القديمة بتاعة «دم»).
--   ٢. تسحب كل صلاحيات anon/authenticated عن جداول التطبيق التاني الستة.
--   ٣. تسحب EXECUTE عن كل دوال pm_* من anon/authenticated.
--   ٤. تسحب USAGE عن الـ sequences القديمة.
--   ٥. مفيش أي لمس لأي حاجة بتبدأ بـ bd_ (التطبيق الحالي شغال زي ما هو).
-- ملاحظة: مفيش DELETE ولا DROP لأي جدول أو صف — الداتا كلها في مكانها.

-- ١) الـ policies المفتوحة
drop policy if exists "pharmacies read" on public.pharmacies;
drop policy if exists "pharmacies update" on public.pharmacies;
drop policy if exists "pharmacies insert" on public.pharmacies;
drop policy if exists "demo_all" on public.pharmacy_stock;
drop policy if exists "requests_select" on public.requests;
drop policy if exists "requests_insert" on public.requests;
drop policy if exists "requests_update" on public.requests;

-- ٢) RLS مفعّل + سحب الصلاحيات عن جداول التطبيق التاني
alter table public.pharmacies enable row level security;
alter table public.pharmacy_stock enable row level security;
alter table public.pm_config enable row level security;
alter table public.pm_listings enable row level security;
alter table public.pm_sessions enable row level security;
alter table public.pm_users enable row level security;

revoke all on public.pharmacies from anon, authenticated;
revoke all on public.pharmacy_stock from anon, authenticated;
revoke all on public.pm_config from anon, authenticated;
revoke all on public.pm_listings from anon, authenticated;
revoke all on public.pm_sessions from anon, authenticated;
revoke all on public.pm_users from anon, authenticated;

-- ٣) دوال pm_* — سحب التنفيذ عن الزوار والمستخدمين
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'pm\_%'
  loop
    execute format('revoke all on function %s from anon, authenticated, public', f.sig);
  end loop;
end $$;

-- ٤) الـ sequences القديمة
revoke all on sequence public.donors_id_seq from anon, authenticated;
revoke all on sequence public.requests_id_seq from anon, authenticated;

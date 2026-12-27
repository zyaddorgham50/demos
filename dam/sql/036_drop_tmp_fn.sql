-- دم — سدّ ثغرة: دالة أدمن مؤقتة كانت مكشوفة للزوار (٢٠٢٦-١٢-٢٧، جولة ١٢٢)
-- المشكلة: الدالة tmp_bd_admin_donors كانت لسه موجودة من جولة تست قديمة.
--   كانت SECURITY DEFINER ومتاحة للـ anon (يعني أي حد معاه المفتاح اللي في app.js)،
--   وكانت بتتأكد إن p_code مش null وخلاص — من غير ما تتأكد إن الكود صح.
--   يعني أي حد يقدر ينده عليها بـ p_code='x' وياخد قايمة كل المتبرعين بأرقامهم.
-- الإصلاح: اتحذفت، وضفنا حارس عام يشيل صلاحية anon/authenticated عن أي دالة اسمه بيبدأ بـ tmp_.

do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig
             from pg_proc p join pg_namespace n on n.oid = p.pronamespace
            where n.nspname = 'public' and p.proname like 'tmp\_%'
  loop
    execute format('revoke all on function %s from anon, authenticated', f.sig);
  end loop;
end $$;

drop function if exists public.tmp_bd_admin_donors(text, text, integer);

-- تأكيد: مفيش دالة في public متاحة للـ anon من غير ما تتأكد من الكود أو التوكن،
-- غير الدوال العامة المقصودة (bd_public_*, bd_stats, bd_login, bd_register_*, bd_admin_*, pm_*).
comment on function public.bd_admin_donors(text, text, integer, integer) is
  'لوحة الإدارة — لازم p_code صح (bd_admin_ok)؛ أي دالة إدارية لازم تعدي على نفس الفحص';

-- دم — جلسة متجددة مع الاستخدام (٢٠٢٦-١٢-٢٦، جولة ٨١)
-- المشكلة: الجلسة كانت ٩٠ يوم من وقت الدخول بس. المستخدم اللي بيدخل كل أسبوع كان برضه
--   بيتطرد في اليوم ٩١، وده مزعج لتطبيق بيتفتح من على الشاشة الرئيسية للموبايل.
-- الحل: كل استخدام للجلسة بيمدّدها لـ ٩٠ يوم من آخر استخدام (سقف متحرك، مش تراكمي).
--   التمديد بيحصل مرة واحدة في اليوم على الأكثر (شرط expires_at < now() + 89 يوم)،
--   فمفيش كتابة على الداتابيز مع كل نداء — النداءات العادية بتقرأ بس.

CREATE OR REPLACE FUNCTION public.bd_auth(p_token text)
 RETURNS bd_users
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public', 'extensions'
AS $function$
declare u public.bd_users;
begin
  if coalesce(p_token,'') = '' then return null; end if;
  select us.* into u from public.bd_sessions s join public.bd_users us on us.id = s.user_id
   where s.token = p_token and s.expires_at > now() and us.is_active;
  if u.id is null then return null; end if;
  /* تمديد الجلسة مع الاستخدام — مرة كل يوم على الأكثر، عشان ما نكتبش في الداتابيز مع كل نداء */
  update public.bd_sessions set expires_at = now() + interval '90 days'
   where token = p_token and expires_at < now() + interval '89 days';
  return u;
end $function$;

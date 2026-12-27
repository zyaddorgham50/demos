-- 018: تغيير كلمة السر من داخل الحساب (متبرع أو مستشفى)
--
-- كان مفيش أي طريقة لتغيير كلمة السر بعد التسجيل، فأي حد نسيها كان حسابه بيضيع.
-- الدالة دي بتطلب كلمة السر الحالية (تأكيد إن اللي بيعمل التغيير صاحب الحساب)،
-- بتقفل كل الجلسات التانية بعد التغيير (لو التوكن كان مسروق)، وبتحمي المحاولات
-- بـ throttle ٥ محاولات كل ربع ساعة على مستوى الحساب.

create or replace function public.bd_change_password(p_token text, p_old text, p_new text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public', 'extensions'
as $function$
declare u public.bd_users; v_bucket text; v_cur text; v_n int;
begin
  u := public.bd_auth(p_token);
  if u.id is null then return jsonb_build_object('ok', false, 'error', 'الجلسة انتهت، ادخل تاني'); end if;
  v_bucket := 'pass:' || u.id::text;
  if public.bd_throttle_over(v_bucket, 5) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات كتير. استنى ربع ساعة وجرب تاني');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_old, ''), u.pass_hash) then
    perform public.bd_throttle_hit(v_bucket, 900);
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الحالية غلط');
  end if;
  if length(coalesce(p_new, '')) < 6 then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الجديدة لازم ٦ حروف أو أرقام على الأقل');
  end if;
  if p_new = p_old then
    return jsonb_build_object('ok', false, 'error', 'كلمة السر الجديدة لازم تكون مختلفة عن القديمة');
  end if;
  perform public.bd_throttle_clear(v_bucket);
  v_cur := public.bd_token_hash(p_token);
  update public.bd_users set pass_hash = extensions.crypt(p_new, extensions.gen_salt('bf', 10)) where id = u.id;
  /* كل جلسة تانية لنفس الحساب تتقفل — الجلسة الحالية بس هي اللي تفضل */
  delete from public.bd_sessions where user_id = u.id and token <> v_cur;
  get diagnostics v_n = row_count;
  return jsonb_build_object('ok', true, 'others_closed', v_n);
end $function$;

revoke all on function public.bd_change_password(text, text, text) from public;
grant execute on function public.bd_change_password(text, text, text) to anon, authenticated;

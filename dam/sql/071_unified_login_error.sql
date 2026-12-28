-- جولة ٢٢٣: توحيد رسالة فشل الدخول (قرار زياد عبر main).
-- قبل كده: «مفيش حساب بالرقم ده» لما الرقم مش مسجل، و«كلمة السر غلط» لما الرقم مسجل
-- والباسورد غلط — يعني أي حد يقدر يعرف إذا كان رقم موبايل مسجل على المنصة ولا لأ.
-- بعد كده: الرسالة واحدة في الحالتين: «الرقم أو كلمة السر غلط».
-- ملاحظة: رسالة «الحساب موقوف» بتفضل زي ما هي لأنها بتظهر بعد التحقق من كلمة السر
-- (صاحب الحساب بس هو اللي بيشوفها)، فمفيش كشف لأي حد تاني.

create or replace function public.bd_login(p_phone text, p_password text)
returns jsonb language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_phone text; u public.bd_users; v_token text; v_ip text; v_bucket text;
begin
  v_phone := public.bd_norm_phone(p_phone);
  v_ip := public.bd_client_ip();
  v_bucket := 'login:phone:' || coalesce(nullif(v_phone, ''), 'na');
  if public.bd_throttle_over(v_bucket, 8) or public.bd_throttle_over('login:ip:' || v_ip, 60) then
    return jsonb_build_object('ok', false, 'throttled', true,
      'error', 'محاولات دخول كتير. استنى ربع ساعة وجرب تاني');
  end if;
  select * into u from public.bd_users where phone = v_phone;
  if u.id is null then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    /* نفس رسالة كلمة السر الغلط — عشان ما نكشفش إذا كان الرقم مسجل ولا لأ */
    return jsonb_build_object('ok', false, 'error', 'الرقم أو كلمة السر غلط');
  end if;
  if u.pass_hash <> extensions.crypt(coalesce(p_password, ''), u.pass_hash) then
    perform public.bd_throttle_hit(v_bucket, 900);
    perform public.bd_throttle_hit('login:ip:' || v_ip, 900);
    return jsonb_build_object('ok', false, 'error', 'الرقم أو كلمة السر غلط');
  end if;
  /* كلمة السر صح: من هنا الرسايل تقدر تكون مفصّلة (صاحب الحساب بس بيشوفها) */
  if not u.is_active then return jsonb_build_object('ok', false, 'error', 'الحساب موقوف، كلم إدارة المنصة'); end if;
  perform public.bd_throttle_clear(v_bucket);
  delete from public.bd_sessions where expires_at < now() - interval '1 day';
  v_token := encode(extensions.gen_random_bytes(24), 'hex');
  insert into public.bd_sessions(token, user_id) values (public.bd_token_hash(v_token), u.id);
  if u.role = 'donor' then return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_donor_json(u)); end if;
  return jsonb_build_object('ok', true, 'token', v_token, 'user', public.bd_hospital_json(u));
end $$;

grant execute on function public.bd_login(text,text) to anon, authenticated;

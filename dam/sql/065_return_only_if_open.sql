-- 065: إشعار الرجوع ما يتبعتش لمتبرع الطلب بتاعه اتقفل خلاص.
-- كان بيمشي على كل إشعار توقف لسه ما اتردّش ويبعت «الطلب رجع ومحتاج متبرعين»
-- حتى لو المستشفى قفلت الطلب (أو الطلب اتشال) وهو متوقف — يعني المتبرع يتقال له
-- «ارجع سجل» على طلب مش موجود. دلوقتي: بنعلّم إشعار التوقف إنه اتردّ (عشان ما
-- يتبعتش تاني) وبس اللي لسه عنده استعداد على طلب مفتوح هو اللي بيوصله الرجوع.

create or replace function public.bd_notify_return(p_hospital uuid)
returns int language plpgsql security definer set search_path to 'public','extensions' as $$
declare v_ids uuid[]; v_users uuid[]; v_name text; v_n int := 0;
begin
  /* القفل جوه subquery: for update ممنوع مع aggregate في نفس المستوى */
  select array_agg(t.id), array_agg(t.user_id) into v_ids, v_users from (
    select id, user_id from public.bd_notifications
     where subject_id = p_hospital and kind = 'request_closed' and paired_at is null
     for update
  ) t;
  if v_ids is null then return 0; end if;
  select coalesce(nullif(trim(org_name), ''), 'المستشفى') into v_name
    from public.bd_hospitals where user_id = p_hospital;
  /* paired_at = now() على إشعار الرجوع نفسه: عشان ما يتقراش هو كمان كإشعار
     «مستني رجوع» في المرة الجاية (كان بيتبعت رجوع لكل رجوع → تكرار) */
  insert into public.bd_notifications(user_id, kind, title, body, request_id, subject_id, paired_at)
  select u, 'request_closed', 'الطلب رجع تاني',
         coalesce(v_name, 'المستشفى') || ' — الطلب رجع ومحتاج متبرعين تاني. لو لسه تقدر تساعد، افتح الطلب وسجل استعدادك.',
         null::uuid, p_hospital, now()
    from unnest(v_users) u
   where exists (select 1 from public.bd_pledges pl
                   join public.bd_requests r on r.id = pl.request_id
                  where pl.donor_id = u and r.hospital_id = p_hospital and r.status = 'open');
  get diagnostics v_n = row_count;
  update public.bd_notifications set paired_at = now() where id = any(v_ids);
  return v_n;
end $$;

revoke execute on function public.bd_notify_return(uuid) from public, anon, authenticated;

/* ٠٨٦ — bd_request_json: شيل closed_at
   مش مستخدم في أي مكان في الواجهة (grep = ٠ في app.js وadmin.js)، وبيتحسب لكل صف
   في كل قايمة (الرئيسية، الطلبات، المتوافقة، لوحة المستشفى) — ~٤٠ بايت للصف. */
begin;

CREATE OR REPLACE FUNCTION public.bd_request_json(r bd_requests, p_pledges bigint DEFAULT 0, p_full boolean DEFAULT true)
 RETURNS jsonb
 LANGUAGE sql
 IMMUTABLE
AS $function$
  select jsonb_build_object(
    'id', r.id, 'blood_type', r.blood_type, 'units', r.units,
    'hospital_name', r.hospital_name, 'governorate', r.governorate, 'area', r.area,
    'urgency', r.urgency, 'status', r.status, 'created_at', r.created_at,
    'reopened_at', r.reopened_at, 'pledges', p_pledges
  ) || case when p_full then jsonb_build_object(
    'patient_name', r.patient_name, 'address', r.address,
    'contact_phone', r.contact_phone, 'note', r.note
  ) else '{}'::jsonb end;
$function$;

revoke execute on function public.bd_request_json(bd_requests, bigint, boolean) from anon, authenticated;

commit;

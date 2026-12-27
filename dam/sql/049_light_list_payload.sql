-- 049: قايمة الطلبات هي أكتر نداء في التطبيق، وكانت بترجّع لكل طلب العنوان ورقم
-- التواصل والملاحظات واسم المريض — وكل ده مش مستخدم في الكارت أصلًا (بيتبني من
-- النوع والمستشفى والمكان والوقت). قياس على سطر واحد: ٦٣٢ بايت، منهم ٣٢٠ مش
-- محتاجينهم — يعني نص الحجم على نت موبايل بطيء.
-- الحل من غير تكرار: نفس دالة bd_request_json، بباراميتر p_full. القايمة بتطلب
-- النسخة الخفيفة، وصفحة الطلب بتطلب الكاملة زي ما هي.

drop function if exists public.bd_request_json(bd_requests, bigint);

create or replace function public.bd_request_json(r bd_requests, p_pledges bigint default 0, p_full boolean default true)
returns jsonb language sql immutable as $$
  select jsonb_build_object(
    'id', r.id, 'blood_type', r.blood_type, 'units', r.units,
    'hospital_name', r.hospital_name, 'governorate', r.governorate, 'area', r.area,
    'urgency', r.urgency, 'status', r.status, 'created_at', r.created_at,
    'closed_at', r.closed_at, 'pledges', p_pledges
  ) || case when p_full then jsonb_build_object(
    'patient_name', r.patient_name, 'address', r.address,
    'contact_phone', r.contact_phone, 'note', r.note
  ) else '{}'::jsonb end;
$$;

# دم — مرجع قاعدة البيانات

> ملف مولّد من قاعدة البيانات الحية نفسها (جولة ٢٣٩). أي تعديل في الجداول أو الدوال لازم يتحدّث هنا.


## ١) الجداول

| الجدول | RLS | الحجم | الأعمدة |
|---|---|---|---|
| `bd_config` | مفعّل | 64 kB | `key`، `value` |
| `bd_donors` | مفعّل | 184 kB | `user_id`، `blood_type`، `governorate`، `area`، `birth_year`، `weight`، `last_donation`، `notes`، `updated_at` |
| `bd_hospitals` | مفعّل | 88 kB | `user_id`، `org_name`، `kind`، `governorate`، `area`، `address`، `contact_phone`، `license_no`، `verified`، `verified_at`، `notes` |
| `bd_notifications` | مفعّل | 5232 kB | `id`، `user_id`، `kind`، `title`، `body`، `request_id`، `read_at`، `created_at`، `subject_id`، `paired_at` |
| `bd_pledges` | مفعّل | 2696 kB | `id`، `request_id`، `donor_id`، `donor_name`، `donor_phone`، `blood_type`، `note`، `created_at`، `scrubbed_at`، `claim_hash` |
| `bd_requests` | مفعّل | 960 kB | `id`، `hospital_id`، `blood_type`، `units`، `patient_name`، `hospital_name`، `governorate`، `area`، `address`، `contact_phone`، `note`، `urgency`، `status`، `created_at`، `closed_at`، `idem_key`، `reopened_at` |
| `bd_sessions` | مفعّل | 64 kB | `token`، `user_id`، `created_at`، `expires_at` |
| `bd_throttle` | مفعّل | 64 kB | `bucket`، `hits`، `reset_at`، `updated_at` |
| `bd_users` | مفعّل | 368 kB | `id`، `role`، `phone`، `pass_hash`، `name`، `is_active`، `created_at` |
| `donors` | مفعّل | 48 kB | `id`، `name`، `blood_type`، `governorate`، `area`، `phone`، `last_donation_date`، `created_at`، `token` |
| `requests` | مفعّل | 32 kB | `id`، `blood_type`، `units`، `hospital`، `address`، `contact_phone`، `note`، `status`، `created_at` |

### العلاقات (Foreign keys)

- **bd_donors**: `FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE`
- **bd_hospitals**: `FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE`
- **bd_notifications**: `FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE`؛ `FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE`
- **bd_pledges**: `FOREIGN KEY (donor_id) REFERENCES bd_users(id) ON DELETE SET NULL`؛ `FOREIGN KEY (request_id) REFERENCES bd_requests(id) ON DELETE CASCADE`
- **bd_requests**: `FOREIGN KEY (hospital_id) REFERENCES bd_users(id) ON DELETE CASCADE`
- **bd_sessions**: `FOREIGN KEY (user_id) REFERENCES bd_users(id) ON DELETE CASCADE`

### الفهارس

- `bd_notifications_user_idx` — bd_notifications_user_idx ON public.bd_notifications USING btree (user_id, created_at DESC)
- `bd_notifications_unread_idx` — bd_notifications_unread_idx ON public.bd_notifications USING btree (user_id) WHERE (read_at IS NULL)
- `bd_notifications_created_idx` — bd_notifications_created_idx ON public.bd_notifications USING btree (created_at)
- `bd_notifications_subject_idx` — bd_notifications_subject_idx ON public.bd_notifications USING btree (subject_id) WHERE ((subject_id IS NOT NULL) AND (paired_at IS NULL))
- `bd_pledges_req_idx` — bd_pledges_req_idx ON public.bd_pledges USING btree (request_id)
- `bd_pledges_uniq` — unique bd_pledges_uniq ON public.bd_pledges USING btree (request_id, donor_phone)
- `bd_pledges_donor_idx` — bd_pledges_donor_idx ON public.bd_pledges USING btree (donor_id)
- `bd_requests_open_idx` — bd_requests_open_idx ON public.bd_requests USING btree (status, created_at DESC)
- `bd_requests_type_idx` — bd_requests_type_idx ON public.bd_requests USING btree (blood_type, status)
- `bd_requests_hospital_idx` — bd_requests_hospital_idx ON public.bd_requests USING btree (hospital_id, created_at DESC)
- `bd_requests_idem_uniq` — unique bd_requests_idem_uniq ON public.bd_requests USING btree (hospital_id, idem_key) WHERE (idem_key IS NOT NULL)
- `bd_sessions_expires_idx` — bd_sessions_expires_idx ON public.bd_sessions USING btree (expires_at)
- `bd_throttle_reset_idx` — bd_throttle_reset_idx ON public.bd_throttle USING btree (reset_at)
- `bd_users_phone_key` — unique bd_users_phone_key ON public.bd_users USING btree (phone)
- `donors_phone_key` — unique donors_phone_key ON public.donors USING btree (phone)

> جداول `donors` و`requests` القديمة لسه موجودة وفاضية (RLS مفعّل، مفيش صلاحيات)، ومش مستخدمة في أي حاجة — بتتشال بس بطلب صريح من صاحب المنصة.


## ٢) الدوال (API التطبيق)

| الدالة | الباراميترات | بترجع | مكشوفة للزائر | مستخدمة في |
|---|---|---|---|---|
| `bd_admin_delete_request` | p_code text, p_id text | jsonb | أيوة | التطبيق/اللوحة |
| `bd_admin_delete_user` | p_code text, p_id text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_donors` | p_code text, p_q text, p_limit integer, p_offset integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_hospitals` | p_code text, p_q text, p_limit integer, p_offset integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_login` | p_code text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_ok` | p_code text | boolean | لأ | من دوال تانية |
| `bd_admin_requests` | p_code text, p_q text, p_limit integer, p_offset integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_set_status` | p_code text, p_id text, p_status text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_set_user_active` | p_code text, p_id text, p_active boolean | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_stats` | p_code text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_admin_verify` | p_code text, p_id text, p_verified boolean | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_ar` | p_text text | text | لأ | من دوال تانية |
| `bd_auth` | p_token text | bd_users | لأ | من دوال تانية، التستات |
| `bd_bad_type` | p text | boolean | لأ | من دوال تانية |
| `bd_can_give_to` | p_donor text, p_recipient text | boolean | لأ | من دوال تانية |
| `bd_change_password` | p_token text, p_old text, p_new text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_claim_pledges` | p_token text, p_claims text[] | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_client_ip` | — | text | لأ | من دوال تانية، التستات |
| `bd_create_request` | p_token text, p_blood text, p_units integer, p_patient text, p_hospital_name text, p_gov text, p_area text, p_address text, p_contact text, p_note text, p_urgency text, p_idem text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_days_since_donation` | p_last date | integer | لأ | من دوال تانية |
| `bd_donor_blocked_reason` | p_user_id uuid | text | لأ | من دوال تانية، التستات |
| `bd_donor_json` | u bd_users | jsonb | لأ | من دوال تانية |
| `bd_gov_ok` | p_gov text | boolean | لأ | من دوال تانية |
| `bd_govs` | — | text[] | لأ | من دوال تانية |
| `bd_hospital_json` | u bd_users | jsonb | لأ | من دوال تانية |
| `bd_job_log` | p_job text, p_result jsonb | void | لأ | التستات، cron |
| `bd_login` | p_phone text, p_password text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_logout` | p_token text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_matching_requests` | p_token text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_me_json` | p_token text | jsonb | أيوة | من دوال تانية، التطبيق/اللوحة، التستات |
| `bd_my_pledges` | p_token text, p_limit integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_my_requests` | p_token text, p_limit integer, p_offset integer, p_status text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_norm_phone` | p text | text | لأ | من دوال تانية |
| `bd_notifications` | p_token text, p_limit integer, p_offset integer | jsonb | أيوة | من دوال تانية، التطبيق/اللوحة، التستات |
| `bd_notifications_cleanup` | — | jsonb | لأ | من دوال تانية، التستات |
| `bd_notifications_cleanup_daily` | p_hour integer | jsonb | لأ | التستات، cron |
| `bd_notifications_read` | p_token text, p_id text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_notify_request_return` | p_request uuid | integer | لأ | من دوال تانية |
| `bd_notify_return` | p_hospital uuid | integer | لأ | من دوال تانية |
| `bd_phone_error` | p text | text | لأ | من دوال تانية |
| `bd_pledge` | p_token text, p_request_id text, p_name text, p_phone text, p_note text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_pledges_scrub` | — | jsonb | لأ | من دوال تانية، التستات |
| `bd_pledges_scrub_daily` | p_hour integer | jsonb | لأ | التستات، cron |
| `bd_pledges_scrub_maybe` | — | void | لأ | من دوال تانية |
| `bd_public_request` | p_id text, p_token text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_public_requests` | p_type text, p_gov text, p_limit integer, p_offset integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_q_tokens` | p text | text[] | لأ | من دوال تانية |
| `bd_register_donor` | p_phone text, p_password text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_register_hospital` | p_phone text, p_password text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_request_json` | r bd_requests, p_pledges bigint, p_full boolean | jsonb | لأ | من دوال تانية، التستات |
| `bd_request_pledges` | p_token text, p_id text, p_limit integer, p_offset integer | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_sessions_cleanup` | — | jsonb | لأ | التستات، cron |
| `bd_set_request_status` | p_token text, p_id text, p_status text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_stats` | — | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_throttle_cleanup` | — | jsonb | لأ | من دوال تانية، التستات، cron |
| `bd_throttle_clear` | p_bucket text | void | لأ | من دوال تانية، التستات |
| `bd_throttle_hit` | p_bucket text, p_window_secs integer | integer | لأ | من دوال تانية |
| `bd_throttle_over` | p_bucket text, p_max integer | boolean | لأ | من دوال تانية |
| `bd_today` | — | date | لأ | من دوال تانية، التستات |
| `bd_token_hash` | p_token text | text | لأ | من دوال تانية، التستات |
| `bd_units_text` | p_n integer | text | لأ | من دوال تانية |
| `bd_unpledge` | p_token text, p_request_id text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_update_donor` | p_token text, p_name text, p_blood text, p_gov text, p_area text, p_birth_year integer, p_weight integer, p_last_donation date, p_notes text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_update_hospital` | p_token text, p_org text, p_kind text, p_gov text, p_area text, p_address text, p_contact text, p_license text | jsonb | أيوة | التطبيق/اللوحة، التستات |
| `bd_valid_phone` | p text | boolean | لأ | من دوال تانية |

## ٣) المهام المجدولة

| المهمة | الجدولة | اللي بتعمله |
|---|---|---|
| `bd-notifications-cleanup` | `15 * * * *` | `public.bd_job_log('notifications_cleanup', public.bd_notifications_cleanup_daily())` |
| `bd-pledges-scrub` | `40 * * * *` | `public.bd_job_log('pledges_scrub', public.bd_pledges_scrub_daily())` |
| `bd-sessions-cleanup` | `25 * * * *` | `public.bd_job_log('sessions_cleanup', public.bd_sessions_cleanup())` |
| `bd-throttle-cleanup` | `50 * * * *` | `public.bd_job_log('throttle_cleanup', public.bd_throttle_cleanup())` |

## ٤) قواعد الاحتفاظ بالبيانات

| البيانات | المدة | اللي بينفّذها |
|---|---|---|
| رقم المتبرع في استعداد | يتمسح بعد ٣٠ يوم من تقفيل الطلب | `bd_pledges_scrub` (كل ساعة، تنفيذ فعلي ٣ صباحًا بتوقيت القاهرة) |
| الإشعارات المقروءة | ٩٠ يوم | `bd_notifications_cleanup` |
| أي إشعار | ١٨٠ يوم | `bd_notifications_cleanup` |
| الجلسات المنتهية | يوم سماح بعد الانتهاء | `bd_sessions_cleanup` |
| عدّادات الحماية (IP) | يوم بعد انتهاء النافذة | `bd_throttle_cleanup` |


## ٥) إزاي التطبيق بيكلم القاعدة

- التطبيق (app.js) واللوحة (admin.js) بيستخدموا نفس الطبقة: `DamLib.makeRpc(url, key)` في lib.js — POST على
  `/rest/v1/rpc/<اسم الدالة>` بمفتاح anon، والتوكن بيتاخد في البادي (`p_token`) مش في الهيدر.
- الجلسة بتتخزن في `localStorage` تحت `dam.v2.token`، والتوكن نفسه (مش الهاش) هو اللي بيتبعت.
- نداءات القراءة ليها مدة انتظار ١٥ ثانية ومحاولة تانية تلقائية لو الشبكة قطعت؛ النداءات اللي بتكتب
  بتاخد ٤٥ ثانية من غير إعادة (عشان ما تتكررش بالغلط).
- نفس النداء المتكرر في نفس اللحظة بيتلغي (inflight) — دبل كليك على «سجل استعداد» ما يبعتش مرتين.
- `tests/rpc_contract.py` بيتأكد إن كل نداء في الكود مطابق لتوقيع الدالة في القاعدة.


## ٦) نموذج الأمان

- الجداول عليها RLS مفعّل، ومفيش أي سياسة (policies) للزائر — يعني مفيش قراءة أو كتابة مباشرة من الـAPI.
- كل الوصول بيمر من دوال `SECURITY DEFINER`، والصلاحيات مسحوبة افتراضيًا (alter default privileges) وبعدين بتتدي صراحة.
- `authz_test.py` بيفشل لو ظهرت دالة مكشوفة زيادة، و`rpc_contract.py` بيتأكد إن كل نداء في التطبيق مطابق لتوقيع الدالة.
- الجلسات: التوكن بيتخزن كـhash (`bd_token_hash`)، ومدة الجلسة ٩٠ يوم مع تمديد عند الاستخدام.
- الحماية من المحاولات المتكررة: ٨ محاولات دخول فاشلة/رقم/١٥ دقيقة، ٦٠/IP، ٢٠ تسجيل/ساعة/IP،
  ٥ استعدادات/رقم/ساعة، ٥ محاولات تغيير كلمة سر/حساب/١٥ دقيقة، ١٠ محاولات كود إدارة/IP/١٥ دقيقة.
- كود الإدارة متخزن bcrypt hash في `bd_config` (مفتاح `admin_code_hash`) — مش في الكود.

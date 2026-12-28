"""وعد الخصوصية من أوله لآخره + حدود المهام المجدولة (جولة ٢٢٩).

التطبيق بيوعد المستخدم بثلاث حاجات، وكلها شغالة على مهام pg_cron:
  ١) «رقم المتبرع بيتشال بعد ٣٠ يوم من تقفيل الطلب».
  ٢) الإشعارات المقروءة تتمسح بعد ٩٠ يوم، وأي إشعار بعد ١٨٠ يوم.
  ٣) الجلسات المنتهية تتمسح بعد يوم سماح، وعدّادات الحماية بعد يوم من انتهاء النافذة.

التست بيمشي على الداتابيز الحقيقية وبيقيس الحدود بالظبط (٨٩/٩٠ يوم، ٢٩/٣٠ يوم…)،
وبيتأكد إن اللي اتمسح اتمسح واللي لسه في وقته فضل، وإن الشاشات اللي المستشفى
والمتبرع بيشوفوها بعد المسح مقطوعة صح (مفيش رقم، مفيش إعادة فتح، مفيش صف ضايع).
وبعدها بيرجّع الداتابيز نضيفة.

التشغيل: python3 tests/privacy_retention.py   (كود الخروج ١ لو فيه أي فشل)
"""
import json
import os
import re
import urllib.error
import urllib.request

import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

HP, DP = '01000099601', '01000099602'
CODE = 'test229code'
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:300] if detail else ''))


def rpc(name, body):
    req = urllib.request.Request(URL + '/rest/v1/rpc/' + name, method='POST',
                                 data=json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode())


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c


C = db()
cur = C.cursor()


def cleanup():
    cur.execute("""delete from bd_notifications where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone in (%s,%s)));
                   delete from bd_requests where hospital_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_sessions where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_hospitals where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_donors where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_users where phone in (%s,%s);
                   delete from bd_throttle;""", (HP, DP) * 7)


cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
BASE = cur.fetchone()
cur.execute("select value from bd_config where key='admin_code_hash'")
HASH0 = cur.fetchone()[0]

print('\n١) تجهيز: مستشفى مفعّلة + طلب + متبرع سجل استعداد')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ٢٢٩',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع الجمهورية ٩', 'p_contact': HP, 'p_license': 'LIC-229'})
htok = h.get('token', '')
check('المستشفى اتسجلت', bool(htok), str(h))
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
r1 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O-', 'p_units': 2, 'p_patient': 'مريض ٢٢٩',
                               'p_hospital_name': '', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                               'p_address': 'شارع الجمهورية ٩', 'p_contact': HP, 'p_note': '',
                               'p_urgency': 'normal'})
rid = (r1.get('request') or {}).get('id', '')
check('الطلب اتنشر', bool(rid), str(r1))

dn = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع تست ٢٢٩',
                               'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1997,
                               'p_weight': 80, 'p_last_donation': None, 'p_notes': ''})
dtok = dn.get('token', '')
check('المتبرع اتسجل', bool(dtok), str(dn))
pl = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': 'مستعد بكرة'})
check('الاستعداد اتسجل', pl.get('ok') is True, str(pl))
check('رسالة التأكيد فيها الرقم', DP in str(pl.get('message', '')), str(pl.get('message')))

print('\n٢) الطلب لسه مفتوح → مفيش مسح مهما قدم')
cur.execute("update bd_requests set created_at = now() - interval '400 days' where id=%s", (rid,))
s0 = cur.execute("select public.bd_pledges_scrub()") or cur.fetchone()[0]
check('طلب مفتوح عمره ٤٠٠ يوم: مفيش مسح', (s0 or {}).get('scrubbed') == 0, str(s0))

print('\n٣) المستشفى قفلت الطلب من ٢٩ يوم → لسه في وقته')
c1 = rpc('bd_set_request_status', {'p_token': htok, 'p_id': rid, 'p_status': 'fulfilled'})
check('الطلب اتقفل', c1.get('ok') is True, str(c1))
cur.execute("update bd_requests set closed_at = now() - interval '29 days' where id=%s", (rid,))
cur.execute("select public.bd_pledges_scrub()")
s1 = cur.fetchone()[0]
check('٢٩ يوم من التقفيل: لسه ممسحش', (s1 or {}).get('scrubbed') == 0, str(s1))
cur.execute("select donor_phone, scrubbed_at from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('الرقم لسه موجود', row and row[0] == DP, str(row))

print('\n٤) ٣١ يوم من التقفيل → الرقم لازم يتمسح')
cur.execute("update bd_requests set closed_at = now() - interval '31 days' where id=%s", (rid,))
cur.execute("select public.bd_pledges_scrub()")
s2 = cur.fetchone()[0]
check('المهمة مسحت صف واحد', (s2 or {}).get('scrubbed') == 1, str(s2))
cur.execute("select donor_phone, scrubbed_at, donor_name from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('الرقم بقى scrubbed', row and str(row[0]).startswith('scrubbed:'), str(row))
check('scrubbed_at اتسجل', row and row[1] is not None)
check('الاسم لسه موجود (الوعد عن الرقم بس)', row and row[2] == 'متبرع تست ٢٢٩', str(row))
cur.execute("select public.bd_pledges_scrub()")
s3 = cur.fetchone()[0]
check('التشغيل التاني مش بيمسح حاجة (idempotent)', (s3 or {}).get('scrubbed') == 0, str(s3))

print('\n٥) اللي المستشفى بتشوفه بعد المسح')
hp = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50, 'p_offset': 0})
plist = (hp or {}).get('pledges') or []
check('القايمة رجعت', hp.get('ok') is True and len(plist) == 1, str(hp)[:200])
p0 = plist[0] if plist else {}
check('الصف معلّم scrubbed', p0.get('scrubbed') is True, str(p0))
check('الرقم مش راجع خالص', not p0.get('phone'), str(p0.get('phone')))
check('الرقم الخام مش موجود في أي حقل', DP not in json.dumps(hp, ensure_ascii=False))
check('الاسم لسه بيبان للمستشفى', p0.get('name') == 'متبرع تست ٢٢٩', str(p0.get('name')))

print('\n٦) بعد المسح: مفيش إعادة فتح للطلب')
# المستشفى أصلاً مش بتقدر ترجّع طلب مفتوح — ده قرار إدارة
ro = rpc('bd_set_request_status', {'p_token': htok, 'p_id': rid, 'p_status': 'open'})
check('المستشفى مش بتقدر ترجّع الطلب مفتوح', ro.get('ok') is False, str(ro))
# والإدارة كمان ممنوعة لو الأرقام اتمسحت: الاسم/الرقم اللي المستشفى محتاجاه مش موجود
cur.execute("update bd_config set value = crypt(%s, gen_salt('bf', 6)) where key='admin_code_hash'", (CODE,))
ar = rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid, 'p_status': 'open'})
check('إعادة الفتح من الإدارة مرفوضة بعد المسح', ar.get('ok') is False, str(ar))
check('الرسالة بتشرح السبب', 'اتمسحت' in str(ar.get('error', '')), str(ar.get('error')))

print('\n٧) المتبرع لسه شايف استعداده في «استعداداتي»')
mp = rpc('bd_my_pledges', {'p_token': dtok})
rows = (mp or {}).get('pledges') or []
check('الاستعداد لسه في القايمة', len(rows) == 1, str(mp)[:200])
check('حالة الطلب ظاهرة مقفول', ((rows[0].get('request') or {}).get('status') if rows else None) == 'fulfilled', str(rows)[:200])
check('الطلب مش ضايع من القايمة', bool((rows[0].get('request') or {}).get('id')) if rows else False)

print('\n٨) حدود تنظيف الإشعارات (٩٠ يوم مقروء / ١٨٠ يوم أي إشعار)')
cur.execute("select id from bd_users where phone=%s", (DP,))
duid = cur.fetchone()[0]
ids = {}
for tag, read_age, made_age in [('n1', 91, 100), ('n2', 89, 100), ('n3', None, 181), ('n4', None, 179)]:
    cur.execute("""insert into bd_notifications(user_id, kind, title, body, created_at, read_at)
                   values (%s,'new_request','تست ٢٢٩',%s, now() - (%s || ' days')::interval,
                           case when %s is null then null else now() - (%s || ' days')::interval end)
                   returning id""", (duid, tag, made_age, read_age, read_age))
    ids[tag] = cur.fetchone()[0]
cur.execute("select public.bd_notifications_cleanup()")
nc = cur.fetchone()[0]
check('المهمة رجعت نتيجة', isinstance(nc, dict) and nc.get('ok') is True, str(nc))
check('مقروء ٩١ يوم: اتمسح', nc.get('read_removed') == 1, str(nc))
check('أقدم من ١٨٠ يوم: اتمسح', nc.get('old_removed') == 1, str(nc))
cur.execute("select id::text from bd_notifications where id::text = any(%s)", (list(ids.values()),))
left = {str(r[0]) for r in cur.fetchall()}
check('مقروء ٨٩ يوم: فضل', str(ids['n2']) in left)
check('عمره ١٧٩ يوم: فضل', str(ids['n4']) in left)
check('مقروء ٩١ يوم: مش موجود', str(ids['n1']) not in left)
check('أقدم من ١٨٠ يوم: مش موجود', str(ids['n3']) not in left)

print('\n٩) حدود تنظيف الجلسات (يوم سماح)')
lg = rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'})
t2 = lg.get('token', '')
check('دخول تاني نجح', bool(t2), str(lg)[:200])
cur.execute("update bd_sessions set expires_at = now() - interval '25 hours' where token=public.bd_token_hash(%s)", (dtok,))
check('جلسة قديمة اتظبطت', cur.rowcount == 1)
cur.execute("update bd_sessions set expires_at = now() - interval '23 hours' where token=public.bd_token_hash(%s)", (t2,))
check('جلسة جديدة اتظبطت', cur.rowcount == 1)
cur.execute("select public.bd_sessions_cleanup()")
sc = cur.fetchone()[0]
check('جلسة منتهية من ٢٥ ساعة: اتمسحت', (sc or {}).get('removed') == 1, str(sc))
cur.execute("select count(*) from bd_sessions where token=public.bd_token_hash(%s)", (t2,))
check('جلسة منتهية من ٢٣ ساعة: فضلت (يوم سماح)', cur.fetchone()[0] == 1)

print('\n١٠) حدود تنظيف عدّادات الحماية (يوم بعد انتهاء النافذة)')
cur.execute("""insert into bd_throttle(bucket, hits, reset_at) values ('test229:old', 3, now() - interval '25 hours')""")
cur.execute("""insert into bd_throttle(bucket, hits, reset_at) values ('test229:fresh', 3, now() - interval '23 hours')""")
cur.execute("select public.bd_throttle_cleanup()")
tc = cur.fetchone()[0]
check('عدّاد منتهي من ٢٥ ساعة: اتمسح', (tc or {}).get('removed') == 1, str(tc))
cur.execute("select count(*) from bd_throttle where bucket='test229:fresh'")
check('عدّاد منتهي من ٢٣ ساعة: فضل', cur.fetchone()[0] == 1)

print('\n١١) سجل آخر تشغيل بيظهر في إحصائيات الأدمن')
cur.execute("select value from bd_config where key='job:pledges_scrub:done'")
js = cur.fetchone()
check('سجل مسح الأرقام موجود', bool(js), str(js))
if js:
    try:
        jd = json.loads(js[0])
        check('السجل فيه وقت ونتيجة', 'at' in jd and 'result' in jd, str(jd)[:200])
    except Exception as e:
        check('السجل JSON صالح', False, str(e))

print('\n١٢) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))
cur.execute("update bd_config set value=%s where key='admin_code_hash'", (HASH0,))
cur.execute("select value from bd_config where key='admin_code_hash'")
check('هاش كود الأدمن اترجع زي ما كان', cur.fetchone()[0] == HASH0)

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

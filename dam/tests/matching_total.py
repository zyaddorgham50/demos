"""رقم «طلب تقدر تساعد فيه» في الرئيسية لازم يكون الرقم الحقيقي (جولة ٢٤٠).

العيب اللي التست بيحميه: bd_matching_requests بترجّع ٦٠ طلب كحد أقصى، والتطبيق كان
بيعرض عدد الصفوف. متبرع عنده ٦٢+ طلب متوافق كان بيشوف رقم أقل من الحقيقة.
التست بيزرع طلبات فوق الحد وبيتأكد إن total هو العدد الصح، وإن الطلبات اللي مش
متوافقة أو من مستشفى غير موثّقة مش محسوبة.

التشغيل: python3 tests/matching_total.py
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

HP, HP2, DP = '01000098901', '01000098903', '01000098902'
ALL = (HP, HP2, DP)
N = 65          # عدد الطلبات المتوافقة اللي بنزرعها (أكبر من حد الـ60)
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
    cur.execute("""delete from bd_notifications where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone = any(%s)));
                   delete from bd_requests where hospital_id in (select id from bd_users where phone = any(%s));
                   delete from bd_sessions where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_hospitals where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_donors where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_users where phone = any(%s);
                   delete from bd_throttle;""", (list(ALL),) * 7)


cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
BASE = cur.fetchone()

print('\n١) تجهيز: مستشفيين + متبرع O+')
h1 = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى أ ٢٤٠',
                                  'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                  'p_address': 'شارع', 'p_contact': HP, 'p_license': 'L240A'})
h2 = rpc('bd_register_hospital', {'p_phone': HP2, 'p_password': 'Dam12345', 'p_org': 'مستشفى ب ٢٤٠',
                                  'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                  'p_address': 'شارع', 'p_contact': HP2, 'p_license': 'L240B'})
check('المستشفيين اتسجلوا', bool(h1.get('token')) and bool(h2.get('token')))
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id in (select id from bd_users where phone in (%s,%s))", (HP, HP2))
cur.execute("select id from bd_users where phone=%s", (HP,))
hu1 = cur.fetchone()[0]
cur.execute("select id from bd_users where phone=%s", (HP2,))
hu2 = cur.fetchone()[0]

d = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع ٢٤٠',
                              'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                              'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
dtok = d.get('token', '')
check('المتبرع اتسجل', bool(dtok), str(d)[:150])

print('\n٢) زرع %d طلب متوافق + طلبات مش متوافقة + طلب من مستشفى مش موثّقة' % N)
cur.execute("""insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name,
                      governorate, area, address, contact_phone, note, urgency, status)
               select %s, 'O+', 2, 'مريض', 'مستشفى أ ٢٤٠', 'أسيوط', 'الوليدية', 'شارع', %s, '', 'normal', 'open'
                 from generate_series(1, %s)""", (hu1, HP, N))
cur.execute("""insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name,
                      governorate, area, address, contact_phone, note, urgency, status)
               values (%s, 'A-', 2, 'مريض', 'مستشفى أ ٢٤٠', 'أسيوط', 'الوليدية', 'شارع', %s, '', 'normal', 'open')""", (hu1, HP))
cur.execute("""insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name,
                      governorate, area, address, contact_phone, note, urgency, status)
               values (%s, 'O+', 2, 'مريض', 'مستشفى ب ٢٤٠', 'أسيوط', 'الوليدية', 'شارع', %s, '', 'normal', 'open')""", (hu2, HP2))
cur.execute("update bd_hospitals set verified=false where user_id=%s", (hu2,))   # طلب مستشفى مش موثّقة
check('الطلبات اتزرعت', True)

print('\n٣) النداء بيرجّع العدد الحقيقي والقايمة محدودة')
m = rpc('bd_matching_requests', {'p_token': dtok})
reqs = (m or {}).get('requests') or []
check('النداء نجح', m.get('ok') is True, str(m)[:150])
check('القايمة محدودة بـ٦٠ زي الأول', len(reqs) == 60, str(len(reqs)))
check('total = %d (العدد الحقيقي مش ٦٠)' % N, m.get('total') == N, str(m.get('total')))
check('total أكبر من عدد الصفوف الراجعة', (m.get('total') or 0) > len(reqs), str((m.get('total'), len(reqs))))

print('\n٤) الطلبات اللي مش متوافقة أو مش موثّقة مش محسوبة')
cur.execute("select count(*) from bd_requests where status='open'")
allopen = cur.fetchone()[0]
check('في القاعدة %d طلب مفتوح، والمحسوب %d' % (allopen, N), allopen == N + 2, str(allopen))
check('طلب A- (مش متوافق مع O+) مش محسوب', m.get('total') == N, str(m.get('total')))

print('\n٥) طلب مغلق مش محسوب')
cur.execute("select id from bd_requests where hospital_id=%s and status='open' and blood_type='O+' limit 1", (hu1,))
one = cur.fetchone()[0]
cur.execute("update bd_requests set status='closed', closed_at=now() where id=%s", (one,))
check('طلب O+ واحد اتقفل', cur.rowcount == 1)
m2 = rpc('bd_matching_requests', {'p_token': dtok})
check('بعد إغلاق طلب: total نقص واحد', m2.get('total') == N - 1, str(m2.get('total')))

print('\n٦) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

"""صفحة الطلب بنداء واحد: «هل أنا سجلت؟» من السيرفر (جولة ٢٣٦).

قبل كده الصفحة كانت بتعمل نداءين: الطلب + كل استعدادات المتبرع (حتى ١٠٠ صف ببيانات
الطلب كاملة) عشان تعرف حاجة واحدة. التست بيتأكد إن bd_public_request بقى بيقول
«mine» صح لكل حالة، وإن الرد مفيهوش أي بيانات عن المتبرع نفسه.

التشغيل: python3 tests/request_page_one_call.py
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

HP = '01000099101'
D1, D2 = '01000099102', '01000099103'
ALL = (HP, D1, D2)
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
            raw = r.read().decode()
            return json.loads(raw), len(raw.encode())
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode()), 0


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

print('\n١) تجهيز')
h, _ = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ٢٣٦',
                                    'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                    'p_address': 'شارع', 'p_contact': HP, 'p_license': 'LIC-236'})
htok = h.get('token', '')
check('المستشفى اتسجلت', bool(htok), str(h)[:120])
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
r, _ = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O+', 'p_units': 2, 'p_patient': '', 'p_hospital_name': '',
                                 'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع', 'p_contact': HP,
                                 'p_note': '', 'p_urgency': 'normal'})
rid = (r.get('request') or {}).get('id', '')
check('الطلب اتنشر', bool(rid), str(r)[:120])
d1, _ = rpc('bd_register_donor', {'p_phone': D1, 'p_password': 'Dam12345', 'p_name': 'متبرع أ',
                                  'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                                  'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
d2, _ = rpc('bd_register_donor', {'p_phone': D2, 'p_password': 'Dam12345', 'p_name': 'متبرع ب',
                                  'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                                  'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
t1, t2 = d1.get('token', ''), d2.get('token', '')
check('الاتنين اتسجلوا', bool(t1) and bool(t2))

print('\n٢) قبل أي استعداد: الكل mine = false')
pub, _ = rpc('bd_public_request', {'p_id': rid})
check('الزائر (من غير توكن) mine = false', pub.get('mine') is False, str(pub)[:120])
pub, _ = rpc('bd_public_request', {'p_id': rid, 'p_token': t1})
check('المتبرع اللي لسه ما سجلش mine = false', pub.get('mine') is False, str(pub)[:120])

print('\n٣) بعد ما المتبرع الأول سجل استعداد')
p, _ = rpc('bd_pledge', {'p_token': t1, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': 'بعد العصر'})
check('الاستعداد اتسجل', p.get('ok') is True, str(p)[:120])
pub, size = rpc('bd_public_request', {'p_id': rid, 'p_token': t1})
check('صاحبه mine = true', pub.get('mine') is True, str(pub)[:120])
pub2, _ = rpc('bd_public_request', {'p_id': rid, 'p_token': t2})
check('متبرع تاني mine = false', pub2.get('mine') is False, str(pub2)[:120])
pub3, _ = rpc('bd_public_request', {'p_id': rid})
check('الزائر لسه false', pub3.get('mine') is False)
bad_tok, _ = rpc('bd_public_request', {'p_id': rid, 'p_token': 'not-a-real-token'})
check('توكن غلط: مفيش خطأ، mine = false', bad_tok.get('ok') is True and bad_tok.get('mine') is False, str(bad_tok)[:120])

print('\n٤) الرد مفيهوش بيانات عن المتبرع (خصوصية)')
raw = json.dumps(pub, ensure_ascii=False)
check('مفيش رقم المتبرع', D1 not in raw)
check('مفيش اسمه في الرد', 'متبرع أ' not in raw)
check('مفيش ملاحظته', 'بعد العصر' not in raw)
check('الرد خفيف (أقل من ٢ كيلوبايت)', size < 2048, str(size) + ' بايت')

print('\n٥) الطلب اتقفل: mine لسه صح')
rpc('bd_set_request_status', {'p_token': htok, 'p_id': rid, 'p_status': 'fulfilled'})
pub, _ = rpc('bd_public_request', {'p_id': rid, 'p_token': t1})
check('بعد القفلة mine = true', pub.get('mine') is True, str(pub)[:120])
check('والحالة fulfilled', (pub.get('request') or {}).get('status') == 'fulfilled')

print('\n٦) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

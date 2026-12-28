"""استعداد الزائر بيتربط بحسابه (جولة ٢٣٣).

العيب اللي التست بيحميه: الزائر بيسجل استعداد برقمه (donor_id = null)، وبعدها التطبيق
بيعرض عليه «اعمل حساب متبرع» على طول. قبل الإصلاح الاستعداد كان يفضل من غير صاحب:
ما يظهرش في «استعداداتي»، ولا توصله إشعارات قفل الطلب، والمستشفى تشوفه «مش مسجل»،
وزرار «أنا متبرع» يرجع يظهر في صفحة الطلب وبيرد «انت مسجل خلاص» — طريق مسدود.

التست بيغطي الاتجاهين: استعداد قبل الحساب (بيتبنّى وقت التسجيل)، واستعداد بعد الحساب
من غير دخول (بيتربط وقت الاستعداد نفسه). وفي الآخر بينضّف الداتا ويتأكد إنها رجعت.

التشغيل: python3 tests/guest_pledge_adopt.py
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

HP = '01000099301'
D1, D2 = '01000099302', '01000099303'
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

print('\n١) تجهيز: مستشفى مفعّلة + طلب O+')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ٢٣٣',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع', 'p_contact': HP, 'p_license': 'LIC-233'})
htok = h.get('token', '')
check('المستشفى اتسجلت', bool(htok), str(h)[:150])
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
r1 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O+', 'p_units': 2, 'p_patient': '', 'p_hospital_name': '',
                               'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع', 'p_contact': HP,
                               'p_note': '', 'p_urgency': 'normal'})
rid = (r1.get('request') or {}).get('id', '')
check('الطلب اتنشر', bool(rid), str(r1)[:150])

print('\n٢) زائر بيسجل استعداد، وبعدها بيعمل حساب بنفس الرقم')
g = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'زائر ٢٣٣', 'p_phone': D1, 'p_note': 'بعد العصر'})
check('استعداد الزائر اتسجل', g.get('ok') is True, str(g)[:150])
cur.execute("select donor_id, blood_type from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('قبل الحساب: الاستعداد من غير صاحب', row and row[0] is None, str(row))

reg = rpc('bd_register_donor', {'p_phone': D1, 'p_password': 'Dam12345', 'p_name': 'متبرع ٢٣٣',
                                'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1996,
                                'p_weight': 70, 'p_last_donation': None, 'p_notes': ''})
dtok = reg.get('token', '')
check('التسجيل نجح', bool(dtok), str(reg)[:150])
cur.execute("select donor_id, blood_type from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('بعد التسجيل: الاستعداد بقى على الحساب', row and str(row[0]) == str(reg.get('user', {}).get('id')), str(row))
check('وفصيلته من البروفايل (O-)', row and row[1] == 'O-', str(row))

print('\n٣) اللي المتبرع نفسه بيشوفه')
mp = rpc('bd_my_pledges', {'p_token': dtok})
rows = (mp or {}).get('pledges') or []
check('الاستعداد ظاهر في «استعداداتي»', len(rows) == 1, str(mp)[:200])
check('وعلى الطلب الصح', bool(rows) and (rows[0].get('request') or {}).get('id') == rid, str(rows)[:200])

print('\n٤) اللي المستشفى بتشوفه')
pl = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50, 'p_offset': 0})
prows = (pl or {}).get('pledges') or []
p0 = prows[0] if prows else {}
check('المتبرع معلّم «مسجل»', p0.get('registered') is True, str(p0)[:200])
check('وفصيلته ظاهرة', p0.get('blood_type') == 'O-', str(p0.get('blood_type')))
check('واسمه زي ما كتبه وقت الاستعداد', p0.get('name') == 'زائر ٢٣٣', str(p0.get('name')))
check('والاستعداد محسوب في «جاهز» (متوافق وجاهز)', (pl or {}).get('ready_count') == 1, str(pl.get('ready_count')))

print('\n٥) الاتجاه التاني: حساب موجود، والاستعداد اتعمل من غير دخول')
reg2 = rpc('bd_register_donor', {'p_phone': D2, 'p_password': 'Dam12345', 'p_name': 'متبرع ٢٣٣ ب',
                                 'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1990,
                                 'p_weight': 80, 'p_last_donation': None, 'p_notes': ''})
dtok2 = reg2.get('token', '')
check('الحساب التاني اتسجل', bool(dtok2), str(reg2)[:150])
g2 = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'اسم من الفورم', 'p_phone': D2, 'p_note': ''})
check('استعداد من غير دخول اتسجل', g2.get('ok') is True, str(g2)[:150])
mp2 = rpc('bd_my_pledges', {'p_token': dtok2})
rows2 = (mp2 or {}).get('pledges') or []
check('وظهر في حساب صاحبه على طول', len(rows2) == 1, str(mp2)[:200])

print('\n٦) الحماية من التكرار لسه شغالة')
dup = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'تاني', 'p_phone': D1, 'p_note': ''})
check('نفس الرقم ما يقدرش يسجل مرتين', dup.get('ok') is False, str(dup)[:150])
check('ورسالته مفهومة', 'مسجل' in str(dup.get('error', '')), str(dup.get('error')))

print('\n٧) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

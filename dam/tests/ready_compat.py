"""«جاهز» في لوحة المستشفى = متوافق وجاهز (جولة ٢٣١).

العيب اللي التست بيحميه: عدّاد «جاهز» في كارت الطلب وفي هيدر شيت المتبرعين كان
بيعد أي متبرع مسجل بياناته تسمح بالتبرع دلوقتي، حتى لو فصيلته مش متوافقة مع الطلب.
مستشفى محتاجة O+ كانت تشوف «١ متوافق · ٢ جاهز» وتدوس على واحد A+ وتتوه في مشوار
على الفاضي. بعد الإصلاح «جاهز» = متوافق + جاهز.

التست بيزرع ٤ استعدادات على طلب O+ (متوافق جاهز، متوافق لسه ٩٠ يوم، مختلف جاهز،
زائر) وبيقيس العدّادين، وبعدين طلب A+ عشان يتأكد إن الرقم بيتبع فصيلة الطلب.
وفي الآخر بينضّف كل حاجة وبيتأكد إن الداتابيز رجعت زي ما كانت.

التشغيل: python3 tests/ready_compat.py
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

HP = '01000099701'
D_READY, D_WAIT, D_MISMATCH, D_VISITOR = '01000099702', '01000099703', '01000099704', '01000099705'
ALL = (HP, D_READY, D_WAIT, D_MISMATCH, D_VISITOR)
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

print('\n١) تجهيز: مستشفى + طلب O+ + ٤ استعدادات')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ٢٣١',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع', 'p_contact': HP, 'p_license': 'LIC-231'})
htok = h.get('token', '')
check('المستشفى اتسجلت', bool(htok), str(h)[:150])
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
r1 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O+', 'p_units': 3, 'p_patient': '', 'p_hospital_name': '',
                               'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع', 'p_contact': HP,
                               'p_note': '', 'p_urgency': 'normal'})
rid = (r1.get('request') or {}).get('id', '')
check('طلب O+ اتنشر', bool(rid), str(r1)[:150])


def donor(phone, name, blood, last):
    d = rpc('bd_register_donor', {'p_phone': phone, 'p_password': 'Dam12345', 'p_name': name, 'p_blood': blood,
                                  'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995, 'p_weight': 75,
                                  'p_last_donation': last, 'p_notes': ''})
    return d.get('token', '')


t_ready = donor(D_READY, 'متوافق جاهز', 'O+', None)
t_wait = donor(D_WAIT, 'متوافق مستني', 'O+', None)              # بيسجل استعداد وهو جاهز، وبعدها بنسجل تبرع
t_mis = donor(D_MISMATCH, 'مختلف جاهز', 'A+', None)             # جاهز بس مش متوافق مع O+
check('التلات متبرعين اتسجلوا', all([t_ready, t_wait, t_mis]), str([bool(t_ready), bool(t_wait), bool(t_mis)]))
for t in (t_ready, t_wait, t_mis):
    p = rpc('bd_pledge', {'p_token': t, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
    check('استعداد اتسجل', p.get('ok') is True, str(p)[:150])
v = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'زائر', 'p_phone': D_VISITOR, 'p_note': ''})
check('استعداد زائر اتسجل', v.get('ok') is True, str(v)[:150])
# متبرع سجل استعداد وهو جاهز، وبعدها تبرع فعلًا: بقى «مش جاهز» (٩٠ يوم) لكن استعداده لسه مسجل
cur.execute("update bd_donors set last_donation = now() - interval '18 days' where user_id=(select id from bd_users where phone=%s)", (D_WAIT,))
check('تبرع المتبرع التاني اتسجل بعد استعداده', cur.rowcount == 1)

print('\n٢) العدّادين على كارت الطلب')
mine = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0})
row = [x for x in (mine.get('requests') or []) if x.get('id') == rid]
check('الطلب رجع في لوحة المستشفى', len(row) == 1, str(mine)[:200])
row = row[0] if row else {}
check('عدد الاستعدادات ٤', row.get('pledges') == 4, str(row.get('pledges')))
check('«متوافق» = ٢ (الاتنين O+ بس)', row.get('pledges_ok') == 2, str(row.get('pledges_ok')))
check('«جاهز» = ١ (متوافق وجاهز، مش ٢)', row.get('pledges_ready') == 1, str(row.get('pledges_ready')))

print('\n٣) هيدر شيت المتبرعين')
pl = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50, 'p_offset': 0})
check('الشيت رجع', pl.get('ok') is True, str(pl)[:150])
check('عدد الاستعدادات ٤', pl.get('total') == 4, str(pl.get('total')))
check('«جاهز دلوقتي» = ١', pl.get('ready_count') == 1, str(pl.get('ready_count')))
rows = pl.get('pledges') or []
by_name = {p.get('name'): p for p in rows}
mis = by_name.get('مختلف جاهز') or {}
check('المتبرع المختلف لسه ظاهر في الشيت', bool(mis), str(list(by_name.keys())))
check('وحالته الشخصية «جاهز» زي ما هي (الشارة بتوضح فصيلته)', mis.get('ready') is True, str(mis)[:200])
check('وفصيلته A+ ظاهرة', mis.get('blood_type') == 'A+', str(mis.get('blood_type')))
wait = by_name.get('متوافق مستني') or {}
check('المتوافق المستني مش جاهز', wait.get('ready') is False, str(wait.get('ready_reason')))
check('وسببه انتظار', wait.get('ready_reason') == 'wait', str(wait.get('ready_reason')))
vis = by_name.get('زائر') or {}
check('الزائر من غير حكم جاهز/مش جاهز', vis.get('ready') is None, str(vis.get('ready')))

print('\n٤) الرقم بيتبع فصيلة الطلب: طلب A+')
r2 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'A+', 'p_units': 1, 'p_patient': '', 'p_hospital_name': '',
                               'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع', 'p_contact': HP,
                               'p_note': '', 'p_urgency': 'normal'})
rid2 = (r2.get('request') or {}).get('id', '')
check('طلب A+ اتنشر', bool(rid2), str(r2)[:150])
for t in (t_ready, t_mis):
    rpc('bd_pledge', {'p_token': t, 'p_request_id': rid2, 'p_name': '', 'p_phone': '', 'p_note': ''})
mine2 = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0})
row2 = [x for x in (mine2.get('requests') or []) if x.get('id') == rid2]
row2 = row2[0] if row2 else {}
check('طلب A+: متوافق = ٢ (A+ و O+ ينفعوا لـA+)', row2.get('pledges_ok') == 2, str(row2.get('pledges_ok')))
check('طلب A+: جاهز = ٢ (الاتنين متوافقين وجاهزين)', row2.get('pledges_ready') == 2, str(row2.get('pledges_ready')))

print('\n٥) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

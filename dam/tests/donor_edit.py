"""تعديل بيانات المتبرع (bd_update_donor) — جولة ٢٤٢.

بيغطي: التحقق من الاسم/الفصيلة/المحافظة/السن/الوزن/تاريخ آخر تبرع، إن التعديل بيوصل
للسيرفر فعلًا، وإن تغيير الفصيلة بيتزامن مع الاستعدادات المسجلة (المستشفى لازم تشوف
الفصيلة الصح)، وإن الأهلية بتتغير مع تاريخ آخر تبرع.

التشغيل: python3 tests/donor_edit.py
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

HP, DP = '01000098701', '01000098702'
ALL = (HP, DP)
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

print('\n١) تجهيز: مستشفى + طلب + متبرع مسجل عليه استعداد')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى ٢٤٢',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'ش',
                                 'p_contact': HP, 'p_license': 'L242'})
htok = h.get('token', '')
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP,))
r = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'A+', 'p_units': 2, 'p_patient': '', 'p_hospital_name': '',
                              'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'ش', 'p_contact': HP,
                              'p_note': '', 'p_urgency': 'normal'})
rid = (r.get('request') or {}).get('id', '')
d = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'اسم قديم',
                              'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                              'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
dtok = d.get('token', '')
check('التجهيز تم', bool(htok) and bool(rid) and bool(dtok))
p = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد اتسجل', p.get('ok') is True, str(p)[:120])

print('\n٢) التحقق من المدخلات (كلها بترجع رسالة عربية مفهومة)')
cases = [
    ('فصيلة غلط', {'p_blood': 'X+'}, 'الفصيلة'),
    ('محافظة غلط', {'p_gov': 'أتلانتا'}, 'محافظة'),
    ('سن أقل من ١٨', {'p_birth_year': 2015}, '١٨'),
    ('سن أكبر من ٦٥', {'p_birth_year': 1950}, '٦٥'),
    ('وزن أقل من ٥٠', {'p_weight': 40}, '٥٠'),
    ('اسم أطول من ٦٠ حرف', {'p_name': 'ا' * 61}, '60'),
    ('ملاحظات أطول من ٥٠٠ حرف', {'p_notes': 'ن' * 501}, '٥٠٠'),
]
for label, over, word in cases:
    body = {'p_token': dtok, 'p_name': 'اسم قديم', 'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '',
            'p_birth_year': 1995, 'p_weight': 75, 'p_last_donation': None, 'p_notes': ''}
    body.update(over)
    res = rpc('bd_update_donor', body)
    check('مرفوض: ' + label, res.get('ok') is False, str(res)[:120])
    check('ورسالته فيها «' + word + '»', word in str(res.get('error', '')), str(res.get('error'))[:120])

future = rpc('bd_update_donor', {'p_token': dtok, 'p_name': 'اسم قديم', 'p_blood': 'O+', 'p_gov': 'أسيوط',
                                 'p_area': '', 'p_birth_year': 1995, 'p_weight': 75,
                                 'p_last_donation': '2030-01-01', 'p_notes': ''})
check('مرفوض: آخر تبرع في المستقبل', future.get('ok') is False, str(future)[:120])

print('\n٣) تعديل صح بيوصل للسيرفر')
up = rpc('bd_update_donor', {'p_token': dtok, 'p_name': 'اسم جديد', 'p_blood': 'A+', 'p_gov': 'القاهرة',
                             'p_area': 'مدينة نصر', 'p_birth_year': 1995, 'p_weight': 80,
                             'p_last_donation': None, 'p_notes': 'ملاحظة'})
check('التعديل نجح', up.get('ok') is True, str(up)[:150])
me = rpc('bd_me_json', {'p_token': dtok})
u = me.get('user') or {}
check('الاسم اتغير', u.get('name') == 'اسم جديد', str(u.get('name')))
check('الفصيلة اتغيرت', u.get('blood_type') == 'A+', str(u.get('blood_type')))
check('المحافظة والمنطقة اتغيروا', u.get('governorate') == 'القاهرة' and u.get('area') == 'مدينة نصر',
      str((u.get('governorate'), u.get('area'))))
check('الوزن اتسجل', u.get('weight') == 80, str(u.get('weight')))

print('\n٤) تغيير الفصيلة بيتزامن مع الاستعداد المسجل')
cur.execute("select blood_type from bd_pledges where request_id=%s", (rid,))
check('فصيلة الاستعداد بقت A+', cur.fetchone()[0] == 'A+')
pl = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50})
p0 = ((pl or {}).get('pledges') or [{}])[0]
check('والمستشفى بتشوف الفصيلة الجديدة', p0.get('blood_type') == 'A+', str(p0)[:160])
check('الاستعداد لسه واحد مش اتكرر', (pl or {}).get('total') == 1, str(pl.get('total')))

print('\n٥) تسجيل تبرع بيغيّر الأهلية')
rpc('bd_update_donor', {'p_token': dtok, 'p_name': 'اسم جديد', 'p_blood': 'A+', 'p_gov': 'القاهرة',
                        'p_area': '', 'p_birth_year': 1995, 'p_weight': 80,
                        'p_last_donation': '2026-12-01', 'p_notes': ''})
me2 = rpc('bd_me_json', {'p_token': dtok})
u2 = me2.get('user') or {}
check('بعد تبرع من ٢٧ يوم: مش جاهز', u2.get('can_donate') is False, str(u2.get('can_donate')))
# التاريخ مثبت في التست، فالعدد المتوقع بيتحسب من تاريخ النهارده (كان ٦٣ ثابت فبقى غلط بعد يومين)
import datetime as _dt
_exp = 90 - (_dt.date.today() - _dt.date(2026, 12, 1)).days
check('وفاضل %d يوم' % _exp, u2.get('days_left') == _exp, str(u2.get('days_left')))
cur.execute("select last_donation from bd_donors where user_id=(select id from bd_users where phone=%s)", (DP,))
check('تاريخ آخر تبرع اتخزن', str(cur.fetchone()[0]) == '2026-12-01')

print('\n٦) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

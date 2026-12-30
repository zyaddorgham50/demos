"""حدود المحاولات في الزحمة — جولة ٢٥٤.

بيتأكد إن الحد بيتعدّ ويقارن في خطوة واحدة: ٣٠ محاولة دخول غلط في نفس اللحظة
على رقم واحد لازم مايفوتوش ٨، و٣٠ تسجيل متزامن من نفس الشبكة مايفوتوش ٢٠.

التشغيل: python3 tests/throttle_race.py
"""
import json
import os
import re
import threading
import urllib.error
import urllib.request

import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

PHONE = '01000098601'
# جولة ٣٠٠: حد التسجيل لكل IP بقى ٦٠ في الساعة (كان ٢٠) — التست بيبعت ٧٠
REG_PHONES = ['01000086%03d' % i for i in range(1, 71)]
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:300] if detail else ''))


def rpc(name, body, timeout=30):
    req = urllib.request.Request(URL + '/rest/v1/rpc/' + name, method='POST',
                                 data=json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return {'http_error': e.read().decode()[:200]}
    except Exception as e:
        return {'exc': str(e)[:150]}


C = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
C.autocommit = True
cur = C.cursor()


def clean():
    cur.execute("""delete from bd_notifications where user_id in (select id from bd_users where phone = %s or phone like '01000086%%');
                   delete from bd_pledges where donor_phone like '01000086%%';
                   delete from bd_sessions where user_id in (select id from bd_users where phone = %s or phone like '01000086%%');
                   delete from bd_donors where user_id in (select id from bd_users where phone = %s or phone like '01000086%%');
                   delete from bd_users where phone = %s or phone like '01000086%%';
                   delete from bd_throttle;""", (PHONE,) * 4)


clean()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
BASE = cur.fetchone()

rpc('bd_register_donor', {'p_phone': PHONE, 'p_password': 'Dam12345', 'p_name': 'حساب الحد',
                          'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                          'p_weight': 70, 'p_last_donation': None, 'p_notes': ''})
cur.execute("delete from bd_throttle")   # نبدأ بعدّاد نضيف بعد التسجيل

print('\n١) ٣٠ محاولة دخول غلط في نفس اللحظة على رقم واحد')
res = []
lock = threading.Lock()


def wrong_login():
    r = rpc('bd_login', {'p_phone': PHONE, 'p_password': 'غلط123'})
    with lock:
        res.append(r)


ts = [threading.Thread(target=wrong_login) for _ in range(30)]
[t.start() for t in ts]
[t.join() for t in ts]
plain_wrong = sum(1 for r in res if r.get('ok') is False and 'غ' in str(r.get('error', '')) and not r.get('throttled'))
throttled = sum(1 for r in res if r.get('throttled'))
check('عدد المحاولات المسموحة = ٨ بالظبط', plain_wrong == 8, (plain_wrong, throttled))
check('والباقي اتقفل', throttled >= 22, (plain_wrong, throttled))
cur.execute("select hits from bd_throttle where bucket like 'login:phone:%'")
row = cur.fetchone()
check('العدّاد اتزوّد فعلًا (مش صفر)', row is not None and row[0] >= 8, row)
cur.execute("delete from bd_throttle")

print('\n٢) ٧٠ تسجيل متزامن من نفس الشبكة (الحد ٦٠ في الساعة)')
regs = []


def reg(phone):
    r = rpc('bd_register_donor', {'p_phone': phone, 'p_password': 'Dam12345', 'p_name': 'سباق',
                                  'p_blood': 'O+', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                                  'p_weight': 70, 'p_last_donation': None, 'p_notes': ''})
    with lock:
        regs.append(r)


ts = [threading.Thread(target=reg, args=(p,)) for p in REG_PHONES]
[t.start() for t in ts]
[t.join() for t in ts]
created = sum(1 for r in regs if r.get('ok'))
blocked = sum(1 for r in regs if r.get('throttled'))
check('الحسابات اللي اتcreate ما فاتتش ٦٠', created <= 60, (created, blocked))
check('والباقي اتقفل برسالة الشبكة', blocked >= 9, (created, blocked))
cur.execute("select count(*) from bd_users where phone like '01000086%'")
check('الداتابيز فيها نفس عدد اللي عدّى', cur.fetchone()[0] == created, created)

print('\n٣) الدخول الصح لسه شغال بعد الحد')
cur.execute("delete from bd_throttle")
good = rpc('bd_login', {'p_phone': PHONE, 'p_password': 'Dam12345'})
check('الدخول بكلمة السر الصح بينجح', good.get('ok') is True, str(good)[:120])
cur.execute("select count(*) from bd_throttle where bucket like 'login:phone:%'")
check('والعدّاد اتمسح بعد الدخول الناجح', cur.fetchone()[0] == 0)

print('\n٤) تنضيف والتحقق')
clean()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

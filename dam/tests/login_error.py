"""تست توحيد رسالة فشل الدخول (جولة ٢٢٣ — قرار زياد عبر main).

الرسالة لازم تكون واحدة «الرقم أو كلمة السر غلط» في الحالتين:
- رقم مش مسجل خالص.
- رقم مسجل وكلمة السر غلط.
عشان محدش يعرف إذا كان رقم موبايل مسجل على المنصة ولا لأ.
وفي نفس الوقت:
- صاحب الحساب الموقوف (بكلمة سر صح) لسه بيشوف «الحساب موقوف».
- الدخول الصح شغال عادي.
- الحماية من المحاولات المتكررة لسه شغالة.
"""
import json
import re
import sys
import urllib.error
import urllib.request
import pathlib

import psycopg2

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = (ROOT / 'app.js').read_text(encoding='utf-8')
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = pathlib.Path('/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password').read_text().strip()

PHONE = '01000099801'
CODE = 'test223code'
MSG = 'الرقم أو كلمة السر غلط'

ok = 0
bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail) if detail else ''))


def rpc(name, body):
    req = urllib.request.Request(
        URL + '/rest/v1/rpc/' + name, method='POST', data=json.dumps(body).encode(),
        headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY, 'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=40) as r:
            return r.status, json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:250]


def main():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    cur = c.cursor()
    cur.execute("select value from bd_config where key='admin_code_hash'")
    original = cur.fetchone()[0]
    uid = None
    try:
        cur.execute("delete from bd_throttle")
        st, r1 = rpc('bd_login', {"p_phone": '01000099999', "p_password": 'AnyPass123!'})
        check('رقم مش مسجل: رسالة موحّدة', st == 200 and r1.get('error') == MSG, str(r1)[:120])

        st, d = rpc('bd_register_donor', {
            "p_phone": PHONE, "p_password": "Test12345!", "p_name": "متبرع الرسالة", "p_blood": "O+",
            "p_gov": "أسيوط", "p_area": "الوليدية", "p_birth_year": 1996, "p_weight": 75, "p_last_donation": None})
        check('تسجيل حساب للتست', st == 200 and d.get('ok'), str(d)[:120])
        if not (st == 200 and d.get('ok')):
            return
        uid = d['user']['id']

        cur.execute("delete from bd_throttle")
        st, r2 = rpc('bd_login', {"p_phone": PHONE, "p_password": 'WrongPass!'})
        check('رقم مسجل وكلمة سر غلط: نفس الرسالة', st == 200 and r2.get('error') == MSG, str(r2)[:120])
        check('الرسالتين متطابقتين حرفيًا', r1.get('error') == r2.get('error'),
              str(r1.get('error')) + ' / ' + str(r2.get('error')))
        check('مفيش أي تفريق بين رقم مسجل وغير مسجل', MSG in str(r1.get('error')) and MSG in str(r2.get('error')))

        cur.execute("delete from bd_throttle")
        st, r3 = rpc('bd_login', {"p_phone": PHONE, "p_password": 'Test12345!'})
        check('الدخول بكلمة السر الصح شغال', st == 200 and r3.get('ok') and bool(r3.get('token')), str(r3)[:100])

        cur.execute("update bd_config set value = crypt(%s, gen_salt('bf', 6)) where key='admin_code_hash'", (CODE,))
        st, a = rpc('bd_admin_set_user_active', {"p_code": CODE, "p_id": uid, "p_active": False})
        check('إيقاف الحساب', st == 200 and a.get('ok'), str(a)[:120])
        cur.execute("delete from bd_throttle")
        st, r4 = rpc('bd_login', {"p_phone": PHONE, "p_password": 'Test12345!'})
        check('الحساب الموقوف بكلمة سر صح: رسالة واضحة', 'موقوف' in str(r4.get('error')), str(r4)[:120])
        cur.execute("delete from bd_throttle")
        st, r5 = rpc('bd_login', {"p_phone": PHONE, "p_password": 'WrongPass!'})
        check('الحساب الموقوف بكلمة سر غلط: الرسالة الموحّدة', r5.get('error') == MSG, str(r5)[:120])

        cur.execute("delete from bd_throttle")
        for i in range(9):
            rpc('bd_login', {"p_phone": '01000099802', "p_password": 'x'})
        st, r6 = rpc('bd_login', {"p_phone": '01000099802', "p_password": 'x'})
        check('الحماية من المحاولات المتكررة شغالة', 'كتير' in str(r6.get('error')), str(r6)[:120])
    finally:
        cur.execute("update bd_config set value=%s where key='admin_code_hash'", (original,))
        if uid:
            for q in ["delete from bd_notifications where user_id=%s",
                      "delete from bd_pledges where donor_id=%s",
                      "delete from bd_requests where hospital_id=%s",
                      "delete from bd_sessions where user_id=%s",
                      "delete from bd_hospitals where user_id=%s",
                      "delete from bd_donors where user_id=%s",
                      "delete from bd_users where id=%s"]:
                cur.execute(q, (uid,))
        cur.execute("delete from bd_throttle")
        cur.execute("select value from bd_config where key='admin_code_hash'")
        check('هاش كود الأدمن اترجع زي ما كان', cur.fetchone()[0] == original)
        c.close()


main()
print('\n' + ('فيه %d فشل' % bad if bad else 'كله نجح') + ' — نجح %d / %d' % (ok, ok + bad))
sys.exit(1 if bad else 0)

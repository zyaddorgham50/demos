"""تست الرسالة المحايدة في التسجيل (جولة ٢٢٤ — قرار زياد عبر main).

التسجيل برقم مسجل (متبرع أو مستشفى) لازم يرد برسالة محايدة، من غير ما يأكد
ولا ينفي إن الرقم مسجل — عشان محدش يعرف مين مسجل على المنصة من باب التسجيل.
وفي نفس الوقت التسجيل برقم جديد لازم يفضل شغال.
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

EXISTING = '01031733142'          # حساب زياد (موجود دايمًا)
NEW_DONOR = '01000099661'
NEW_HOSP = '01000099662'
NEUTRAL = 'مش قادرين نكمل التسجيل بالرقم ده'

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
    ids = []
    try:
        cur.execute("delete from bd_throttle")
        st, r1 = rpc('bd_register_donor', {
            "p_phone": EXISTING, "p_password": "Test12345!", "p_name": "تجربة", "p_blood": "O+",
            "p_gov": "أسيوط", "p_area": "", "p_birth_year": 1996, "p_weight": 75, "p_last_donation": None})
        check('تسجيل متبرع برقم مسجل: رسالة محايدة', st == 200 and NEUTRAL in str(r1.get('error')), str(r1)[:140])
        check('الرسالة مبتقولش «متسجل قبل كده»', 'متسجل قبل كده' not in str(r1.get('error')), str(r1)[:140])

        cur.execute("delete from bd_throttle")
        st, r2 = rpc('bd_register_hospital', {
            "p_phone": EXISTING, "p_password": "Test12345!", "p_org": "تجربة", "p_kind": "hospital",
            "p_gov": "أسيوط", "p_area": "", "p_address": "ش", "p_contact": "01000000003", "p_license": None})
        check('تسجيل مستشفى برقم مسجل: نفس الرسالة', st == 200 and NEUTRAL in str(r2.get('error')), str(r2)[:140])
        check('الرسالتين متطابقتين', r1.get('error') == r2.get('error'), str(r1.get('error')) + ' / ' + str(r2.get('error')))

        cur.execute("delete from bd_throttle")
        st, d = rpc('bd_register_donor', {
            "p_phone": NEW_DONOR, "p_password": "Test12345!", "p_name": "متبرع جديد", "p_blood": "O+",
            "p_gov": "أسيوط", "p_area": "", "p_birth_year": 1996, "p_weight": 75, "p_last_donation": None})
        check('تسجيل متبرع برقم جديد شغال', st == 200 and d.get('ok'), str(d)[:140])
        if d.get('ok'):
            ids.append(d['user']['id'])

        cur.execute("delete from bd_throttle")
        st, h = rpc('bd_register_hospital', {
            "p_phone": NEW_HOSP, "p_password": "Test12345!", "p_org": "مستشفى جديدة", "p_kind": "hospital",
            "p_gov": "أسيوط", "p_area": "", "p_address": "ش", "p_contact": "01000000004", "p_license": None})
        check('تسجيل مستشفى برقم جديد شغال', st == 200 and h.get('ok'), str(h)[:140])
        if h.get('ok'):
            ids.append(h['user']['id'])

        cur.execute("delete from bd_throttle")
        st, l = rpc('bd_login', {"p_phone": EXISTING, "p_password": "WrongPass!"})
        check('رسالة الدخول لسه موحّدة', l.get('error') == 'الرقم أو كلمة السر غلط', str(l)[:140])
    finally:
        for uid in ids:
            for q in ["delete from bd_notifications where user_id=%s",
                      "delete from bd_pledges where donor_id=%s",
                      "delete from bd_requests where hospital_id=%s",
                      "delete from bd_sessions where user_id=%s",
                      "delete from bd_hospitals where user_id=%s",
                      "delete from bd_donors where user_id=%s",
                      "delete from bd_users where id=%s"]:
                cur.execute(q, (uid,))
        cur.execute("delete from bd_throttle")
        c.close()


main()
print('\n' + ('فيه %d فشل' % bad if bad else 'كله نجح') + ' — نجح %d / %d' % (ok, ok + bad))
sys.exit(1 if bad else 0)

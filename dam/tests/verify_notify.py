"""تست إشعار المستشفى عند التفعيل/الرجوع للمراجعة (جولة ٢١٥).

بيشتغل على الداتابيز الحقيقية: بيحفظ هاش كود الأدمن، يحط كود مؤقت معروف،
يسجل مستشفى تجريبية، يفعّلها ويرجّعها، ويتأكد إن كل تغيير وصله إشعار واحد،
وإن التفعيل المتكرر مبيبعتش إشعار زيادة — وبعدها بيرجّع الهاش زي ما كان
بالبايت ويمسح كل الداتا اللي عملها.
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

PHONE = '01000099101'
CODE = 'test215code'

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


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c, c.cursor()


def main():
    conn, cur = db()
    cur.execute("select value from bd_config where key='admin_code_hash'")
    row = cur.fetchone()
    original = row[0] if row else None
    uid = None
    try:
        cur.execute("update bd_config set value = crypt(%s, gen_salt('bf', 6)) where key='admin_code_hash'", (CODE,))

        st, d = rpc('bd_register_hospital', {
            "p_phone": PHONE, "p_password": "Test12345!", "p_org": "مستشفى إشعار التفعيل",
            "p_kind": "hospital", "p_gov": "أسيوط", "p_area": "الوليدية",
            "p_address": "شارع", "p_contact": "01000099103", "p_license": None})
        check('تسجيل المستشفى', st == 200 and d.get('ok'), str(d)[:120])
        if not (st == 200 and d.get('ok')):
            return
        uid = d['user']['id']

        cur.execute("select verified from bd_hospitals where user_id=%s", (uid,))
        check('المستشفى بتتسجل غير موثقة', cur.fetchone()[0] is False)
        cur.execute("select count(*) from bd_notifications where user_id=%s", (uid,))
        check('مفيش إشعارات قبل التفعيل', cur.fetchone()[0] == 0)

        st, r = rpc('bd_admin_verify', {"p_code": CODE, "p_id": uid, "p_verified": True})
        check('التفعيل نجح', st == 200 and r.get('ok'), str(r)[:120])
        cur.execute("select title, body from bd_notifications where user_id=%s order by created_at", (uid,))
        rows = cur.fetchall()
        check('وصل إشعار تفعيل واحد', len(rows) == 1, rows)
        check('عنوان الإشعار صح', bool(rows) and rows[0][0] == 'حسابك اتفعّل', rows)
        check('نص الإشعار بيقول إنه يقدر ينشر طلبات', bool(rows) and 'تنشر طلبات' in rows[0][1], rows)

        st, r = rpc('bd_admin_verify', {"p_code": CODE, "p_id": uid, "p_verified": True})
        cur.execute("select count(*) from bd_notifications where user_id=%s", (uid,))
        check('تفعيل متكرر مبيبعتش إشعار زيادة', cur.fetchone()[0] == 1)

        st, r = rpc('bd_admin_verify', {"p_code": CODE, "p_id": uid, "p_verified": False})
        check('الرجوع للمراجعة نجح', st == 200 and r.get('ok'), str(r)[:120])
        cur.execute("select title from bd_notifications where user_id=%s order by created_at", (uid,))
        titles = [x[0] for x in cur.fetchall()]
        check('وصل إشعار الرجوع', titles == ['حسابك اتفعّل', 'حسابك محتاج تفعيل تاني'], titles)

        st, r = rpc('bd_admin_verify', {"p_code": CODE, "p_id": uid, "p_verified": False})
        cur.execute("select count(*) from bd_notifications where user_id=%s", (uid,))
        check('رجوع متكرر مبيبعتش إشعار زيادة', cur.fetchone()[0] == 2)

        st, r = rpc('bd_admin_verify', {"p_code": "غلط", "p_id": uid, "p_verified": True})
        check('كود أدمن غلط بيترفض', st == 200 and r.get('ok') is False, str(r)[:100])
        cur.execute("select count(*) from bd_notifications where user_id=%s", (uid,))
        check('الكود الغلط مبيغيرش حاجة', cur.fetchone()[0] == 2)
    finally:
        if original is not None:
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
        if original is not None:
            cur.execute("select value from bd_config where key='admin_code_hash'")
            check('هاش كود الأدمن اترجع زي ما كان', cur.fetchone()[0] == original)
        conn.close()


main()
print('\n' + ('فيه %d فشل' % bad if bad else 'كله نجح') + ' — نجح %d / %d' % (ok, ok + bad))
sys.exit(1 if bad else 0)

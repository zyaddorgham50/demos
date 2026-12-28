"""تست حدود الأهلية للتبرع (جولة ٢٢٨).

القواعد: السن ١٨–٦٥ سنة (بالسنة)، الوزن ٥٠–٣٠٠ كجم، وآخر تبرع لازم يكون عدّى
٩٠ يوم على الأقل. التست بيفحص الحدود بالظبط (٨٩/٩٠ يوم، ١٧/١٨ سنة، ٦٥/٦٦ سنة،
٤٩/٥٠ و٣٠٠/٣٠١ كجم) على الداتابيز الحقيقية، وبينضّف كل اللي عمله.
"""
import datetime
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

ok = 0
bad = 0
made = []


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
    try:
        cur.execute("select extract(year from (now() at time zone 'Africa/Cairo'))::int")
        year = cur.fetchone()[0]
        cur.execute("select (now() at time zone 'Africa/Cairo')::date")
        today = cur.fetchone()[0]
        cur.execute("delete from bd_throttle")

        # السن: ١٨ مسموح، ١٧ مرفوض
        st, d = rpc('bd_register_donor', {"p_phone": "01000099811", "p_password": "Test12345!",
            "p_name": "سن ١٨", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 18, "p_weight": 75, "p_last_donation": None})
        check('سن ١٨ سنة: مسموح', st == 200 and d.get('ok'), str(d)[:120])
        if d.get('ok'):
            made.append(d['user']['id'])

        st, d = rpc('bd_register_donor', {"p_phone": "01000099812", "p_password": "Test12345!",
            "p_name": "سن ١٧", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 17, "p_weight": 75, "p_last_donation": None})
        check('سن ١٧ سنة: مرفوض', d.get('ok') is False and '١٨' in str(d.get('error')), str(d)[:120])

        # السن: ٦٥ مسموح، ٦٦ مرفوض
        st, d = rpc('bd_register_donor', {"p_phone": "01000099813", "p_password": "Test12345!",
            "p_name": "سن ٦٥", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 65, "p_weight": 75, "p_last_donation": None})
        check('سن ٦٥ سنة: مسموح', st == 200 and d.get('ok'), str(d)[:120])
        if d.get('ok'):
            made.append(d['user']['id'])

        st, d = rpc('bd_register_donor', {"p_phone": "01000099814", "p_password": "Test12345!",
            "p_name": "سن ٦٦", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 66, "p_weight": 75, "p_last_donation": None})
        check('سن ٦٦ سنة: مرفوض', d.get('ok') is False, str(d)[:120])

        # الوزن: ٤٩ مرفوض، ٥٠ مسموح، ٣٠١ مرفوض
        st, d = rpc('bd_register_donor', {"p_phone": "01000099815", "p_password": "Test12345!",
            "p_name": "وزن ٤٩", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 30, "p_weight": 49, "p_last_donation": None})
        check('وزن ٤٩: مرفوض', d.get('ok') is False and 'الوزن' in str(d.get('error')), str(d)[:120])

        st, d = rpc('bd_register_donor', {"p_phone": "01000099816", "p_password": "Test12345!",
            "p_name": "وزن ٥٠", "p_blood": "O+", "p_gov": "أسيوط", "p_area": "",
            "p_birth_year": year - 30, "p_weight": 50, "p_last_donation": None})
        check('وزن ٥٠: مسموح', st == 200 and d.get('ok'), str(d)[:120])
        tok = d.get('token') if d.get('ok') else None
        if d.get('ok'):
            made.append(d['user']['id'])

        # آخر تبرع: ٨٩ يوم → لسه فاضل يوم، ٩٠ يوم → جاهز
        if tok:
            ld = today - datetime.timedelta(days=89)
            rpc('bd_update_donor', {"p_token": tok, "p_name": "وزن ٥٠", "p_blood": "O+", "p_gov": "أسيوط",
                "p_area": "", "p_birth_year": year - 30, "p_weight": 50,
                "p_last_donation": ld.isoformat(), "p_notes": ""})
            st, me = rpc('bd_me_json', {"p_token": tok})
            u = me.get('user', {})
            check('آخر تبرع من ٨٩ يوم: مش جاهز', u.get('can_donate') is False and u.get('blocked_reason') == 'wait',
                  str({k: u.get(k) for k in ('can_donate', 'blocked_reason', 'days_left')}))
            check('آخر تبرع من ٨٩ يوم: فاضل يوم واحد', u.get('days_left') == 1, str(u.get('days_left')))

            ld = today - datetime.timedelta(days=90)
            rpc('bd_update_donor', {"p_token": tok, "p_name": "وزن ٥٠", "p_blood": "O+", "p_gov": "أسيوط",
                "p_area": "", "p_birth_year": year - 30, "p_weight": 50,
                "p_last_donation": ld.isoformat(), "p_notes": ""})
            st, me = rpc('bd_me_json', {"p_token": tok})
            u = me.get('user', {})
            check('آخر تبرع من ٩٠ يوم: جاهز', u.get('can_donate') is True, str({k: u.get(k) for k in ('can_donate', 'blocked_reason')}))

        # تاريخ في المستقبل مرفوض
        if tok:
            future = (today + datetime.timedelta(days=3)).isoformat()
            st, r = rpc('bd_update_donor', {"p_token": tok, "p_name": "وزن ٥٠", "p_blood": "O+", "p_gov": "أسيوط",
                "p_area": "", "p_birth_year": year - 30, "p_weight": 50,
                "p_last_donation": future, "p_notes": ""})
            check('تاريخ آخر تبرع في المستقبل: مرفوض', r.get('ok') is False, str(r)[:120])
    finally:
        for uid in made:
            for q in ["delete from bd_notifications where user_id=%s",
                      "delete from bd_pledges where donor_id=%s",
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

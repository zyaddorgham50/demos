"""تست إشعار المستشفى لما الإدارة تغيّر حالة طلبها (جولة ٢١٦).

بيشتغل على الداتابيز الحقيقية بهاش كود أدمن مؤقت (وبيرجّعه بالبايت في الآخر):
- الأدمن يقفل طلب المستشفى → المستشفى يوصلها إشعار، والمتبرع المسجل يوصل إشعاره.
- الأدمن يرجّع الطلب مفتوح → المستشفى يوصلها إشعار رجوع.
- نفس الحالة مرتين → مفيش إشعار زيادة.
- الطلب مش موجود → رسالة عربية مفهومة.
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

H_PHONE = '01000099301'
D_PHONE = '01000099302'
CODE = 'test216code'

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
    hid = did = rid = None
    try:
        cur.execute("update bd_config set value = crypt(%s, gen_salt('bf', 6)) where key='admin_code_hash'", (CODE,))
        st, h = rpc('bd_register_hospital', {
            "p_phone": H_PHONE, "p_password": "Test12345!", "p_org": "مستشفى إشعار الحالة",
            "p_kind": "hospital", "p_gov": "أسيوط", "p_area": "الوليدية",
            "p_address": "شارع", "p_contact": "01000099303", "p_license": None})
        check('تسجيل المستشفى', st == 200 and h.get('ok'), str(h)[:120])
        if not (st == 200 and h.get('ok')):
            return
        hid, htok = h['user']['id'], h['token']
        cur.execute("update bd_hospitals set verified=true where user_id=%s", (hid,))

        st, r = rpc('bd_create_request', {
            "p_token": htok, "p_blood": "O+", "p_units": 2, "p_patient": "", "p_hospital_name": "",
            "p_gov": "أسيوط", "p_area": "الوليدية", "p_address": "شارع", "p_contact": "01000099303",
            "p_note": "", "p_urgency": "normal"})
        check('نشر الطلب', st == 200 and r.get('ok'), str(r)[:120])
        rid = r['request']['id']

        st, d = rpc('bd_register_donor', {
            "p_phone": D_PHONE, "p_password": "Test12345!", "p_name": "متبرع الحالة", "p_blood": "O+",
            "p_gov": "أسيوط", "p_area": "الوليدية", "p_birth_year": 1996, "p_weight": 75, "p_last_donation": None})
        check('تسجيل المتبرع', st == 200 and d.get('ok'), str(d)[:120])
        dtok = d['token']
        did = d['user']['id']
        st, p = rpc('bd_pledge', {"p_token": dtok, "p_request_id": rid, "p_name": "", "p_phone": "", "p_note": ""})
        check('المتبرع سجل استعداد', st == 200 and p.get('ok'), str(p)[:120])

        cur.execute("select count(*) from bd_notifications where user_id=%s", (hid,))
        before = cur.fetchone()[0]
        check('قبل التغيير المستشفى عندها إشعار الاستعداد بس', before == 1, before)

        st, s1 = rpc('bd_admin_set_status', {"p_code": CODE, "p_id": rid, "p_status": "closed"})
        check('الأدمن قفل الطلب', st == 200 and s1.get('ok'), str(s1)[:120])
        cur.execute("select title from bd_notifications where user_id=%s order by created_at", (hid,))
        titles = [x[0] for x in cur.fetchall()]
        check('المستشفى وصلها إشعار التقفيل', titles[-1:] == ['الإدارة قفلت طلبك'] and len(titles) == before + 1, titles)
        cur.execute("select title from bd_notifications where user_id=%s order by created_at", (did,))
        dtitles = [x[0] for x in cur.fetchall()]
        check('المتبرع المسجل وصل إشعار التقفيل', bool(dtitles) and ('اتقفل' in dtitles[-1] or 'اتغطى' in dtitles[-1]), dtitles)

        st, s2 = rpc('bd_admin_set_status', {"p_code": CODE, "p_id": rid, "p_status": "closed"})
        cur.execute("select count(*) from bd_notifications where user_id=%s", (hid,))
        n2 = cur.fetchone()[0]
        check('نفس الحالة تاني مفيش إشعار زيادة', n2 == before + 1, n2)

        st, s3 = rpc('bd_admin_set_status', {"p_code": CODE, "p_id": rid, "p_status": "open"})
        check('الأدمن رجّع الطلب مفتوح', st == 200 and s3.get('ok'), str(s3)[:120])
        cur.execute("select title from bd_notifications where user_id=%s order by created_at", (hid,))
        titles = [x[0] for x in cur.fetchall()]
        check('المستشفى وصلها إشعار الرجوع', titles[-1] == 'طلبك رجع مفتوح' and len(titles) == before + 2, titles)

        st, s4 = rpc('bd_admin_set_status', {"p_code": CODE, "p_id": "00000000-0000-0000-0000-000000000000", "p_status": "closed"})
        check('طلب مش موجود: رسالة عربية', st == 200 and s4.get('ok') is False and 'مش موجود' in str(s4.get('error')), str(s4)[:120])
    finally:
        cur.execute("update bd_config set value=%s where key='admin_code_hash'", (original,))
        for uid in [x for x in (hid, did) if x]:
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

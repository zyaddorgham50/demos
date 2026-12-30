"""جولة ٣٠٧: طلب حذف الحساب من داخل التطبيق — المستخدم يسجّل، الأدمن يشوف وينفّذ."""
import json, os, sys, urllib.request
BASE = 'https://kibpwrwjhmvtuyecuwur.supabase.co/rest/v1/rpc/'
KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImtpYnB3cndqaG12dHV5ZWN1d3VyIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTgwNjA4OTIsImV4cCI6MjExMzYzNjg5Mn0.v3EjW-LMwzhG03Da_a3IvA7Y1Q84_USlO7x2vU3gP78'
ok = bad = 0
def check(name, cond, detail=''):
    global ok, bad
    if cond: ok += 1; print('  نجح  ' + name)
    else: bad += 1; print('  فشل  ' + name + ((' — ' + str(detail)) if detail else ''))
def rpc(name, body):
    req = urllib.request.Request(BASE + name, data=json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    with urllib.request.urlopen(req, timeout=30) as r:
        return json.loads(r.read().decode())

import psycopg2
pw = open('/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password').read().strip()
c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=pw, connect_timeout=20)
c.autocommit = True
cur = c.cursor()
PHONE = '01000091788'

def cleanup():
    cur.execute("delete from bd_users where phone=%s", (PHONE,))

cleanup()
cur.execute("""insert into bd_users(role,phone,pass_hash,name) values ('donor',%s,extensions.crypt('Test1234!',extensions.gen_salt('bf',6)),'حذف تجربة')""", (PHONE,))
cur.execute("""insert into bd_donors(user_id,blood_type,governorate) select id,'O+','أسيوط' from bd_users where phone=%s""", (PHONE,))
cur.execute("insert into bd_sessions(token,user_id) select public.bd_token_hash('tok-del'), id from bd_users where phone=%s", (PHONE,))

me = rpc('bd_me_json', {'p_token': 'tok-del'})
check('قبل الطلب: deletion_pending=false', (me.get('user') or {}).get('deletion_pending') is False, me)

r1 = rpc('bd_request_deletion', {'p_token': 'tok-del', 'p_reason': 'مش محتاج الحساب'})
check('الطلب اتسجل', r1.get('ok') is True and r1.get('pending') is True, r1)
r2 = rpc('bd_request_deletion', {'p_token': 'tok-del', 'p_reason': ''})
check('طلب تاني مش بيكرر الصف', r2.get('ok') is True, r2)
cur.execute("select count(*) from bd_deletion_requests d join bd_users u on u.id=d.user_id where u.phone=%s", (PHONE,))
check('صف واحد بس في الداتابيز', cur.fetchone()[0] == 1)
me2 = rpc('bd_me_json', {'p_token': 'tok-del'})
check('بعد الطلب: deletion_pending=true', (me2.get('user') or {}).get('deletion_pending') is True, me2)
r3 = rpc('bd_request_deletion', {'p_token': 'bogus'})
check('توكن غلط مرفوض', r3.get('ok') is False, r3)
r4 = rpc('bd_admin_deletion_requests', {'p_code': 'wrong'})
check('كود أدمن غلط مرفوض', r4.get('ok') is False, r4)

# الأدمن يشوف الطلب
cur.execute("select value from bd_config where key='admin_code_hash'")
old = cur.fetchone()[0]
cur.execute("update bd_config set value=extensions.crypt('TempDel!9', extensions.gen_salt('bf',6)) where key='admin_code_hash'")
try:
    lst = rpc('bd_admin_deletion_requests', {'p_code': 'TempDel!9'})
    check('الأدمن بيشوف الطلب', lst.get('ok') is True and (lst.get('total') or 0) >= 1, lst)
    found = [d for d in (lst.get('requests') or []) if d.get('phone') == PHONE]
    check('الطلب فيه الرقم والسبب', bool(found) and found[0].get('reason') == 'مش محتاج الحساب', found)
    # تنفيذ الحذف
    uid = found[0]['user_id'] if found else None
    if uid:
        d = rpc('bd_admin_delete_user', {'p_code': 'TempDel!9', 'p_id': uid})
        check('الأدمن حذف الحساب', d.get('ok') is True, d)
        cur.execute("select count(*) from bd_users where phone=%s", (PHONE,))
        check('الحساب اتشال من الداتابيز', cur.fetchone()[0] == 0)
        cur.execute("select count(*) from bd_deletion_requests where user_id=%s::uuid", (uid,))
        check('طلب الحذف اتشال مع الحساب (cascade)', cur.fetchone()[0] == 0)
        me3 = rpc('bd_me_json', {'p_token': 'tok-del'})
        check('الجلسة بقت منتهية', me3.get('ok') is False, me3)
finally:
    cur.execute("update bd_config set value=%s where key='admin_code_hash'", (old,))
cleanup()
print('\nالنتيجة: %d نجح · %d فشل' % (ok, bad))
sys.exit(1 if bad else 0)

"""فحوص الصلاحيات والخصوصية على السيرفر (جولة ١٤٣).

الهدف: أي حد عنده مفتاح anon (وهو مفتاح عام موجود في الكود) ميقدرش يوصل
لبيانات حد تاني، ولا ينفّذ دالة داخلية، ولا يقرا الجداول مباشرة.

كل فحص بيطبع سطر نجح/فشل. كود الخروج 1 لو فيه أي فشل.
"""
import json, os, re, sys, urllib.request, urllib.error
import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

HP, HP2, DP, DP2 = '01000099901', '01000099905', '01000099902', '01000099903'
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1; print('  نجح  ' + name)
    else:
        bad += 1; print('  فشل  ' + name + (' — ' + detail if detail else ''))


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


def rest(path):
    """قراءة مباشرة من الجدول بمفتاح anon — المفروض تترفض."""
    req = urllib.request.Request(URL + '/rest/v1/' + path,
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY})
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, r.read().decode()[:200]
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()[:200]


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c


def cleanup(cur):
    P = (HP, HP2, DP, DP2)
    cur.execute("delete from bd_notifications where user_id in (select id from bd_users where phone = any(%s))", (list(P),))
    cur.execute("delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone = any(%s)))", (list(P),))
    cur.execute("delete from bd_requests where hospital_id in (select id from bd_users where phone = any(%s))", (list(P),))
    cur.execute("delete from bd_sessions where user_id in (select id from bd_users where phone = any(%s))", (list(P),))
    cur.execute("delete from bd_hospitals where user_id in (select id from bd_users where phone = any(%s))", (list(P),))
    cur.execute("delete from bd_donors where user_id in (select id from bd_users where phone = any(%s))", (list(P),))
    cur.execute("delete from bd_users where phone = any(%s)", (list(P),))
    cur.execute("delete from bd_throttle")


C = db(); cur = C.cursor()
cleanup(cur)

# ---------- داتا ----------
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى صلاحيات',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع ١', 'p_contact': HP})
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP,))
r = rpc('bd_create_request', {'p_token': h['token'], 'p_blood': 'O-', 'p_units': 2, 'p_patient': 'مريض',
                              'p_hospital_name': '', 'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع ١',
                              'p_contact': HP, 'p_note': '', 'p_urgency': 'normal'})
rid = r['request']['id']
d1 = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع سري',
                               'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1995,
                               'p_weight': 70, 'p_last_donation': None, 'p_notes': 'ملاحظة خاصة'})
h2 = rpc('bd_register_hospital', {'p_phone': HP2, 'p_password': 'Dam12345', 'p_org': 'مستشفى تاني',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'ش',
                                 'p_contact': HP2})
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP2,))
d2 = rpc('bd_register_donor', {'p_phone': DP2, 'p_password': 'Dam12345', 'p_name': 'متبرع تاني',
                               'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1994,
                               'p_weight': 72, 'p_last_donation': None, 'p_notes': ''})
rpc('bd_pledge', {'p_token': d1['token'], 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': 'ملاحظة المتبرع'})

print('\n١) الوصول العام (زائر) مبيوصّلش لبيانات حد')
pub = json.dumps(rpc('bd_public_request', {'p_id': rid}), ensure_ascii=False)
lst = json.dumps(rpc('bd_public_requests', {'p_limit': 30, 'p_offset': 0}), ensure_ascii=False)
stt = json.dumps(rpc('bd_stats', {}), ensure_ascii=False)
for label, body in (('bd_public_request', pub), ('bd_public_requests', lst), ('bd_stats', stt)):
    leak = [t for t in (DP, 'متبرع سري', 'ملاحظة المتبرع') if t in body]
    check(label + ' مبيسرّبش رقم/اسم/ملاحظة المتبرع', not leak, str(leak))

print('\n٢) متبرع ميقدرش يقرا متبرعين طلب مش بتاعه (IDOR)')
x = rpc('bd_request_pledges', {'p_token': d2['token'], 'p_id': rid})
check('متبرع تاني بيترفض', x.get('ok') is False, str(x)[:160])
x = rpc('bd_request_pledges', {'p_token': '', 'p_id': rid})
check('الزائر بيترفض', x.get('ok') is False, str(x)[:160])

print('\n٣) متبرع ميقدرش ينفّذ أفعال المستشفى')
for fn, body in (('bd_my_requests', {'p_limit': 10, 'p_offset': 0}),
                 ('bd_set_request_status', {'p_id': rid, 'p_status': 'closed'}),
                 ('bd_request_pledges', {'p_id': rid})):
    a = {'p_token': d1['token']}; a.update(body)
    res = rpc(fn, a)
    check('متبرع → ' + fn + ' بيترفض', res.get('ok') is False, str(res)[:160])

print('\n٤) متبرع ميقدرش يعدّل حساب مستشفى')
res = rpc('bd_update_hospital', {'p_token': d1['token'], 'p_org': 'x', 'p_kind': 'hospital',
                                 'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'a', 'p_contact': HP, 'p_license': ''})
check('bd_update_hospital مرفوض', res.get('ok') is False, str(res)[:160])

print('\n٥) الجداول مش مقروءة/مكتوبة بمفتاح anon')
for t in ('bd_users', 'bd_donors', 'bd_requests', 'bd_pledges', 'bd_sessions', 'bd_notifications', 'bd_hospitals'):
    code, body = rest(t + '?select=*&limit=1')
    check('قراءة ' + t + ' مرفوضة', code != 200, str(code) + ' ' + body[:80])
    code, body = rest(t)
    check('إدخال في ' + t + ' مرفوض', code != 201 and code != 200, str(code))

print('\n٥ب) مستشفى ميقدرش يلمس طلبات مستشفى تاني (IDOR أفقي)')
y = rpc('bd_request_pledges', {'p_token': h2['token'], 'p_id': rid})
check('مستشفى تاني مبيشوفش متبرعين الطلب', y.get('ok') is False, str(y)[:160])
y = rpc('bd_set_request_status', {'p_token': h2['token'], 'p_id': rid, 'p_status': 'closed'})
check('مستشفى تاني مبيقفلش الطلب', y.get('ok') is False, str(y)[:160])
still = (rpc('bd_public_request', {'p_id': rid}).get('request') or {}).get('status')
check('الطلب فضل مفتوح بعد المحاولة', still == 'open', str(still))

print('\n٥ج) إشعارات حد تاني مش بتتعلّم مقروءة')
hn = rpc('bd_notifications', {'p_token': h['token'], 'p_limit': 10, 'p_offset': 0})
hnid = ((hn.get('items') or [{}])[0] or {}).get('id')
before = hn.get('unread')
rpc('bd_notifications_read', {'p_token': d2['token'], 'p_id': hnid})
after = rpc('bd_notifications', {'p_token': h['token'], 'p_limit': 10, 'p_offset': 0}).get('unread')
check('إشعار المستشفى فضل زي ما هو', before == after and before == 1, 'قبل %s / بعد %s' % (before, after))

print('\n٥د) لوحة الإدارة مقفولة من غير الكود الصح')
for fn, body in (('bd_admin_stats', {}), ('bd_admin_hospitals', {'p_limit': 10, 'p_offset': 0}),
                 ('bd_admin_donors', {'p_limit': 10, 'p_offset': 0})):
    body = dict(body); body['p_code'] = 'WRONG-CODE'
    res = rpc(fn, body)
    check(fn + ' بالكود الغلط بيترفض', res.get('ok') is False, str(res)[:120])

print('\n٦) RLS مفعّل على كل جداول «دم»')
cur.execute("""select relname, relrowsecurity from pg_class c join pg_namespace n on n.oid=c.relnamespace
               where n.nspname='public' and c.relkind='r' and relname like 'bd!_%' escape '!' order by 1""")
rows = cur.fetchall()
check('كل الجداول موجودة', len(rows) >= 7, str(len(rows)))
check('كلها RLS مفعّل', all(x[1] for x in rows), str([x for x in rows if not x[1]]))

print('\n٧) الدوال الداخلية مش متاحة للزائر')
# القايمة المسموحة بتتولّد من الكود نفسه: أي دالة بينداها التطبيق أو اللوحة.
# أي دالة تانية مفتوحة للزائر = تسريب، وده اللي حصل في جولة ٠٥٩ لما توقيع
# bd_request_json اتغير ورجعت الصلاحية الافتراضية تفتحها.
import glob
ALLOWED = set()
for f in ('app.js', 'admin.js'):
    src = open(os.path.join(os.path.dirname(__file__), '..', f), encoding='utf-8').read()
    ALLOWED |= set(re.findall(r"rpc\('([a-z_]+)'", src))
# أسماء بتتبني ديناميكيًا في الكود (تسجيل متبرع/مستشفى)
ALLOWED |= {'bd_register_donor', 'bd_register_hospital'}
cur.execute("""select p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
               where n.nspname='public' and p.proname like 'bd_%'
                 and has_function_privilege('anon', p.oid, 'execute')""")
open_to_anon = {x[0] for x in cur.fetchall()}
leak = sorted(open_to_anon - ALLOWED)
check('مفيش دالة داخلية مفتوحة للزائر', not leak, 'مكشوف: ' + ', '.join(leak))
check('كل دوال API اللي التطبيق بينداها مفتوحة فعلًا', not (ALLOWED - open_to_anon),
      'مقفول بالغلط: ' + ', '.join(sorted(ALLOWED - open_to_anon)))

cur.execute("""select distinct p.proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
               join aclexplode(p.proacl) a on true join pg_roles r on r.oid=a.grantee
               where n.nspname='public' and a.privilege_type='EXECUTE' and r.rolname='anon'""")
anon = {x[0] for x in cur.fetchall()}
for fn in ('bd_throttle_clear', 'bd_pledges_scrub', 'bd_pledges_scrub_daily', 'bd_notifications_cleanup',
           'bd_notifications_cleanup_daily', 'bd_throttle_cleanup', 'bd_job_log', 'bd_auth', 'bd_client_ip'):
    check('الزائر مش قادر ينفّذ ' + fn, fn not in anon)

print('\n٨) تنظيف')
cleanup(cur)
cur.execute("select count(*) from bd_users where phone = any(%s)", ([HP, DP, DP2],))
check('حسابات التست اتشالت', cur.fetchone()[0] == 0)

print('\n' + str(ok) + ' نجح، ' + str(bad) + ' فشل')
sys.exit(1 if bad else 0)

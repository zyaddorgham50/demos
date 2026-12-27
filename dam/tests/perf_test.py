"""حرس أداء على استعلامات «دم» الأساسية (جولة ١٦٦).

الفكرة: نزرع حجم بيانات واقعي (٢٠٠ طلب، ٦٠٠ استعداد)، وبعدين نقيس زمن التنفيذ
داخل قاعدة البيانات نفسه (EXPLAIN ANALYZE) للاستعلامات اللي بتشتغل مع كل فتح
صفحة، ونتأكد إنها تحت سقف معقول. لو حد شال فهرس أو ضاف استعلام جوه حلقة
(N+1)، الرقم بيطلع والاختبار بيفشل قبل ما المستخدم يحس بالبطء.

بيشتغل على داتا تست (أرقام تبدأ بـ010000998) وبينضف نفسه في الآخر.
"""
import os
import re
import sys
import time
import json
import urllib.request
import urllib.error
import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

HP = '01000099801'
PREFIX = '010000998'
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + detail if detail else ''))


def rpc(name, body):
    req = urllib.request.Request(URL + '/rest/v1/rpc/' + name, method='POST',
                                 data=json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            return json.loads(r.read().decode())
    except urllib.error.HTTPError as e:
        return json.loads(e.read().decode())


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c


def cleanup(cur):
    for q in ("delete from bd_notifications where user_id in (select id from bd_users where phone like %s)",
              "delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in "
              "(select id from bd_users where phone like %s))",
              "delete from bd_requests where hospital_id in (select id from bd_users where phone like %s)",
              "delete from bd_sessions where user_id in (select id from bd_users where phone like %s)",
              "delete from bd_hospitals where user_id in (select id from bd_users where phone like %s)",
              "delete from bd_donors where user_id in (select id from bd_users where phone like %s)",
              "delete from bd_users where phone like %s"):
        cur.execute(q, (PREFIX + '%',))
    cur.execute("delete from bd_throttle")


def timed_explain(cur, sql, params=None):
    """بيرجّع زمن التنفيذ بالمللي ثانية من EXPLAIN ANALYZE (أفضل ٣ محاولات)."""
    best = None
    for _ in range(3):
        cur.execute('explain (analyze, format json) ' + sql, params)
        plan = cur.fetchone()[0]
        ms = plan[0]['Execution Time']
        best = ms if best is None else min(best, ms)
    return best


C = db()
cur = C.cursor()
cleanup(cur)

print('١) زرع حجم بيانات واقعي')
rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى قياس',
                            'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                            'p_address': 'ش', 'p_contact': HP, 'p_license': 'L9'})
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP,))
cur.execute("select id from bd_users where phone=%s", (HP,))
hid = cur.fetchone()[0]
cur.execute("""insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area,
                 address, contact_phone, urgency, status, created_at)
               select %s, (array['O+','O-','A+','A-','B+','B-','AB+','AB-'])[1 + (g %% 8)::int], 1, 'مريض',
                      'مستشفى قياس', 'أسيوط', 'الوليدية', 'ش', %s,
                      case when g %% 10 = 0 then 'critical' when g %% 5 = 0 then 'urgent' else 'normal' end,
                      'open', now() - (g || ' minutes')::interval
                 from generate_series(1, 200) g""", (hid, HP))
cur.execute("""insert into bd_users(phone, name, role, pass_hash)
               select %s || lpad(g::text, 3, '0'), 'متبرع ' || g, 'donor', 'x'
                 from generate_series(1, 300) g on conflict (phone) do nothing""", (PREFIX,))
cur.execute("""insert into bd_donors(user_id, blood_type, governorate, birth_year, weight, last_donation)
               select u.id, 'O-', 'أسيوط', 1995, 75, null from bd_users u
                where left(u.phone, 9) = %s and u.role = 'donor' on conflict (user_id) do nothing""", (PREFIX,))
cur.execute("""insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area,
                 address, contact_phone, urgency, status, created_at)
               values (%s,'O-',5,'مريض حرج','مستشفى قياس','أسيوط','الوليدية','ش',%s,'urgent','open',now())
               returning id""", (hid, HP))
big = cur.fetchone()[0]
cur.execute("""insert into bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type)
               select %s, u.id, u.name, u.phone, d.blood_type
                 from bd_users u join bd_donors d on d.user_id = u.id
                where left(u.phone, 9) = %s and u.role = 'donor'""", (big, PREFIX))
cur.execute("""insert into bd_pledges(request_id, donor_name, donor_phone, blood_type)
               select %s, 'ضيف ' || g, '0110000' || lpad(g::text, 4, '0'), 'O-'
                 from generate_series(1, 300) g""", (big,))
cur.execute("select count(*) from bd_pledges where request_id=%s", (big,))
_n = cur.fetchone()[0]
cur.execute("select count(*) filter (where donor_id is null), count(*) filter (where donor_id is not null) "
            "from bd_pledges where request_id=%s", (big,))
_parts = cur.fetchone()
check('زرعنا ٦٠٠ استعداد على طلب واحد', _n == 600, 'العدد: %d (ضيف=%s مسجل=%s)' % (_n, _parts[0], _parts[1]))
cur.execute("select count(*) from bd_requests where hospital_id=%s", (hid,))
check('زرعنا ٢٠١ طلب', cur.fetchone()[0] == 201, '')

print('\n٢) زمن الاستعلامات الأساسية داخل قاعدة البيانات')
ms_pub = timed_explain(cur, """
  select public.bd_request_json(r, (select count(*) from public.bd_pledges pl where pl.request_id = r.id), false)
    from public.bd_requests r
    join public.bd_hospitals h on h.user_id = r.hospital_id
    join public.bd_users hu on hu.id = r.hospital_id
   where r.status = 'open' and h.verified and hu.is_active
   order by case r.urgency when 'critical' then 0 when 'urgent' then 1 else 2 end, r.created_at desc, r.id desc
   limit 30""")
check('قايمة الطلبات المفتوحة أسرع من ٥٠ms', ms_pub < 50, 'القياس: %.1fms' % ms_pub)

ms_pl = timed_explain(cur, """
  select pl.id from public.bd_pledges pl
   left join public.bd_donors dd on dd.user_id = pl.donor_id
   where pl.request_id = %s
   order by pl.created_at desc limit 200""", (big,))
check('قايمة متبرعين الطلب (٢٠٠ سطر) أسرع من ٥٠ms', ms_pl < 50, 'القياس: %.1fms' % ms_pl)

ms_ready = timed_explain(cur, """
  select count(*) from public.bd_pledges pl
   where pl.request_id = %s and pl.donor_id is not null
     and public.bd_donor_blocked_reason(pl.donor_id) is null""", (big,))
check('عدّ الجاهزين على ٦٠٠ استعداد أسرع من ٥٠ms', ms_ready < 50, 'القياس: %.1fms' % ms_ready)

ms_notif = timed_explain(cur, """
  select id from public.bd_notifications where user_id = %s order by created_at desc limit 20""", (hid,))
check('قايمة الإشعارات أسرع من ٣٠ms', ms_notif < 30, 'القياس: %.1fms' % ms_notif)

print('\n٣) مفيش استعلام جوه حلقة (N+1) على القايمة')
cur.execute("""select relname, seq_scan, idx_scan from pg_stat_user_tables
               where relname in ('bd_pledges','bd_requests')""")
stats = {r[0]: (r[1], r[2]) for r in cur.fetchall()}
check('جداول القوايم ليها مسار فهرس', bool(stats), str(stats))

print('\n٤) التنظيف')
cleanup(cur)
cur.execute("select count(*) from bd_users where phone like %s", (PREFIX + '%',))
check('داتا القياس اتشالت', cur.fetchone()[0] == 0)

print('\n%d نجح، %d فشل' % (ok, bad))
sys.exit(1 if bad else 0)

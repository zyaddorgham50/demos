"""تستات الحالات الحدّية على RPC السيرفر (جولة ١٣٨).

مسار ملف كلمة سر الداتابيز بيتقرأ من DAM_DB_PW_FILE (أو المسار الافتراضي).

بتغطي: إعادة إرسال نفس الطلب (idempotency)، استعداد مكرر، استعداد متزامن،
جلسة بتنتهي في نص العملية، تغيير كلمة السر وقتل الجلسات التانية، تقفيل مكرر،
حدود عدد الأكياس، والحماية من التكرار (throttle).

كل حالة بتطبع سطر: نجح/فشل + السبب. الكود بيرجع 1 لو فيه أي فشل.
"""
import json, re, sys, uuid, urllib.request, urllib.error
import psycopg2

SRC = open('/workspace/demos/dam/app.js', encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
import os
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

ok = 0
bad = 0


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

# ---------- داتا الاختبار ----------
HP, DP = '01000099201', '01000099202'
rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ١٣٨',
                             'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                             'p_address': 'شارع ١', 'p_contact': HP})
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP,))
rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع ١٣٨', 'p_blood': 'O+',
                          'p_gov': 'أسيوط', 'p_area': 'الوليدية', 'p_birth_year': 1995, 'p_weight': 75,
                          'p_last_donation': None, 'p_notes': None})
cur.execute("delete from bd_throttle")
HT = rpc('bd_login', {'p_phone': HP, 'p_password': 'Dam12345'})['token']
DT = rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'})['token']


def make_request(blood='O+', units=2, idem=None):
    r = rpc('bd_create_request', {'p_token': HT, 'p_blood': blood, 'p_units': units,
                                  'p_patient': 'مريض ١٣٨', 'p_hospital_name': '', 'p_gov': 'أسيوط',
                                  'p_area': 'الوليدية', 'p_address': 'شارع ١', 'p_contact': HP,
                                  'p_note': None, 'p_urgency': 'normal',
                                  'p_idem': idem or str(uuid.uuid4())})
    return r


print('١٣٨ — حالات حدّية على RPC')

# ١) إعادة إرسال نفس الطلب بنفس المفتاح = طلب واحد بس
idem = str(uuid.uuid4())
a = make_request(idem=idem)
b = make_request(idem=idem)
rid = (a.get('request') or {}).get('id')
check('إعادة إرسال بنفس المفتاح بترجع نفس الطلب',
      a.get('ok') and b.get('ok') and rid and (b.get('request') or {}).get('id') == rid,
      json.dumps(b, ensure_ascii=False)[:120])
cur.execute("select count(*) from bd_requests where idem_key=%s", (idem,))
check('مفيش طلب مكرر في الداتابيز', cur.fetchone()[0] == 1)

# ٢) استعداد مكرر من نفس الرقم
p1 = rpc('bd_pledge', {'p_token': DT, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': None})
p2 = rpc('bd_pledge', {'p_token': DT, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': None})
check('الاستعداد التاني بيترفض برسالة ودودة',
      p1.get('ok') and not p2.get('ok') and 'مسجل' in str(p2.get('error', '')), str(p2.get('error')))
cur.execute("select count(*) from bd_pledges where request_id=%s", (rid,))
check('سجل استعداد واحد بس', cur.fetchone()[0] == 1)

# ٣) استعداد متزامن من نفس الرقم على طلب تاني (سباق)
rid2 = (make_request('A+').get('request') or {}).get('id')
guest = '01000099203'
res = []
import threading
def fire():
    res.append(rpc('bd_pledge', {'p_token': '', 'p_request_id': rid2, 'p_name': 'زائر سباق',
                                 'p_phone': guest, 'p_note': None}))
ts = [threading.Thread(target=fire) for _ in range(4)]
[t.start() for t in ts]
[t.join() for t in ts]
wins = [r for r in res if r.get('ok')]
cur.execute("select count(*) from bd_pledges where request_id=%s and donor_phone=%s", (rid2, guest))
rows = cur.fetchone()[0]
check('سباق ٤ استعدادات متزامنة: نجاح واحد + سطر واحد',
      len(wins) == 1 and rows == 1, 'نجاح=%d سطور=%d' % (len(wins), rows))

# ٤) استعداد على طلب مقفول
rpc('bd_set_request_status', {'p_token': HT, 'p_id': rid2, 'p_status': 'fulfilled'})
p3 = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid2, 'p_name': 'بعد التقفيل',
                       'p_phone': '01000099204', 'p_note': None})
check('استعداد على طلب مقفول بيترفض', not p3.get('ok') and 'اتقفل' in str(p3.get('error', '')),
      str(p3.get('error')))

# ٥) تقفيل مكرر ما يكررش الإشعارات
cur.execute("select count(*) from bd_notifications where request_id=%s and kind='request_closed'", (rid2,))
before = cur.fetchone()[0]
rpc('bd_set_request_status', {'p_token': HT, 'p_id': rid2, 'p_status': 'fulfilled'})
cur.execute("select count(*) from bd_notifications where request_id=%s and kind='request_closed'", (rid2,))
after = cur.fetchone()[0]
check('تقفيل الطلب مرتين ما يكررش إشعار المتبرعين', before == after, '%d → %d' % (before, after))

# ٦) حدود عدد الأكياس
z = make_request(units=0)
big = make_request(units=21)
check('عدد أكياس ٠ مرفوض', not z.get('ok'), str(z.get('error')))
check('عدد أكياس ٢١ مرفوض', not big.get('ok'), str(big.get('error')))

# ٧) جلسة بتنتهي في نص العملية
cur.execute("update bd_sessions set expires_at = now() - interval '1 minute' where token = bd_token_hash(%s)", (DT,))
dead = rpc('bd_me_json', {'p_token': DT})
dead2 = rpc('bd_me_json', {'p_token': DT})
check('جلسة منتهية بترجع «الجلسة انتهت»',
      not dead.get('ok') and 'انتهت' in str(dead.get('error', '')), str(dead.get('error')))
check('وبتفضل مرفوضة بعد كده (مفيش تمديد تلقائي)', not dead2.get('ok'), str(dead2.get('error')))

# ٨) تغيير كلمة السر: الجلسة الحالية تفضل، التانية تتقفل، القديمة تترفض
DT = rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'})['token']
DT2 = rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'})['token']
ch = rpc('bd_change_password', {'p_token': DT, 'p_old': 'Dam12345', 'p_new': 'Dam99999'})
check('تغيير كلمة السر نجح', ch.get('ok'), str(ch))
check('الجلسة الحالية فاضلة شغالة', rpc('bd_me_json', {'p_token': DT}).get('ok'))
check('الجلسة التانية اتقفلت', not rpc('bd_me_json', {'p_token': DT2}).get('ok'))
check('الدخول بالكلمة القديمة مرفوض',
      not rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'}).get('ok'))
check('الدخول بالكلمة الجديدة ناجح',
      bool(rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam99999'}).get('token')))

# ٩) throttle على نفس رقم الموبايل: ٥ استعدادات في الساعة وبعدها منع
cur.execute("delete from bd_throttle")
same = '01000099209'
outcomes = []
for i in range(6):
    rid_i = (make_request('B+').get('request') or {}).get('id')
    outcomes.append(rpc('bd_pledge', {'p_token': '', 'p_request_id': rid_i, 'p_name': 'زائر مكرر',
                                      'p_phone': same, 'p_note': None}))
first5 = [o for o in outcomes[:5] if o.get('ok')]
last = outcomes[5]
check('أول ٥ استعدادات من نفس الرقم بتنجح', len(first5) == 5, 'نجح=%d' % len(first5))
check('السادس من نفس الرقم بيتمنع', bool(last.get('throttled')) or not last.get('ok'),
      json.dumps(last, ensure_ascii=False)[:120])

# ---------- التنظيف ----------
# السكربت ده بيسيب مستشفى ومتبرع وطلبات وراه، وده كان بيلوّث قاعدة البيانات بعد
# كل تشغيل (اتكشف في جولة ١٥٨: ٣ يوزر و٨ طلبات فضلوا). التنظيف بقى جزء من التست.
TEST_PHONES = ['010000992%']
for q in ("delete from bd_notifications where user_id in (select id from bd_users where phone like %s)",
          "delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone like %s))",
          "delete from bd_requests where hospital_id in (select id from bd_users where phone like %s)",
          "delete from bd_sessions where user_id in (select id from bd_users where phone like %s)",
          "delete from bd_hospitals where user_id in (select id from bd_users where phone like %s)",
          "delete from bd_donors where user_id in (select id from bd_users where phone like %s)",
          "delete from bd_users where phone like %s"):
    cur.execute(q, (TEST_PHONES[0],))
cur.execute("delete from bd_throttle")
cur.execute("select count(*) from bd_users where phone like %s", (TEST_PHONES[0],))
check('داتا التست اتشالت', cur.fetchone()[0] == 0)

print('\nنجح %d — فشل %d' % (ok, bad))
sys.exit(1 if bad else 0)

"""تستات نص الإشعارات (جولة ١٨٧).

الإشعار هو كل اللي المستخدم بيشوفه من المنصة وهو مش فاتح التطبيق، فأي غلط
في صياغته (اسم مستشفى ناقص، جمع غلط، «كيس» بدل «كيسين») بيوصل للمستخدم
على طول. التست بيعمل الدورة كاملة (نشر → استعداد → إلغاء → استعداد تاني →
«اتغطى») وبعدها بيقرا كل إشعار اتكتب ويتأكد من نصه.

كل حالة بتطبع سطر: نجح/فشل. الكود بيرجع 1 لو فيه أي فشل.
"""
import json, os, re, sys, urllib.request, urllib.error
import psycopg2

SRC = open('/workspace/demos/dam/app.js', encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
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


c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
c.autocommit = True
cur = c.cursor()

HP, DP = '01000099101', '01000099102'
ORG = 'مستشفى نص الإشعار'


def cleanup():
    cur.execute("""
delete from bd_notifications where user_id in (select id from bd_users where phone = any(%(p)s))
   or request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone = any(%(p)s)));
delete from bd_pledges where donor_phone = any(%(p)s) or donor_id in (select id from bd_users where phone = any(%(p)s))
   or request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone = any(%(p)s)));
delete from bd_requests where hospital_id in (select id from bd_users where phone = any(%(p)s));
delete from bd_sessions where user_id in (select id from bd_users where phone = any(%(p)s));
delete from bd_hospitals where user_id in (select id from bd_users where phone = any(%(p)s));
delete from bd_donors where user_id in (select id from bd_users where phone = any(%(p)s));
delete from bd_users where phone = any(%(p)s);
delete from bd_throttle;
""", {'p': [HP, DP]})
    c.commit()


cleanup()
rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': ORG, 'p_kind': 'hospital',
                             'p_gov': 'أسيوط', 'p_area': 'الوليدية', 'p_address': 'شارع ١', 'p_contact': HP})
cur.execute("update bd_hospitals set verified=true where user_id=(select id from bd_users where phone=%s)", (HP,))
rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع الإشعار', 'p_blood': 'O+',
                          'p_gov': 'أسيوط', 'p_area': 'الوليدية', 'p_birth_year': 1995, 'p_weight': 75,
                          'p_last_donation': None, 'p_notes': None})
cur.execute("delete from bd_throttle")
HT = rpc('bd_login', {'p_phone': HP, 'p_password': 'Dam12345'})['token']
DT = rpc('bd_login', {'p_phone': DP, 'p_password': 'Dam12345'})['token']

print('\n١) نشر طلب: إشعار «طلب جديد» للمتبرع المتوافق')
req = rpc('bd_create_request', {'p_token': HT, 'p_blood': 'O+', 'p_units': 2, 'p_patient': '',
                                'p_hospital_name': '', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                'p_address': 'شارع ١', 'p_contact': HP, 'p_note': None, 'p_urgency': 'normal'})
rid = req['request']['id']
cur.execute("select title, body from bd_notifications where user_id=(select id from bd_users where phone=%s)", (DP,))
row = cur.fetchone()
check('إشعار الطلب الجديد اتكتب', row is not None)
if row:
    check('عنوان «طلب دم O+ في أسيوط»', row[0] == 'طلب دم O+ في أسيوط', row[0])
    check('نص الإشعار فيه اسم الحساب', ORG in row[1], row[1])
    check('«كيسين» للمثنى مش «٢ كيس»', 'كيسين' in row[1] and '٢ كيسين' not in row[1], row[1])
    check('نص الإشعار فيه المنطقة', 'الوليدية' in row[1], row[1])

print('\n٢) استعداد: إشعار للمستشفى بفصيلة المتبرع وملاحظته')
rpc('bd_pledge', {'p_token': DT, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': 'أقدر بعد العصر'})
cur.execute("select title, body from bd_notifications where user_id=(select id from bd_users where phone=%s)", (HP,))
row = cur.fetchone()
check('إشعار الاستعداد اتكتب للمستشفى', row is not None)
if row:
    check('عنوان الإشعار فيه اسم المتبرع', 'متبرع الإشعار' in row[0], row[0])
    check('نص الإشعار فيه فصيلة المتبرع', 'فصيلة المتبرع O+' in row[1], row[1])
    check('نص الإشعار فيه ملاحظة المتبرع', 'أقدر بعد العصر' in row[1], row[1])

print('\n٣) إلغاء استعداد: إشعار «لغى استعداده»')
rpc('bd_unpledge', {'p_token': DT, 'p_request_id': rid})
cur.execute("""select title, body from bd_notifications
                where user_id=(select id from bd_users where phone=%s) and kind='unpledge'""", (HP,))
row = cur.fetchone()
check('إشعار الإلغاء اتكتب', row is not None)
if row:
    check('عنوان الإلغاء واضح', 'لغى استعداده' in row[0], row[0])

print('\n٤) «اتغطى»: إشعار للمتبرع اللي سجل')
rpc('bd_pledge', {'p_token': DT, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
rpc('bd_set_request_status', {'p_token': HT, 'p_id': rid, 'p_status': 'fulfilled'})
cur.execute("""select title, body from bd_notifications
                where user_id=(select id from bd_users where phone=%s) and kind='request_closed'""", (DP,))
row = cur.fetchone()
check('إشعار «اتغطى» وصل للمتبرع', row is not None)
if row:
    check('العنوان بيشكر المتبرع', 'شكراً' in row[0], row[0])
    check('النص بيقول مش محتاج تروح', 'مش محتاج تروح' in row[1], row[1])

print('\n٥) الطلب المقفول مبياخدش استعداد جديد')
again = rpc('bd_pledge', {'p_token': DT, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد على طلب مقفول مرفوض', again.get('ok') is False, json.dumps(again, ensure_ascii=False)[:120])

print('\n٦) تنظيف')
cleanup()
cur.execute("select count(*) from bd_users where phone = any(%s)", ([HP, DP],))
check('حسابات التست اتشالت', cur.fetchone()[0] == 0)

print('\n' + str(ok) + ' نجح، ' + str(bad) + ' فشل')
sys.exit(1 if bad else 0)

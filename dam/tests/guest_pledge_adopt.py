"""استعداد الزائر بيتربط بحسابه بإثبات من نفس المتصفح (جولات ٢٣٣ و٢٣٤).

المشكلة الأصلية (٢٣٣): الزائر بيسجل استعداد برقمه (donor_id = null)، والتطبيق بيعرض
عليه «اعمل حساب متبرع» على طول — والاستعداد كان يفضل من غير صاحب: ما يظهرش في
«استعداداتي»، ولا توصله إشعارات قفل الطلب، والمستشفى تشوفه «مش مسجل».

والمشكلة اللي ظهرت بعد كده (٢٣٤): ربط الاستعداد بالحساب بمجرد تطابق رقم الموبايل
معناها إن أي حد يعمل حساب برقم شخص تاني (مفيش تأكيد بكود) ياخد استعدادات صاحب
الرقم: اسمه، ملاحظته، والمستشفى اللي ساعدها. فبقى الربط بإثبات (claim) بيرجع
لمتصفح صاحب الاستعداد بس، وبيتبعت بعد التسجيل/الدخول من نفس المتصفح.

التست بيغطي: الإثبات بيرجع للزائر، الحساب اللي بيسجل بنفس الرقم من غير الإثبات
ما يشوفش حاجة (الخصوصية)، الإثبات الصح بيربط، الإثبات الغلط أو بتاع رقم تاني
ما بيربطش، والإثبات بيستخدم مرة واحدة. وفي الآخر بينضّف ويتأكد إن الداتابيز رجعت.

التشغيل: python3 tests/guest_pledge_adopt.py
"""
import json
import os
import re
import urllib.error
import urllib.request

import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

HP = '01000099301'
D1, D2 = '01000099302', '01000099303'
ALL = (HP, D1, D2)
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:300] if detail else ''))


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


def cleanup():
    cur.execute("""delete from bd_notifications where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone = any(%s)));
                   delete from bd_requests where hospital_id in (select id from bd_users where phone = any(%s));
                   delete from bd_sessions where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_hospitals where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_donors where user_id in (select id from bd_users where phone = any(%s));
                   delete from bd_users where phone = any(%s);
                   delete from bd_throttle;""", (list(ALL),) * 7)


cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
BASE = cur.fetchone()

print('\n١) تجهيز: مستشفى مفعّلة + طلب O+')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ٢٣٣',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع', 'p_contact': HP, 'p_license': 'LIC-233'})
htok = h.get('token', '')
check('المستشفى اتسجلت', bool(htok), str(h)[:150])
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
r1 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O+', 'p_units': 2, 'p_patient': '', 'p_hospital_name': '',
                               'p_gov': 'أسيوط', 'p_area': '', 'p_address': 'شارع', 'p_contact': HP,
                               'p_note': '', 'p_urgency': 'normal'})
rid = (r1.get('request') or {}).get('id', '')
check('الطلب اتنشر', bool(rid), str(r1)[:150])

print('\n٢) زائر بيسجل استعداد وبيرجع له إثبات (claim)')
g = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'زائر ٢٣٣', 'p_phone': D1, 'p_note': 'بعد العصر'})
check('استعداد الزائر اتسجل', g.get('ok') is True, str(g)[:150])
claim = g.get('claim') or ''
check('السيرفر رجّع إثبات للمتصفح', bool(claim), str(g)[:150])
cur.execute("select donor_id, blood_type, claim_hash from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('الاستعداد لسه من غير صاحب', row and row[0] is None, str(row))
check('وفيه هاش الإثبات', bool(row and row[2]), str(row))
check('والهاش مش الإثبات نفسه', bool(row and row[2] != claim))

print('\n٣) الخصوصية: حد بيعمل حساب بنفس الرقم من متصفح تاني (من غير الإثبات)')
sq = rpc('bd_register_donor', {'p_phone': D1, 'p_password': 'Dam12345', 'p_name': 'حد تاني',
                               'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1996,
                               'p_weight': 70, 'p_last_donation': None, 'p_notes': ''})
stok = sq.get('token', '')
check('التسجيل بالرقم نجح (مفيش تأكيد بكود في المنصة)', bool(stok), str(sq)[:150])
mp = rpc('bd_my_pledges', {'p_token': stok})
check('ما شافش استعدادات صاحب الرقم', len((mp or {}).get('pledges') or []) == 0, str(mp)[:200])
cur.execute("select donor_id from bd_pledges where request_id=%s", (rid,))
check('والاستعداد فضل من غير صاحب', cur.fetchone()[0] is None)
wrong = rpc('bd_claim_pledges', {'p_token': stok, 'p_claims': ['0' * 32, 'wrongclaim']})
check('إثبات غلط ما بيربطش حاجة', (wrong or {}).get('claimed') == 0, str(wrong)[:150])
pl = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50, 'p_offset': 0})
p0 = ((pl or {}).get('pledges') or [{}])[0]
check('والمستشفى لسه شايفاه «مش مسجل»', p0.get('registered') is False, str(p0)[:160])

print('\n٤) صاحب الاستعداد بيدخل من نفس المتصفح وبيبعث الإثبات')
good = rpc('bd_claim_pledges', {'p_token': stok, 'p_claims': [claim]})
check('الإثبات الصح ربط الاستعداد', (good or {}).get('claimed') == 1, str(good)[:150])
mp2 = rpc('bd_my_pledges', {'p_token': stok})
rows = (mp2 or {}).get('pledges') or []
check('بقى ظاهر في «استعداداتي»', len(rows) == 1, str(mp2)[:200])
check('وعلى الطلب الصح', bool(rows) and (rows[0].get('request') or {}).get('id') == rid, str(rows)[:160])
cur.execute("select donor_id, blood_type, claim_hash from bd_pledges where request_id=%s", (rid,))
row = cur.fetchone()
check('واتربط بالحساب', str(row[0]) == str(sq.get('user', {}).get('id')), str(row))
check('وفصيلته من البروفايل (O-)', row[1] == 'O-', str(row))
check('والإثبات اتشال بعد الاستخدام', row[2] is None, str(row))
again = rpc('bd_claim_pledges', {'p_token': stok, 'p_claims': [claim]})
check('الإثبات ما يشتغلش مرتين', (again or {}).get('claimed') == 0, str(again)[:150])
pl2 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 50, 'p_offset': 0})
p1 = ((pl2 or {}).get('pledges') or [{}])[0]
check('والمستشفى بقى شايفه «مسجل» وفصيلته', p1.get('registered') is True and p1.get('blood_type') == 'O-', str(p1)[:160])

print('\n٥) إثبات بتاع رقم تاني ما ينفعش لحساب مختلف')
g2 = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'زائر ب', 'p_phone': D2, 'p_note': ''})
claim2 = g2.get('claim') or ''
check('الزائر التاني أخد إثبات', bool(claim2), str(g2)[:120])
cross = rpc('bd_claim_pledges', {'p_token': stok, 'p_claims': [claim2]})
check('حساب برقم مختلف ما يقدرش ياخد استعداد غيره', (cross or {}).get('claimed') == 0, str(cross)[:150])

print('\n٦) الحماية من التكرار لسه شغالة')
dup = rpc('bd_pledge', {'p_token': '', 'p_request_id': rid, 'p_name': 'تاني', 'p_phone': D1, 'p_note': ''})
check('نفس الرقم ما يقدرش يسجل مرتين', dup.get('ok') is False, str(dup)[:150])
check('ورسالته مفهومة', 'مسجل' in str(dup.get('error', '')), str(dup.get('error')))

print('\n٧) تنضيف والتحقق من الرجوع لحالتنا')
cleanup()
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications),
                  (select count(*) from bd_sessions),(select count(*) from bd_throttle)""")
after = cur.fetchone()
check('الداتابيز رجعت زي الأول', after == BASE, 'قبل ' + str(BASE) + ' بعد ' + str(after))

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

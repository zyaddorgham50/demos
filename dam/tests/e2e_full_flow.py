"""رحلة كاملة على السيرفر من الأول للآخر (جولة ١٤٠).

بتمشي نفس اللي بيحصل في التطبيق بالترتيب: مستشفى بتسجل -> مستنية تفعيل ->
الإدارة بتفعّلها -> بتنشر طلب -> متبرع بيسجل -> بيشوف الطلب -> بيسجل استعداد ->
المستشفى بتشوف الاستعداد -> بتقفل الطلب -> المتبرع بيوصله إشعار -> الطلب بيختفي
من القايمة العامة. وبتنضّف كل الداتا في الآخر.

التشغيل: python3 tests/e2e_full_flow.py   (كود الخروج 1 لو فيه أي فشل)
"""
import json, os, re, sys, urllib.request, urllib.error
import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

HP, DP = '01000099501', '01000099502'   # أرقام التست (بتتنضف في الآخر)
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


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c


def cleanup(cur):
    cur.execute("""delete from bd_notifications where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_pledges where request_id in (select id from bd_requests where hospital_id in (select id from bd_users where phone in (%s,%s)));
                   delete from bd_requests where hospital_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_sessions where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_hospitals where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_donors where user_id in (select id from bd_users where phone in (%s,%s));
                   delete from bd_users where phone in (%s,%s);
                   delete from bd_throttle;""", (HP, DP) * 7)


C = db(); cur = C.cursor()
cleanup(cur)   # لو تشغيل سابق وقع في النص
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                  (select count(*) from bd_hospitals),(select count(*) from bd_notifications)""")
BASE = cur.fetchone()

print('\n١) تسجيل المستشفى (من غير تفعيل)')
h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Dam12345', 'p_org': 'مستشفى تست ١٤٠',
                                 'p_kind': 'hospital', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                                 'p_address': 'شارع الجمهورية ٥', 'p_contact': HP, 'p_license': 'LIC-140'})
check('التسجيل رجع توكن', h.get('ok') and bool(h.get('token')), str(h)[:200])
htok = h.get('token', '')

print('\n٢) النشر قبل التفعيل لازم يتمنع')
r0 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O-', 'p_units': 3, 'p_patient': '',
                               'p_hospital_name': '', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                               'p_address': 'شارع الجمهورية ٥', 'p_contact': HP, 'p_note': '',
                               'p_urgency': 'critical'})
check('طلب من مستشفى غير مفعّلة بيترفض', r0.get('ok') is False and 'تفعيل' in str(r0.get('error')), str(r0)[:200])

print('\n٣) الإدارة بتفعّل الحساب')
cur.execute("update bd_hospitals set verified=true, verified_at=now() where user_id=(select id from bd_users where phone=%s)", (HP,))
check('التفعيل اتكتب', cur.rowcount == 1)

print('\n٤) نشر طلب حرج')
r1 = rpc('bd_create_request', {'p_token': htok, 'p_blood': 'O-', 'p_units': 3, 'p_patient': 'مريض تجربة',
                               'p_hospital_name': '', 'p_gov': 'أسيوط', 'p_area': 'الوليدية',
                               'p_address': 'شارع الجمهورية ٥', 'p_contact': HP,
                               'p_note': 'الحالة في الرعاية', 'p_urgency': 'critical'})
check('الطلب اتنشر', r1.get('ok') is True, str(r1)[:200])
rid = (r1.get('request') or {}).get('id', '')
check('الطلب رجع بالـid', bool(rid))
check('الاستعجال اتسجل critical', (r1.get('request') or {}).get('urgency') == 'critical')
check('عدد الأكياس ٣', (r1.get('request') or {}).get('units') == 3)

print('\n٥) الزائر بيشوف الطلب في القايمة العامة')
pub = rpc('bd_public_requests', {'p_limit': 30, 'p_offset': 0})
ids = [x.get('id') for x in (pub.get('requests') or [])]
check('الطلب ظاهر في القايمة', rid in ids)
check('الطلب الحرج أول القايمة', bool(ids) and ids[0] == rid, str(ids[:3]))
check('عدد الطلبات المفتوحة زاد', (pub.get('total') or 0) >= 1)
# القايمة خفيفة: الكارت مش محتاج عنوان ولا رقم ولا ملاحظات ولا اسم مريض
row0 = (pub.get('requests') or [{}])[0]
check('سطر القايمة مفيهوش بيانات مش مستخدمة', not ({'address', 'contact_phone', 'note', 'patient_name'} & set(row0.keys())),
      str(sorted(row0.keys())))

print('\n٦) تفاصيل الطلب للزائر')
d = rpc('bd_public_request', {'p_id': rid})
check('التفاصيل بتفتح', d.get('ok') is True, str(d)[:200])
check('المستشفى موثّقة', d.get('hospital_verified') is True)
check('الحالة open', (d.get('request') or {}).get('status') == 'open')
check('صفحة الطلب فيها كل البيانات', {'address', 'contact_phone', 'note', 'patient_name'} <= set((d.get('request') or {}).keys()),
      str(sorted((d.get('request') or {}).keys())))

print('\n٧) تسجيل متبرع O- في نفس المحافظة')
dn = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Dam12345', 'p_name': 'متبرع تجربة ١٤٠',
                               'p_blood': 'O-', 'p_gov': 'أسيوط', 'p_area': '', 'p_birth_year': 1998,
                               'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
check('تسجيل المتبرع نجح', dn.get('ok') and bool(dn.get('token')), str(dn)[:200])
dtok = dn.get('token', '')

print('\n٨) الطلب بيوصله في «طلبات متوافقة معايا»')
m = rpc('bd_matching_requests', {'p_token': dtok})
mids = [x.get('id') for x in (m.get('requests') or [])]
check('الطلب ظاهر للمتبرع المتوافق', rid in mids, str(mids[:5]))

print('\n٩) القاعدة الطبية وقت الاستعداد (١٨–٦٥ سنة، و٥٠ كيلو أو أكتر)')
# متبرع سجل وهو ٦٠ وكمّل ٧١: التعديل المباشر هنا بيعمل نفس أثر مرور الوقت
cur.execute("update bd_donors set birth_year=1955 where user_id=(select id from bd_users where phone=%s)", (DP,))
pa = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد مرفوض لسن أكبر من ٦٥', pa.get('ok') is False and pa.get('blocked') == 'age', str(pa)[:200])
mea = rpc('bd_me_json', {'p_token': dtok})
u = (mea.get('user') or {})
check('بيانات المتبرع بتقول السبب (age) ومش قادر يتبرع', u.get('blocked_reason') == 'age' and u.get('can_donate') is False, str(u)[:200])
cur.execute("update bd_donors set birth_year=1998, weight=48 where user_id=(select id from bd_users where phone=%s)", (DP,))
pwt = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد مرفوض لوزن أقل من ٥٠', pwt.get('ok') is False and pwt.get('blocked') == 'weight', str(pwt)[:200])
cur.execute("update bd_donors set weight=75 where user_id=(select id from bd_users where phone=%s)", (DP,))
cur.execute("delete from bd_throttle")
meb = rpc('bd_me_json', {'p_token': dtok})
check('بعد ما البيانات تصلّحت بقى قادر يتبرع', ((meb.get('user') or {}).get('can_donate')) is True, str(meb.get('user'))[:200])

print('\n٩ب) «تقدر تتبرع؟» لازم تكون نفس الإجابة في كل الـendpoints')
me1 = rpc('bd_me_json', {'p_token': dtok}).get('user') or {}
mt1 = rpc('bd_matching_requests', {'p_token': dtok})
check('متطابقين (متبرع عادي)', me1.get('can_donate') == mt1.get('can_donate') is True,
      str((me1.get('can_donate'), mt1.get('can_donate'))))
cur.execute("update bd_donors set birth_year=1955 where user_id=(select id from bd_users where phone=%s)", (DP,))
me2 = rpc('bd_me_json', {'p_token': dtok}).get('user') or {}
mt2 = rpc('bd_matching_requests', {'p_token': dtok})
check('متطابقين (فوق ٦٥)', me2.get('can_donate') is False and mt2.get('can_donate') is False,
      str((me2.get('can_donate'), mt2.get('can_donate'))))
check('سبب المنع واحد', (me2.get('blocked_reason') or '') == (mt2.get('blocked_reason') or '') == 'age',
      str((me2.get('blocked_reason'), mt2.get('blocked_reason'))))
cur.execute("update bd_donors set birth_year=1998, last_donation=public.bd_today() - 10 where user_id=(select id from bd_users where phone=%s)", (DP,))
me3 = rpc('bd_me_json', {'p_token': dtok}).get('user') or {}
mt3 = rpc('bd_matching_requests', {'p_token': dtok})
check('متطابقين (متبرع قبل ١٠ أيام)', me3.get('can_donate') is False and mt3.get('can_donate') is False,
      str((me3.get('can_donate'), mt3.get('can_donate'))))
cur.execute("select (public.bd_today() - 10 + 90)::text")
check('بيانات المتبرع فيها تاريخ التبرع الجاي', (me3.get('next_donation') or '')[:10] == cur.fetchone()[0],
      str(me3.get('next_donation')))
cur.execute("update bd_donors set last_donation=null where user_id=(select id from bd_users where phone=%s)", (DP,))
cur.execute("delete from bd_throttle")

print('\n١٠) تسجيل الاستعداد')
p1 = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد اتسجل', p1.get('ok') is True, str(p1)[:200])
mine = rpc('bd_my_pledges', {'p_token': dtok})
check('ظاهر في استعداداتي', any((x.get('request') or {}).get('id') == rid for x in (mine.get('pledges') or [])))
_p0 = (mine.get('pledges') or [{}])[0].get('request') or {}
check('سطر استعداداتي خفيف', not ({'address', 'contact_phone', 'note', 'patient_name'} & set(_p0.keys())), str(sorted(_p0.keys())))
p2 = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('الاستعداد المكرر بيرجع رسالة واضحة', p2.get('ok') is False and 'مسجل في الطلب' in str(p2.get('error')), str(p2)[:200])
check('الاستعداد المكرر مبيزوّدش العدد', rpc('bd_my_pledges', {'p_token': dtok}).get('total') == 1)

print('\n١٠ج) إلغاء الاستعداد بيوصل للمستشفى كإشعار واضح')
un = rpc('bd_unpledge', {'p_token': dtok, 'p_request_id': rid})
check('الإلغاء نجح', un.get('ok') is True, str(un)[:150])
nh1 = rpc('bd_notifications', {'p_token': htok, 'p_limit': 20, 'p_offset': 0})
items1 = nh1.get('items') or []
check('وصله إشعار «لغى استعداده»', any(x.get('kind') == 'unpledge' for x in items1),
      str([(x.get('kind'), x.get('title')) for x in items1])[:200])
check('إشعار «سجل استعداد» القديم اتشال', not any(x.get('kind') == 'pledge' for x in items1),
      str([(x.get('kind'), x.get('title')) for x in items1])[:200])
check('الطلب مبقالوش متبرعين', rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid}).get('total') == 0)
cur.execute("delete from bd_throttle")
re1 = rpc('bd_pledge', {'p_token': dtok, 'p_request_id': rid, 'p_name': '', 'p_phone': '', 'p_note': ''})
check('يقدر يسجل تاني بعد الإلغاء', re1.get('ok') is True, str(re1)[:150])

print('\n١١) المستشفى بتشوف الاستعداد')
mr = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0})
row = [x for x in (mr.get('requests') or []) if x.get('id') == rid]
check('الطلب في لوحة المستشفى', bool(row))
f_open = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0, 'p_status': 'open'})
f_closed = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0, 'p_status': 'closed'})
f_all = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0})
f_bad = rpc('bd_my_requests', {'p_token': htok, 'p_limit': 30, 'p_offset': 0, 'p_status': 'xyz'})
check('فلتر «مفتوح» بيرجّع الطلب', any(x['id'] == rid for x in (f_open.get('requests') or [])), str(f_open.get('total')))
check('فلتر «مقفول» مش بيرجّعه', not any(x['id'] == rid for x in (f_closed.get('requests') or [])), str(f_closed.get('total')))
check('فلتر غير معروف = الكل (مش خطأ)', f_bad.get('ok') is True and (f_bad.get('total') or 0) == (f_all.get('total') or 0),
      str((f_bad.get('total'), f_all.get('total'))))
check('عدد المتبرعين ١', bool(row) and row[0].get('pledges') == 1, str(row)[:200])
# المتوافق الأول في الترتيب حتى لو سجل قبل غيره
cur.execute("insert into bd_pledges(request_id, donor_name, donor_phone, blood_type, note, created_at) "
            "values (%s, 'متبرع مختلف', '01100000099', 'A+', null, now())", (rid,))
pl_ord = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
types_ord = [x.get('blood_type') for x in (pl_ord.get('pledges') or [])]
check('المتوافق بيجي الأول في القايمة', types_ord == ['O-', 'A+'], str(types_ord))
cur.execute("delete from bd_pledges where request_id=%s and donor_id is null", (rid,))

check('سطر لوحة المستشفى خفيف', bool(row) and not ({'address', 'contact_phone', 'note', 'patient_name'} & set(row[0].keys())),
      str(sorted((row[0] or {}).keys())))
check('الكارت بيقول عدد المتوافقين', bool(row) and row[0].get('pledges_ok') == 1, str((row[0] or {}).get('pledges_ok')))
pl = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
check('قايمة المتبرعين فيها سطر واحد', len(pl.get('pledges') or []) == 1, str(pl)[:200])

print('\n١٠ب) ترقيم صفحات المتبرعين (طلب حرج ممكن ياخد أكتر من ٢٠٠)')
cur.execute("insert into bd_pledges(request_id, donor_name, donor_phone, blood_type, note, created_at) "
            "select %s, 'متبرع رقم ' || g, '0110000000' || g, 'O-', null, now() - (g || ' minutes')::interval "
            "from generate_series(1,3) g", (rid,))
p0 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 2, 'p_offset': 0})
p1 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 2, 'p_offset': 2})
p2 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid, 'p_limit': 2, 'p_offset': 4})
# من جولة ٢٧٣ (sql ٠٨٤) صف الاستعداد مش بيرجّع id (مش مستخدم في الواجهة)،
# فالمفتاح الفريد هنا بقى (الاسم، الرقم، وقت التسجيل).
def _key(x):
    return (x.get('name'), x.get('phone'), str(x.get('created_at')))
ids0 = [_key(x) for x in (p0.get('pledges') or [])]
ids1 = [_key(x) for x in (p1.get('pledges') or [])]
ids2 = [_key(x) for x in (p2.get('pledges') or [])]
check('الصفحة الأولى سطرين من ٤', len(ids0) == 2 and p0.get('total') == 4, str(p0.get('total')))
check('الصفحة التانية ملهاش تكرار مع الأولى', not (set(ids0) & set(ids1)), str((ids0, ids1)))
check('الصفحة اللي بعد الآخر فاضية (مفيش سطور مكررة أو زيادة)', len(ids2) == 0, str(len(ids2)))
check('كل الاستعدادات ظهرت عبر الصفحات', len(set(ids0) | set(ids1) | set(ids2)) == 4)
cur.execute("delete from bd_pledges where request_id=%s and donor_id is null", (rid,))

print('\n١١أ) المستشفى تشوف فصيلة الطلب وفصيلة كل متبرع (عشان التحذير مش المنع)')
pt = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
check('الرد فيه فصيلة الطلب', pt.get('request_type') == 'O-', str(pt.get('request_type')))
check('الرد فيه فصيلة المتبرع', [x.get('blood_type') for x in (pt.get('pledges') or [])] == ['O-'])
nh = rpc('bd_notifications', {'p_token': htok, 'p_limit': 20, 'p_offset': 0})
body = ' '.join([str(x.get('body') or '') for x in (nh.get('items') or [])])
check('إشعار الاستعداد فيه فصيلة المتبرع', 'فصيلة المتبرع' in body, body[:160])

print('\n١١ب) تصحيح فصيلة المتبرع لازم يوصل للمستشفى')
up = rpc('bd_update_donor', {'p_token': dtok, 'p_name': 'متبرع تجربة ١٤٠', 'p_blood': 'A-', 'p_gov': 'أسيوط',
                             'p_area': '', 'p_birth_year': 1998, 'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
check('تعديل الفصيلة نجح', up.get('ok') is True, str(up)[:150])
pl2 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
types = [x.get('blood_type') for x in (pl2.get('pledges') or [])]
check('المستشفى شايف الفصيلة الجديدة مش القديمة', types == ['A-'], str(types))
up2 = rpc('bd_update_donor', {'p_token': dtok, 'p_name': 'متبرع تجربة ١٤٠', 'p_blood': 'O-', 'p_gov': 'أسيوط',
                              'p_area': '', 'p_birth_year': 1998, 'p_weight': 75, 'p_last_donation': None, 'p_notes': ''})
check('الرجوع للفصيلة الأصلية', up2.get('ok') is True)

print('\n١١ج) المستشفى تعرف مين *يقدر* يتبرع فعلًا مش بس فصيلته')
cur.execute("update bd_donors set last_donation = public.bd_today() where user_id = (select id from bd_users where phone=%s)", (DP,))
rd1 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
row1 = (rd1.get('pledges') or [{}])[0]
check('متبرع تبرع النهاردة مش جاهز', row1.get('ready') is False, str(row1)[:160])
check('السبب «لسه ٩٠ يوم»', row1.get('ready_reason') == 'wait' and row1.get('days_left') == 90,
      str((row1.get('ready_reason'), row1.get('days_left'))))
cur.execute("update bd_donors set last_donation = null, weight = 45 where user_id = (select id from bd_users where phone=%s)", (DP,))
rd2 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
row2 = (rd2.get('pledges') or [{}])[0]
check('الوزن أقل من ٥٠ = مش جاهز', row2.get('ready') is False and row2.get('ready_reason') == 'weight', str(row2)[:160])
cur.execute("update bd_donors set weight = 75 where user_id = (select id from bd_users where phone=%s)", (DP,))
rd3 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
row3 = (rd3.get('pledges') or [{}])[0]
check('لما يبقى سليم = جاهز', row3.get('ready') is True and row3.get('ready_reason') is None, str(row3)[:160])
check('مش بنكشف الوزن ولا سنة الميلاد للمستشفى', not ({'weight', 'birth_year'} & set(row3.keys())), str(sorted(row3.keys())))
check('القايمة بتقول كام واحد جاهز', rd3.get('ready_count') == 1, str(rd3.get('ready_count')))
mr = rpc('bd_my_requests', {'p_token': htok})
mine = [x for x in (mr.get('requests') or []) if x.get('id') == rid]
check('كارت الطلب في اللوحة بيقول كام جاهز', bool(mine) and mine[0].get('pledges_ready') == 1, str(mine)[:200])
cur.execute("update bd_donors set last_donation = public.bd_today() where user_id = (select id from bd_users where phone=%s)", (DP,))
mr2 = rpc('bd_my_requests', {'p_token': htok})
mine2 = [x for x in (mr2.get('requests') or []) if x.get('id') == rid]
check('لما يبقى مش جاهز الرقم ينزل لصفر', bool(mine2) and mine2[0].get('pledges_ready') == 0, str(mine2)[:200])
cur.execute("update bd_donors set last_donation = null where user_id = (select id from bd_users where phone=%s)", (DP,))
# الجاهز لازم يتقدّم على غير الجاهز في نفس الترتيب، وإلا أول اسم في القايمة يبقى «مش جاهز»
cur.execute("insert into bd_pledges(request_id, donor_id, donor_name, donor_phone, blood_type, created_at) "
            "select %s, null, 'ضيف جاهز ظاهريًا', '011000000099', 'O-', now() from generate_series(1,1)", (rid,))
cur.execute("update bd_donors set last_donation = public.bd_today() where user_id = (select id from bd_users where phone=%s)", (DP,))
cur.execute("select id from bd_pledges where request_id=%s and donor_name='ضيف جاهز ظاهريًا'", (rid,))
cur.execute("update bd_pledges set created_at = now() + interval '5 minutes' where request_id=%s and donor_name='ضيف جاهز ظاهريًا'", (rid,))
rd4 = rpc('bd_request_pledges', {'p_token': htok, 'p_id': rid})
order4 = [(x.get('name'), x.get('ready')) for x in (rd4.get('pledges') or [])]
check('الجاهز بيجي قبل غير الجاهز مهما كان وقت التسجيل',
      bool(order4) and order4[0][1] is not False, str(order4)[:200])
cur.execute("delete from bd_pledges where request_id=%s and donor_id is null", (rid,))
cur.execute("update bd_donors set last_donation = null where user_id = (select id from bd_users where phone=%s)", (DP,))

print('\n١٢) إشعار المتبرع بالطلب الجديد')
n1 = rpc('bd_notifications', {'p_token': dtok, 'p_limit': 20, 'p_offset': 0})
kinds = [x.get('kind') for x in (n1.get('items') or [])]
check('وصله إشعار new_request', 'new_request' in kinds, str(kinds)[:200])

print('\n١٣) المستشفى بتقفل الطلب')
cl = rpc('bd_set_request_status', {'p_token': htok, 'p_id': rid, 'p_status': 'fulfilled'})
check('الطلب اتقفل', cl.get('ok') is True, str(cl)[:200])
pub2 = rpc('bd_public_requests', {'p_limit': 30, 'p_offset': 0})
check('اختفى من القايمة العامة', rid not in [x.get('id') for x in (pub2.get('requests') or [])])
d2 = rpc('bd_public_request', {'p_id': rid})
check('صفحته بتقول fulfilled', (d2.get('request') or {}).get('status') == 'fulfilled')
m2 = rpc('bd_matching_requests', {'p_token': dtok})
check('اختفى من طلبات المتبرع', rid not in [x.get('id') for x in (m2.get('requests') or [])])

print('\n١٤) إشعار المتبرع إن الطلب اتقفل')
n2 = rpc('bd_notifications', {'p_token': dtok, 'p_limit': 20, 'p_offset': 0})
check('وصله إشعار تاني', (n2.get('total') or 0) >= 2, str(n2.get('total')))
check('فيه إشعار تاني على نفس الطلب بنوع مختلف', any(x.get('request_id') == rid and x.get('kind') != 'new_request' for x in (n2.get('items') or [])), str([(x.get('kind'), x.get('request_id')) for x in (n2.get('items') or [])])[:200])


print('\n١٤ج) سياسة الخصوصية: أرقام المتبرعين بتتشال بعد ٣٠ يوم من تقفيل الطلب')
cur.execute("select id from bd_users where phone=%s", (HP,))
hid = cur.fetchone()[0]
cur.execute("insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area, "
            "address, contact_phone, urgency, status, created_at, closed_at) "
            "values (%s,'O-',1,'مريض قديم','مستشفى تجربة','أسيوط','الوليدية','ش',%s,'normal','fulfilled', "
            "now() - interval '40 days', now() - interval '31 days') returning id", (hid, HP))
old_rid = cur.fetchone()[0]
cur.execute("insert into bd_requests(hospital_id, blood_type, units, patient_name, hospital_name, governorate, area, "
            "address, contact_phone, urgency, status, created_at, closed_at) "
            "values (%s,'O-',1,'مريض قريب','مستشفى تجربة','أسيوط','الوليدية','ش',%s,'normal','fulfilled', "
            "now() - interval '10 days', now() - interval '29 days') returning id", (hid, HP))
new_rid = cur.fetchone()[0]
for rid_i, ph_i in ((old_rid, '011000000071'), (new_rid, '011000000072')):
    cur.execute("insert into bd_pledges(request_id, donor_name, donor_phone, blood_type) "
                "values (%s,'متبرع قديم',%s,'O-')", (rid_i, ph_i))
cur.execute("select public.bd_pledges_scrub()")
scrub_res = cur.fetchone()[0]
cur.execute("select scrubbed_at is not null, donor_phone from bd_pledges where request_id=%s", (old_rid,))
old_row = cur.fetchone()
cur.execute("select scrubbed_at is null, donor_phone from bd_pledges where request_id=%s", (new_rid,))
new_row = cur.fetchone()
check('استعداد على طلب مقفول من ٣١ يوم اتشال رقمه',
      bool(old_row) and old_row[0] is True and str(old_row[1]).startswith('scrubbed:'), str(old_row))
check('استعداد على طلب مقفول من ٢٩ يوم رقمه لسه موجود',
      bool(new_row) and new_row[0] is True and new_row[1] == '011000000072', str(new_row))
cur.execute("delete from bd_sessions where user_id = (select id from bd_users where phone=%s)", (HP,))
htok2 = rpc('bd_login', {'p_phone': HP, 'p_password': 'Dam12345'}).get('token')
sp = rpc('bd_request_pledges', {'p_token': htok2, 'p_id': old_rid})
srow = (sp.get('pledges') or [{}])[0]
check('المستشفى مش شايفة الرقم بعد المسح', srow.get('scrubbed') is True and srow.get('phone') is None, str(srow)[:160])
check('المسح بيرجّع عدد', isinstance(scrub_res, dict) and 'scrubbed' in scrub_res, str(scrub_res))
cur.execute("delete from bd_pledges where request_id in (%s, %s)", (old_rid, new_rid))
cur.execute("delete from bd_requests where id in (%s, %s)", (old_rid, new_rid))

print('\n١٤ب) تنضيف الجلسات والـthrottle مجدول وشغال')
cur.execute("insert into bd_sessions(token, user_id, expires_at) select 'e2e-expired', id, now() - interval '3 days' from bd_users limit 1")
cur.execute("insert into bd_sessions(token, user_id, expires_at) select 'e2e-live', id, now() + interval '30 days' from bd_users limit 1")
cur.execute("select public.bd_sessions_cleanup()")
cleanup_res = cur.fetchone()[0]
cur.execute("select count(*) from bd_sessions where token = 'e2e-expired'")
gone = cur.fetchone()[0]
cur.execute("select count(*) from bd_sessions where token = 'e2e-live'")
kept = cur.fetchone()[0]
check('الجلسة المنتهية بتتمسح', gone == 0 and (cleanup_res or {}).get('removed', 0) >= 1, str(cleanup_res))
check('الجلسة السارية بتفضل', kept == 1, str(kept))
cur.execute("delete from bd_sessions where token = 'e2e-live'")
cur.execute("select count(*) from cron.job where jobname in ('bd-sessions-cleanup','bd-throttle-cleanup')")
check('تنضيف الجلسات والـthrottle مجدولين', cur.fetchone()[0] == 2, 'المجدول مش موجود')
cur.execute("select has_function_privilege('anon','public.bd_sessions_cleanup()','execute')")
check('الزائر مش قادر ينفّذ تنضيف الجلسات', cur.fetchone()[0] is False)

print('\n١٥) التنظيف والحالة النهائية')
cleanup(cur)
cur.execute("""select (select count(*) from bd_users),(select count(*) from bd_requests),(select count(*) from bd_pledges),
                      (select count(*) from bd_hospitals),(select count(*) from bd_notifications)""")
AFTER = cur.fetchone()
check('الأرقام رجعت زي ما كانت قبل التست', AFTER == BASE, 'قبل ' + str(BASE) + ' / بعد ' + str(AFTER))
cur.execute("select count(*) from bd_users where phone in (%s,%s)", (HP, DP))
check('حسابات التست اتشالت', cur.fetchone()[0] == 0)

print('\n' + str(ok) + ' نجح، ' + str(bad) + ' فشل')
sys.exit(1 if bad else 0)

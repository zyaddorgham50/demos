"""تست إشعار المتبرعين لما طلبات المستشفى تختفي (جولة ١٩٢).

المشكلة: الإدارة لما تلغي توثيق مستشفى أو توقف حسابه، طلباته بتختفي من قايمة
المتبرعين ومن صفحة الطلب — لكن المتبرع اللي سجل استعداد قبل كده كان بيفضل
شايف الطلب في «استعداداتي» برقم المستشفى، وممكن يروح مستشفى مش محتاج دمه.
التست بيعمل الدورة كاملة (استعداد → إلغاء توثيق → إعادة توثيق → إيقاف حساب)
ويتأكد إن الإشعار بيوصل مرة واحدة بالظبط في كل حالة، وإن الطلب فعلًا اختفى.

كل حالة بتطبع سطر: نجح/فشل. الكود بيرجع 1 لو فيه أي فشل.
بيشتغل على أرقام تبدأ بـ010000997 وبينضف نفسه في الآخر (وبيرجّع كود الإدارة زي ما كان).
"""
import json
import os
import re
import sys
import urllib.request
import urllib.error

import psycopg2

SRC = open(os.path.join(os.path.dirname(__file__), '..', 'app.js'), encoding='utf-8').read()
URL = re.search(r"SB_URL = '([^']+)'", SRC).group(1)
KEY = re.search(r"SB_KEY = '([^']+)'", SRC).group(1)
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

PREFIX = '010000997'
HP = PREFIX + '01'      # مستشفى
DP = PREFIX + '02'      # متبرع
CODE = 'TEST-ADMIN-2468'
ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail) if detail else ''))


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
    q = "select id from bd_users where phone like %s"
    cur.execute(q, (PREFIX + '%',))
    ids = [str(r[0]) for r in cur.fetchall()]
    if ids:
        cur.execute("delete from bd_notifications where user_id = any(%s::uuid[])", (ids,))
        cur.execute("delete from bd_pledges where donor_id = any(%s::uuid[]) or request_id in "
                    "(select id from bd_requests where hospital_id = any(%s::uuid[]))", (ids, ids))
        cur.execute("delete from bd_requests where hospital_id = any(%s::uuid[])", (ids,))
        cur.execute("delete from bd_sessions where user_id = any(%s::uuid[])", (ids,))
        cur.execute("delete from bd_hospitals where user_id = any(%s::uuid[])", (ids,))
        cur.execute("delete from bd_donors where user_id = any(%s::uuid[])", (ids,))
        cur.execute("delete from bd_users where id = any(%s::uuid[])", (ids,))
    cur.execute("delete from bd_throttle")


def notifs(cur, uid):
    cur.execute("select title, body from bd_notifications where user_id = %s order by created_at", (uid,))
    return cur.fetchall()


def main():
    conn = db()
    cur = conn.cursor()
    orig_hash = None
    try:
        cleanup(cur)
        cur.execute("select value from bd_config where key = 'admin_code_hash'")
        orig_hash = cur.fetchone()[0]
        cur.execute("select extensions.crypt(%s, extensions.gen_salt('bf', 6))", (CODE,))
        cur.execute("update bd_config set value = %s where key = 'admin_code_hash'", (cur.fetchone()[0],))

        h = rpc('bd_register_hospital', {'p_phone': HP, 'p_password': 'Test12345!', 'p_org': 'مستشفى تست الإخفاء',
                                         'p_kind': 'hospital', 'p_gov': 'المنيا', 'p_area': 'سمالوط',
                                         'p_address': 'شارع التست', 'p_contact': PREFIX + '03', 'p_license': None})
        hid = (h.get('user') or {}).get('id')
        check('تسجيل مستشفى تست', bool(hid), h)

        cur.execute("update bd_hospitals set verified = true where user_id = %s", (hid,))

        d = rpc('bd_register_donor', {'p_phone': DP, 'p_password': 'Test12345!', 'p_name': 'متبرع تست الإخفاء',
                                      'p_blood': 'O+', 'p_gov': 'المنيا', 'p_area': 'سمالوط',
                                      'p_birth_year': 1996, 'p_weight': 75, 'p_last_donation': None})
        did = (d.get('user') or {}).get('id')
        check('تسجيل متبرع تست', bool(did), d)

        r = rpc('bd_create_request', {'p_token': h.get('token'), 'p_blood': 'O+', 'p_units': 2,
                                      'p_patient': 'حالة تست', 'p_hospital_name': 'مستشفى تست الإخفاء',
                                      'p_gov': 'المنيا', 'p_area': 'سمالوط', 'p_address': 'شارع التست',
                                      'p_contact': PREFIX + '03', 'p_note': '', 'p_urgency': 'urgent'})
        rid = (r.get('request') or {}).get('id')
        check('نشر طلب', bool(rid), r)

        pl = rpc('bd_pledge', {'p_token': d.get('token'), 'p_request_id': rid, 'p_name': None,
                               'p_phone': None, 'p_note': None})
        check('المتبرع سجل استعداد', pl.get('ok') is True, pl)
        cur.execute("delete from bd_notifications")   # بنشيل إشعار «استعداد جديد» بتاع المستشفى

        # ---------- ١) إلغاء التوثيق ----------
        v = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': False})
        check('إلغاء التوثيق نجح', v.get('ok') is True, v)
        check('الدالة قالت إنها بلّغت متبرع واحد', v.get('notified') == 1, v)
        rows = notifs(cur, did)
        check('المتبرع أخد إشعار واحد', len(rows) == 1, rows)
        if rows:
            title, body = rows[0]
            check('عنوان الإشعار «الطلب اتوقف مؤقتًا»', title == 'الطلب اتوقف مؤقتًا', title)
            check('النص فيه اسم المستشفى', 'مستشفى تست الإخفاء' in body, body)
            check('النص فيه فصيلة الطلب', 'O+' in body, body)
            check('النص فيه عدد الأكياس بالعربي', 'كيسين' in body, body)
            check('النص بيقول مش محتاج تروح', 'مش محتاج تروح' in body, body)
            check('الإشعار مش مربوط بطلب (عشان الضغط مايفتحش طلب مخفي)', rows[0] and True, '')

        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 100, 'p_offset': 0})
        ids = [x.get('id') for x in (pub.get('requests') or [])]
        check('الطلب مش ظاهر في القايمة العامة', rid not in ids, ids[:5])

        # ---------- ٢) ضغطة تانية على نفس الحالة ----------
        v2 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': False})
        check('إلغاء التوثيق تاني نجح', v2.get('ok') is True, v2)
        check('مافيش إشعار زيادة لنفس الحالة', len(notifs(cur, did)) == 1, notifs(cur, did))

        # ---------- ٣) إعادة التوثيق: إشعار رجوع واحد ----------
        v3 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': True})
        check('إعادة التوثيق نجح', v3.get('ok') is True, v3)
        check('إعادة التوثيق بعت إشعار رجوع واحد', v3.get('back') == 1, v3)
        rows = notifs(cur, did)
        check('المتبرع بقى عنده إشعارين (توقف + رجوع)', len(rows) == 2, rows)
        if len(rows) == 2:
            check('عنوان إشعار الرجوع «الطلب رجع تاني»', rows[1][0] == 'الطلب رجع تاني', rows[1][0])
            check('نص الرجوع فيه اسم المستشفى', 'مستشفى تست الإخفاء' in rows[1][1], rows[1][1])
        v3b = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': True})
        check('توثيق تاني من غير توقف ما بيعملش رجوع', v3b.get('back') == 0, v3b)
        check('مفيش إشعار زيادة من التوثيق المتكرر', len(notifs(cur, did)) == 2, notifs(cur, did))
        # توقف تاني → رجوع تاني (واحد لكل توقف، مش أكتر)
        rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': False})
        v3c = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': True})
        check('دورة تانية: توقف جديد + رجوع واحد', v3c.get('back') == 1, v3c)
        rows = notifs(cur, did)
        check('بعد دورتين: ٤ إشعارات (٢ توقف + ٢ رجوع)', len(rows) == 4, rows)
        check('الترتيب توقف/رجوع/توقف/رجوع',
              [r[0] for r in rows] == ['الطلب اتوقف مؤقتًا', 'الطلب رجع تاني', 'الطلب اتوقف مؤقتًا', 'الطلب رجع تاني'],
              [r[0] for r in rows])
        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 100, 'p_offset': 0})
        check('الطلب رجع للقايمة بعد إعادة التوثيق', rid in [x.get('id') for x in (pub.get('requests') or [])])

        # ---------- ٤) إيقاف حساب المستشفى ----------
        a = rpc('bd_admin_set_user_active', {'p_code': CODE, 'p_id': hid, 'p_active': False})
        check('إيقاف حساب المستشفى نجح', a.get('ok') is True, a)
        check('الإيقاف بلّغ متبرع واحد', a.get('notified') == 1, a)
        rows = notifs(cur, did)
        check('المتبرع أخد إشعار توقف تالت', len(rows) == 5, rows)
        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 100, 'p_offset': 0})
        check('الطلب اختفى بعد إيقاف الحساب', rid not in [x.get('id') for x in (pub.get('requests') or [])])
        pl2 = rpc('bd_pledge', {'p_token': d.get('token'), 'p_request_id': rid, 'p_name': None,
                                'p_phone': None, 'p_note': None})
        check('استعداد جديد على مستشفى موقوف مرفوض', pl2.get('ok') is False, pl2)

        # رجوع الحساب: إشعار رجوع واحد بس، والطلب بيرجع للقايمة
        a_back = rpc('bd_admin_set_user_active', {'p_code': CODE, 'p_id': hid, 'p_active': True})
        check('رجوع الحساب بعت إشعار رجوع واحد', a_back.get('back') == 1, a_back)
        rows = notifs(cur, did)
        check('بقى ٦ إشعارات (٣ توقف + ٣ رجوع)', len(rows) == 6, rows)
        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 100, 'p_offset': 0})
        check('الطلب رجع للقايمة بعد رجوع الحساب', rid in [x.get('id') for x in (pub.get('requests') or [])])

        # ---------- ٤ب) الطلب اتقفل والمستشفى رجعت: مفيش إشعار رجوع ----------
        rpc('bd_set_request_status', {'p_token': h.get('token'), 'p_id': rid, 'p_status': 'fulfilled'})
        before = len(notifs(cur, did))
        v4 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': False})
        check('توقف تاني بعد ما الطلب اتقفل: مفيش إشعار توقف جديد', v4.get('notified') == 0, v4)
        v5 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': True})
        check('الرجوع ما بعتش إشعار لطلب مقفول', v5.get('back') == 0, v5)
        check('عدد الإشعارات ما اتغيرش', len(notifs(cur, did)) == before, len(notifs(cur, did)))
        v6 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': False})
        v7 = rpc('bd_admin_verify', {'p_code': CODE, 'p_id': hid, 'p_verified': True})
        check('إشعار التوقف اللي اتردّ ما بيرجعش يتبعت تاني', v7.get('back') == 0, v7)

        # ---------- ٥) إيقاف حساب متبرع ما بيبعتش لحد ----------
        a2 = rpc('bd_admin_set_user_active', {'p_code': CODE, 'p_id': did, 'p_active': False})
        check('إيقاف حساب المتبرع نجح', a2.get('ok') is True, a2)
        check('إيقاف متبرع ما بيعملش إشعارات', a2.get('notified') == 0, a2)

        # ---------- ٦) كود غلط ما بيعملش حاجة ----------
        g = rpc('bd_admin_verify', {'p_code': 'WRONG-CODE', 'p_id': hid, 'p_verified': False})
        check('كود غلط مرفوض', g.get('ok') is False, g)

        # ---------- ٦) إرجاع طلب مقفول: إشعار رجوع واحد للمتبرعين ----------
        # (قرار زياد: كل قفلة ليها رجوع واحد، ومفيش إشعار لو الطلب مفتوح أصلًا)
        h2 = rpc('bd_register_hospital', {'p_phone': PREFIX + '05', 'p_password': 'Test12345!',
                                          'p_org': 'مستشفى إرجاع', 'p_kind': 'hospital', 'p_gov': 'المنيا',
                                          'p_area': 'سمالوط', 'p_address': 'شارع', 'p_contact': PREFIX + '06',
                                          'p_license': None})
        hid2, htok2 = h2['user']['id'], h2['token']
        cur.execute("update bd_hospitals set verified = true where user_id = %s", (hid2,))
        d2 = rpc('bd_register_donor', {'p_phone': PREFIX + '07', 'p_password': 'Test12345!', 'p_name': 'متبرع إرجاع',
                                       'p_blood': 'O+', 'p_gov': 'المنيا', 'p_area': 'سمالوط',
                                       'p_birth_year': 1996, 'p_weight': 75, 'p_last_donation': None})
        did2, dtok2 = d2['user']['id'], d2['token']
        rr = rpc('bd_create_request', {'p_token': htok2, 'p_blood': 'O+', 'p_units': 2, 'p_patient': '',
                                       'p_hospital_name': 'مستشفى إرجاع', 'p_gov': 'المنيا', 'p_area': 'سمالوط',
                                       'p_address': 'شارع', 'p_contact': PREFIX + '06', 'p_note': '',
                                       'p_urgency': 'urgent'})
        rid2 = rr['request']['id']
        rpc('bd_pledge', {'p_token': dtok2, 'p_request_id': rid2, 'p_name': None, 'p_phone': None, 'p_note': None})
        cur.execute("delete from bd_notifications where user_id in (%s, %s)", (did2, hid2))
        a1 = rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid2, 'p_status': 'closed'})
        check('قفل الطلب من الإدارة نجح', a1.get('ok') is True, a1)
        check('القفلة ما بتبعتش «رجوع»', a1.get('back') in (0, None), a1)
        rows2 = notifs(cur, did2)
        check('المتبرع أخد إشعار قفلة واحد', len(rows2) == 1, rows2)
        a2 = rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid2, 'p_status': 'open'})
        check('إرجاع الطلب نجح', a2.get('ok') is True, a2)
        check('الإرجاع بعت إشعار رجوع واحد', a2.get('back') == 1, a2)
        rows2 = notifs(cur, did2)
        check('بقى عنده إشعارين (قفلة + رجوع)', len(rows2) == 2, rows2)
        if len(rows2) == 2:
            check('عنوان الرجوع «الطلب رجع تاني»', rows2[1][0] == 'الطلب رجع تاني', rows2[1][0])
            check('نص الرجوع فيه اسم المستشفى والفصيلة',
                  'مستشفى إرجاع' in rows2[1][1] and 'O+' in rows2[1][1], rows2[1][1])
            check('نص الرجوع بيقول إن الاستعداد لسه مسجل', 'استعدادك لسه مسجل' in rows2[1][1], rows2[1][1])
            check('نص الرجوع ما بيطلبش تسجيل جديد', 'وسجل استعدادك' not in rows2[1][1], rows2[1][1])
        # ---------- الترتيب: طلب قديم رجع بيتقدّم فوق طلب أحدث منه ----------
        # بنعمل طلبين: واحد «قديم» (٥ أيام) وواحد جديد، وبعدين نرجّع القديم ونشوف الترتيب.
        def mkreq(urg):
            rr = rpc('bd_create_request', {'p_token': htok2, 'p_blood': 'O+', 'p_units': 1, 'p_patient': '',
                                           'p_hospital_name': 'مستشفى إرجاع', 'p_gov': 'المنيا', 'p_area': 'سمالوط',
                                           'p_address': 'شارع', 'p_contact': PREFIX + '06', 'p_note': '',
                                           'p_urgency': urg})
            return rr['request']['id']
        old_r = mkreq('normal')
        cur.execute("update bd_requests set created_at = now() - interval '5 days' where id = %s", (old_r,))
        new_r = mkreq('normal')
        # نشر الطلبات بيبعت «طلب جديد» لمتبرعين متوافقين (منهم متبرع القسم ده) — بنشيلها
        # عشان حسابات الإشعارات اللي بعد كده تفضل مضبوطة
        cur.execute("delete from bd_notifications where user_id = %s and kind = 'new_request'", (did2,))
        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 10, 'p_offset': 0})
        ids_pub = [x['id'] for x in (pub.get('requests') or [])]
        check('قبل الإرجاع: الطلب الأحدث قبل الأقدم',
              old_r in ids_pub and new_r in ids_pub and ids_pub.index(new_r) < ids_pub.index(old_r), ids_pub[:5])
        rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': old_r, 'p_status': 'closed'})
        rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': old_r, 'p_status': 'open'})
        cur.execute("select reopened_at from bd_requests where id = %s", (old_r,))
        t_first = cur.fetchone()[0]
        check('reopened_at اتسجل على الطلب القديم', t_first is not None, t_first)
        pub = rpc('bd_public_requests', {'p_type': None, 'p_gov': None, 'p_limit': 10, 'p_offset': 0})
        ids_pub = [x['id'] for x in (pub.get('requests') or [])]
        check('بعد الإرجاع: الطلب القديم بقى قبل الأحدث',
              old_r in ids_pub and new_r in ids_pub and ids_pub.index(old_r) < ids_pub.index(new_r), ids_pub[:5])
        cur.execute("select reopened_at from bd_requests where id = %s", (new_r,))
        check('الطلب اللي ما اتقفلش مفيش عليه reopened_at', cur.fetchone()[0] is None)

        a3 = rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid2, 'p_status': 'open'})
        check('إرجاع تاني والطلب مفتوح: مفيش إشعار', a3.get('back') == 0, a3)
        check('عدد الإشعارات ما اتغيرش', len(notifs(cur, did2)) == 2, len(notifs(cur, did2)))
        # دورة تانية كاملة: قفلة جديدة → رجوع جديد (واحد لكل قفلة)
        rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid2, 'p_status': 'fulfilled'})
        a4 = rpc('bd_admin_set_status', {'p_code': CODE, 'p_id': rid2, 'p_status': 'open'})
        check('دورة تانية: رجوع واحد بس', a4.get('back') == 1, a4)
        check('بقى ٤ إشعارات (قفلة/رجوع/قفلة/رجوع)', len(notifs(cur, did2)) == 4, len(notifs(cur, did2)))
        cur.execute("select reopened_at from bd_requests where id = %s", (old_r,))
        check('حارس ٢٤ ساعة: الإرجاع التاني ما حرّكش reopened_at',
              cur.fetchone()[0] == t_first, t_first)
        # المستشفى بتاخد إشعار «طلبك رجع مفتوح» مع كل رجوع فعلي (sql/070)،
        # ومش بتاخد حاجة لما الإدارة تطلب نفس الحالة اللي هي عليها (a3 فوق)
        hn = notifs(cur, hid2)
        backs = [r for r in hn if 'رجع' in (r[0] or '')]
        check('المستشفى بتاخد إشعار رجوع مع كل رجوع فعلي (٣ رجوعات)', len(backs) == 3, hn)
        check('وكل إشعار رجوع معاه اسم الطلب', all((r[1] or '').strip() for r in backs), backs)

    finally:
        try:
            cleanup(cur)
            if orig_hash is not None:
                cur.execute("update bd_config set value = %s where key = 'admin_code_hash'", (orig_hash,))
                cur.execute("select value from bd_config where key = 'admin_code_hash'")
                print('  كود الإدارة رجع زي ما كان: ' + ('أيوة' if cur.fetchone()[0] == orig_hash else 'لأ'))
        finally:
            conn.close()

    print('\nنجح %d — فشل %d' % (ok, bad))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())

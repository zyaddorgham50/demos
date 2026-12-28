"""مرجع الداتابيز (DB.md) لازم يفضل مطابق للقاعدة (جولة ٢٣٩).

الملف dam/DB.md مولّد من القاعدة الحية، وبيكبر مع المشروع. التست ده بيفشل لو اتضاف
جدول أو دالة أو مهمة مجدولة في القاعدة ولسه مش موجودة في الملف — يعني التوثيق ما
بيتقادمش في صمت.

التشغيل: python3 tests/db_doc.py
"""
import os
import re

import psycopg2

PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()
DOC = os.path.join(os.path.dirname(__file__), '..', 'DB.md')

ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:400] if detail else ''))


doc = open(DOC, encoding='utf-8').read()

c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
c.autocommit = True
cur = c.cursor()

cur.execute("""select c.relname from pg_class c join pg_namespace n on n.oid=c.relnamespace
                where n.nspname='public' and c.relkind='r' and c.relname like 'bd\\_%' order by 1""")
tables = [r[0] for r in cur.fetchall()]
cur.execute("""select p.proname from pg_proc p where p.pronamespace='public'::regnamespace
                 and p.proname like 'bd\\_%' order by 1""")
funcs = [r[0] for r in cur.fetchall()]
cur.execute("select jobname from cron.job order by 1")
jobs = [r[0] for r in cur.fetchall()]

print('\n١) كل جداول «دم» مذكورة في DB.md')
missing_t = [t for t in tables if ('`%s`' % t) not in doc]
check('الجداول (' + str(len(tables)) + ') كلها موثقة', not missing_t, missing_t)

print('\n٢) كل دوال «دم» مذكورة في DB.md')
missing_f = [f for f in funcs if ('`%s`' % f) not in doc]
check('الدوال (' + str(len(funcs)) + ') كلها موثقة', not missing_f, missing_f)

print('\n٣) كل مهمة مجدولة مذكورة')
missing_j = [j for j in jobs if ('`%s`' % j) not in doc]
check('المهام (' + str(len(jobs)) + ') كلها موثقة', not missing_j, missing_j)

print('\n٤) الأقسام الأساسية موجودة')
for sec in ('الجداول', 'الدوال', 'المهام المجدولة', 'الاحتفاظ', 'الأمان', 'إزاي التطبيق بيكلم القاعدة'):
    check('قسم «' + sec + '» موجود', sec in doc)

print('\n٥) مفيش تعارض بين الملف والواقع في الصلاحيات')
exposed = [f for f in funcs]
cur.execute("""select p.proname, has_function_privilege('anon', p.oid, 'execute') a
                 from pg_proc p where p.pronamespace='public'::regnamespace and p.proname like 'bd\\_%'""")
wrong = []
for name, anon in cur.fetchall():
    # كل صف في جدول الدوال في الملف فيه عمود «مكشوفة للزائر» — نتأكد إن القيمة مطابقة
    m = re.search(r'\| `' + re.escape(name) + r'` \|([^\n]*)\|\s*(أيوة|lأ)\s*\|', doc)
    if m and ((m.group(2) == 'أيوة') != bool(anon)):
        wrong.append((name, m.group(2), anon))
check('عمود «مكشوفة للزائر» مطابق للقاعدة', not wrong, wrong)

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

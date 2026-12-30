"""schema.sql مطابق للداتابيز الحية؟ — جولة ٢٤٤.

سبب التست: sql/schema.sql كان بيتكتب بالإيد واتأخر عن الميجريشنز، وأي شغل مبني
عليه رجّع كود قديم مرة (جولة ٢٤٣). من هنا ورايح الملف بيتولّد بـtools/gen_schema.py،
والتست ده بيفشل لو حد نسيه.

التشغيل: python3 tests/schema_sync.py
"""
import os
import re
import subprocess
import sys

import psycopg2

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)
SCHEMA = os.path.join(ROOT, 'sql', 'schema.sql')
PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()

ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:300] if detail else ''))


text = open(SCHEMA, encoding='utf-8').read()
C = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
C.autocommit = True
cur = C.cursor()

print('\n١) التوليد الآلي مطابق للملف')
r = subprocess.run([sys.executable, os.path.join(ROOT, 'tools', 'gen_schema.py'), '--check'],
                   capture_output=True, text=True, timeout=120)
check('الملف مطابق للحالة الحية', r.returncode == 0, (r.stdout + r.stderr)[-300:])

print('\n٢) كل دالة في الداتابيز موجودة بنفس التعريف')
cur.execute("""select p.oid, p.proname, pg_get_function_identity_arguments(p.oid)
                 from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                where n.nspname='public' and p.prokind='f'
                  and (p.proname like 'bd\\_%' or p.proname in ('rls_auto_enable'))
                order by 1""")
fns = cur.fetchall()
missing = []
mismatch = []
for oid, name, args in fns:
    cur.execute('select pg_get_functiondef(%s)', (oid,))
    d = cur.fetchone()[0].rstrip()
    if d not in text:
        (mismatch if name in text else missing).append(name + '(' + args + ')')
# جولة ٣٠٣: العدد بقى لدوال «دم» (bd_) بس بعد ما اتقصر النطاق
check('عدد الدوال: %d' % len(fns), len(fns) >= 60, len(fns))
check('مفيش دالة ناقصة من الملف', not missing, ', '.join(missing[:6]))
check('مفيش دالة بتعريف قديم في الملف', not mismatch, ', '.join(mismatch[:6]))

print('\n٣) الجداول والأعمدة والفهارس')
# جولة ٣٠٣: مشروع Supabase مشترك مع تطبيقات تانية (rest_orders, pm_*, ...) —
# المقارنة بتقتصر على جداول «دم» (bd_) بدل ما تفشل بسبب جداول مشروع تاني.
cur.execute("""select table_name from information_schema.tables
                where table_schema='public' and table_type='BASE TABLE' and table_name like 'bd\\_%'
                order by 1""")
tables = [r[0] for r in cur.fetchall()]
miss_t = [t for t in tables if ('create table if not exists public.' + t + ' (') not in text]
check('كل الجداول (%d) موجودة' % len(tables), not miss_t, ', '.join(miss_t))
cur.execute("""select c.table_name, c.column_name
                  from information_schema.columns c
                  join information_schema.tables t
                    on t.table_schema=c.table_schema and t.table_name=c.table_name
                 where c.table_schema='public' and t.table_type='BASE TABLE' and c.table_name like 'bd\\_%'
                 order by 1, c.ordinal_position""")
miss_c = []
for t, col in cur.fetchall():
    m = re.search(r'create table if not exists public\.' + t + r' \((.*?)\n\);', text, re.S)
    if not m or not re.search(r'^\s+' + col + r' ', m.group(1), re.M):
        miss_c.append(t + '.' + col)
check('كل الأعمدة موجودة', not miss_c, ', '.join(miss_c[:6]))
cur.execute("select indexname from pg_indexes where schemaname='public' and tablename like 'bd\\_%' order by 1")
miss_i = [n for (n,) in cur.fetchall() if n not in text]
check('كل الفهارس موجودة', not miss_i, ', '.join(miss_i[:6]))
cur.execute("select count(*) from pg_constraint con join pg_class cl on cl.oid=con.conrelid join pg_namespace n on n.oid=cl.relnamespace where n.nspname='public' and cl.relname like 'bd\\_%'")
nc = cur.fetchone()[0]
check('عدد القيود (%d) مذكور كله' % nc, text.count('add constraint') == nc, text.count('add constraint'))

print('\n٤) الحاجات اللي الملف بيعتمد عليها')
check('الملف بيولّد من الداتابيز (تحذير في الأول)', 'متولّد آليًا' in text[:300])
miss_rls = [t for t in tables if ('alter table public.%s enable row level security;' % t) not in text]
check('RLS مذكور لكل الجداول', not miss_rls, ', '.join(miss_rls))
missing_grant = [f for f in ['bd_public_requests(text,text,integer,integer)', 'bd_pledge(text,text,text,text,text)',
                              'bd_admin_requests(text,text,integer,integer)'] if ("'%s'" % f) not in text]
check('صلاحيات النداء مذكورة', not missing_grant, ', '.join(missing_grant))
check('الدوال الداخلية مقفولة', 'revoke execute on all functions in schema public' in text)
check('مفيش بلوك نسخة قديمة (bd_norm_ar موجود)', 'bd_norm_ar' in text)

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

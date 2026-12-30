"""يولّد sql/schema.sql من الداتابيز الحية.

سبب الوجود: sql/schema.sql كان بيتكتب بالإيد واتأخر عن الميجريشنز، وأي شغل
مبني عليه بيرجّع كود قديم. من هنا ورايح الملف بيتولّد من الداتابيز نفسها،
وtests/schema_sync.py بيتأكد إنه مطابق للحالة الحية.

التشغيل: python3 tools/gen_schema.py [--out sql/schema.sql] [--check]
  --check  يقارن الملف الموجود باللي المفروض يتولّد، ويرجع كود ١ لو مختلف.
"""
import argparse
import os
import sys

import psycopg2

PW_FILE = os.environ.get('DAM_DB_PW_FILE',
                         '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')
DSN = dict(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
           user='postgres.kibpwrwjhmvtuyecuwur', connect_timeout=20)

# الدوال اللي التطبيق بينداها من بره — الباقي داخلي ومقفول
EXPOSED = [
    'bd_login(text,text)', 'bd_logout(text)', 'bd_me_json(text)', 'bd_change_password(text,text,text)',
    'bd_register_donor(text,text,text,text,text,text,integer,integer,date,text)',
    'bd_register_hospital(text,text,text,text,text,text,text,text,text)',
    'bd_update_donor(text,text,text,text,text,integer,integer,date,text)',
    'bd_update_hospital(text,text,text,text,text,text,text,text)',
    'bd_public_requests(text,text,integer,integer)', 'bd_public_request(text)', 'bd_stats()',
    'bd_matching_requests(text)', 'bd_pledge(text,text,text,text,text)', 'bd_unpledge(text,text)',
    'bd_my_pledges(text,integer)', 'bd_my_requests(text,integer,integer,text)',
    'bd_create_request(text,text,integer,text,text,text,text,text,text,text,text,text)',
    'bd_set_request_status(text,text,text)', 'bd_request_pledges(text,text,integer)',
    'bd_notifications(text,integer,integer)', 'bd_notifications_read(text,text)',
    'bd_admin_login(text)', 'bd_admin_stats(text)', 'bd_admin_hospitals(text,text,integer,integer)',
    'bd_admin_donors(text,text,integer,integer)', 'bd_admin_requests(text,text,integer,integer)',
    'bd_admin_verify(text,text,boolean)', 'bd_admin_set_status(text,text,text)',
    'bd_admin_set_user_active(text,text,boolean)', 'bd_admin_delete_user(text,text)',
    'bd_admin_delete_request(text,text)',
]

HEADER = """-- schema.sql — مرجع الداتابيز الكامل، **متولّد آليًا**.
-- متعدّلوش بالإيد: أي تعديل بيتكتب في ملف ميجريشن جديد في نفس المجلد،
-- وبعدين: python3 tools/gen_schema.py
-- ويتأكد إنه مطابق بـ: python3 tests/schema_sync.py
--
-- فيه: الجداول والأعمدة، القيود، الفهارس، تشغيل RLS، كل الدوال بتعريفها
-- الحالي من الداتابيز، وصلاحيات النداء (المفتوح للزائر والمقفول).

set check_function_bodies = off;

"""


def connect():
    pw = open(PW_FILE).read().strip()
    c = psycopg2.connect(password=pw, **DSN)
    c.autocommit = True
    return c


def build(cur):
    out = [HEADER]

    # ---------- الجداول ----------
    # جولة ٣٠٣: مشروع Supabase مشترك مع تطبيقات تانية (rest_orders/pm_*/...) — الملف
    # بيوثّق جداول «دم» بس (bd_)، عشان مايتلوّثش بجداول مشروع تاني.
    cur.execute("""select table_name from information_schema.tables
                   where table_schema='public' and table_type='BASE TABLE'
                     and table_name like 'bd\\_%' order by 1""")
    tables = [r[0] for r in cur.fetchall()]
    out.append('-- ===================== الجداول =====================\n')
    for t in tables:
        cur.execute("""select column_name, data_type, udt_name, character_maximum_length,
                              is_nullable, column_default
                         from information_schema.columns
                        where table_schema='public' and table_name=%s order by ordinal_position""", (t,))
        cols = cur.fetchall()
        lines = []
        for name, dtype, udt, charlen, nullable, default in cols:
            if dtype == 'USER-DEFINED':
                typ = udt
            elif dtype == 'ARRAY':
                typ = udt[1:] + '[]'
            elif dtype == 'character varying' and charlen:
                typ = 'varchar(%s)' % charlen
            elif dtype == 'timestamp with time zone':
                typ = 'timestamptz'
            elif dtype == 'timestamp without time zone':
                typ = 'timestamp'
            elif dtype == 'double precision':
                typ = 'double precision'
            elif dtype == 'numeric':
                cur.execute("""select numeric_precision, numeric_scale from information_schema.columns
                                where table_schema='public' and table_name=%s and column_name=%s""", (t, name))
                p, s = cur.fetchone()
                typ = 'numeric(%s,%s)' % (p, s) if p else 'numeric'
            elif dtype == 'bigint':
                typ = 'bigint'
            else:
                typ = dtype
            piece = '  %s %s' % (name, typ)
            if default:
                piece += ' default ' + default
            if nullable == 'NO':
                piece += ' not null'
            lines.append(piece)
        out.append('create table if not exists public.%s (\n%s\n);\n' % (t, ',\n'.join(lines)))

    # ---------- القيود ----------
    out.append('\n-- ===================== القيود =====================\n')
    cur.execute("""
        select cl.relname, con.conname, pg_get_constraintdef(con.oid)
          from pg_constraint con
          join pg_class cl on cl.oid = con.conrelid
          join pg_namespace n on n.oid = cl.relnamespace
         where n.nspname = 'public' and con.contype in ('p','u','f','c')
           and cl.relname like 'bd\\_%'
         order by case con.contype when 'p' then 0 when 'u' then 1 when 'f' then 2 else 3 end,
                  cl.relname, con.conname""")
    for tbl, name, definition in cur.fetchall():
        out.append("""do $$ begin
  if not exists (select 1 from pg_constraint where conname = '%s' and conrelid = 'public.%s'::regclass) then
    alter table public.%s add constraint %s %s;
  end if;
end $$;
""" % (name, tbl, tbl, name, definition))

    # ---------- الفهارس ----------
    out.append('\n-- ===================== الفهارس =====================\n')
    cur.execute("""select indexdef from pg_indexes where schemaname='public' and tablename like 'bd\\_%'
                    and indexname not in (select conname from pg_constraint con
                                           join pg_class cl on cl.oid=con.conrelid
                                           join pg_namespace n on n.oid=cl.relnamespace
                                          where n.nspname='public')
                    order by indexname""")
    for (d,) in cur.fetchall():
        out.append(d.replace('CREATE INDEX ', 'CREATE INDEX IF NOT EXISTS ')
                    .replace('CREATE UNIQUE INDEX ', 'CREATE UNIQUE INDEX IF NOT EXISTS ') + ';\n')

    # ---------- RLS ----------
    out.append('\n-- ===================== RLS =====================\n')
    out.append('-- كل الجداول مقفولة: مفيش سياسات، والوصول كله عن طريق الدوال (SECURITY DEFINER).\n')
    for t in tables:
        out.append('alter table public.%s enable row level security;\n' % t)

    # ---------- الدوال ----------
    out.append('\n-- ===================== الدوال =====================\n')
    cur.execute("""select p.oid, p.proname, pg_get_function_identity_arguments(p.oid)
                     from pg_proc p join pg_namespace n on n.oid = p.pronamespace
                    where n.nspname='public' and p.prokind='f'
                      and (p.proname like 'bd\\_%' or p.proname in ('rls_auto_enable'))
                    order by p.proname, 3""")
    funcs = cur.fetchall()
    for oid, name, args in funcs:
        cur.execute('select pg_get_functiondef(%s)', (oid,))
        out.append(cur.fetchone()[0].rstrip() + ';\n')

    # ---------- الصلاحيات ----------
    out.append('\n-- ===================== الصلاحيات =====================\n')
    out.append('alter default privileges for role postgres in schema public revoke execute on functions from public;\n')
    out.append('revoke execute on all functions in schema public from public, anon, authenticated;\n')
    out.append('grant execute on all functions in schema public to service_role;\n')
    out.append('do $$\ndeclare f text;\nbegin\n  foreach f in array array[\n')
    out.append(',\n'.join("    '%s'" % f for f in EXPOSED))
    out.append('\n  ] loop\n    execute format(\'grant execute on function public.%s to anon, authenticated\', f);\n  end loop;\nend $$;\n')
    return ''.join(out), len(tables), len(funcs)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--out', default=os.path.join(os.path.dirname(__file__), '..', 'sql', 'schema.sql'))
    ap.add_argument('--check', action='store_true')
    a = ap.parse_args()
    cur = connect().cursor()
    text, nt, nf = build(cur)
    path = os.path.abspath(a.out)
    if a.check:
        current = open(path, encoding='utf-8').read() if os.path.exists(path) else ''
        if current != text:
            print('schema.sql متأخر عن الداتابيز — شغّل: python3 tools/gen_schema.py')
            return 1
        print('schema.sql مطابق: %d جدول · %d دالة' % (nt, nf))
        return 0
    open(path, 'w', encoding='utf-8').write(text)
    print('اتكتب %s — %d جدول · %d دالة · %d سطر' % (path, nt, nf, text.count('\n')))
    return 0


if __name__ == '__main__':
    sys.exit(main())

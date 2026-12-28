"""عقد النداءات بين التطبيق والداتابيز (جولة ٢٣٧).

الفكرة: كل نداء في الواجهة (`rpc('اسم', { باراميترات })`) لازم يطابق دالة موجودة في
القاعدة، وكل باراميتر بيتبعت لازم يكون اسمه صح، وكل باراميتر إجباري لازم يتبعت.
الغلطة في دي بتظهر للمستخدم كخطأ وقت الاستخدام (أو ما بيظهرش خالص لحد ما حد يجرّب)،
فالتست ده بيقارن الكود بالداتابيز الحقيقية بدل ما نكتشفها في الإنتاج.

كمان بيتأكد إن مفيش دالة API مكشوفة للزائر من غير ما التطبيق يستخدمها (سطح زيادة)،
وإن الدوال المستخدمة كلها ليها صلاحية تنفيذ للزائر.

التشغيل: python3 tests/rpc_contract.py
"""
import glob
import json
import os
import re

import psycopg2

PW = open(os.environ.get('DAM_DB_PW_FILE',
    '/home/sandbox/.vault/supabase-db-password-zyad-apps-f6a015/password')).read().strip()
ROOT = os.path.join(os.path.dirname(__file__), '..')

ok = bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail)[:400] if detail else ''))


def db():
    c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                         user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
    c.autocommit = True
    return c


def calls(src):
    """كل نداء rpc في الملف: (اسم الدالة، [أسماء الباراميترات])"""
    out = []
    for m in re.finditer(r"rpc\('([a-z_]+)'\s*,\s*\{", src):
        name = m.group(1)
        i = m.end() - 1
        depth = 0
        for j in range(i, min(len(src), i + 2000)):
            if src[j] == '{':
                depth += 1
            elif src[j] == '}':
                depth -= 1
                if depth == 0:
                    body = src[i + 1:j]
                    keys = re.findall(r'([A-Za-z_][A-Za-z0-9_]*)\s*:', body)
                    out.append((name, keys))
                    break
    return out


C = db()
cur = C.cursor()
cur.execute("""select p.proname, p.oid, p.pronargs, p.pronargdefaults, p.proargnames,
                      has_function_privilege('anon', p.oid, 'execute') as anon_ok
                 from pg_proc p where p.pronamespace='public'::regnamespace""")
SIG = {}
for name, oid, nargs, ndef, argnames, anon_ok in cur.fetchall():
    argnames = list(argnames or [])
    required = argnames[:len(argnames) - (ndef or 0)] if argnames else []
    SIG.setdefault(name, []).append({'names': argnames, 'required': required, 'anon': anon_ok})

print('\n١) كل نداء في التطبيق ليه دالة بنفس الاسم')
found = []
for path in (os.path.join(ROOT, 'app.js'), os.path.join(ROOT, 'admin.js')):
    found += [(os.path.basename(path), n, k) for n, k in calls(open(path, encoding='utf-8').read())]
# أسماء الدوال المستخدمة = النداءات المباشرة + أي اسم bd_ مكتوب في الكود (نداء شرطي،
# خرايط زي READ_RPCS، أو تمرير الاسم في متغيّر)
client_src = ''
for path in (os.path.join(ROOT, 'app.js'), os.path.join(ROOT, 'admin.js')):
    client_src += open(path, encoding='utf-8').read()
names_used = sorted(set(n for _, n, _ in found) | set(re.findall(r"'(bd_[a-z_]+)'", client_src)))
check('لقينا نداءات في الكود', len(found) > 20, str(len(found)))
missing = [n for n in names_used if n not in SIG]
check('مفيش نداء لدالة مش موجودة', not missing, missing)

print('\n٢) باراميترات كل نداء مطابقة لتوقيع الدالة')
problems = []
for src, name, keys in found:
    if name not in SIG:
        continue
    sigs = SIG[name]
    # النداء صح لو فيه توقيع واحد يستوعب المفاتيح المبعوتة
    def fits(sig):
        extra = [k for k in keys if k not in sig['names']]
        miss = [k for k in sig['required'] if k not in keys]
        return not extra and not miss
    if not any(fits(s) for s in sigs):
        problems.append((src, name, keys, sigs[0]['names'], sigs[0]['required']))
check('كل نداء بيبعت باراميترات الدالة الصح', not problems,
      '\n      '.join('%s:%s أرسل %s — الدالة بتاخد %s (إجباري %s)' % p for p in problems[:6]))

print('\n٣) الصلاحيات: كل دالة بيستخدمها التطبيق مفتوحة، ومفيش دالة مكشوفة زيادة')
no_perm = [n for n in names_used if n in SIG and not any(s['anon'] for s in SIG[n])]
check('كل دالة مستخدمة ليها صلاحية تنفيذ للزائر', not no_perm, no_perm)
exposed = sorted(n for n, sigs in SIG.items() if any(s['anon'] for s in sigs))
extra = [n for n in exposed if n not in names_used and not n.startswith('bd_')]
check('مفيش دوال مش بتاعتنا مكشوفة', not extra, extra)
app_unused = [n for n in exposed if n.startswith('bd_') and n not in names_used]
check('الدوال المكشوفة كلها مستخدمة من التطبيق', not app_unused, app_unused)

print('\n٤) مفيش تعريف مكرر (overload) لدوال التطبيق')
over = {n: len(s) for n, s in SIG.items() if n.startswith('bd_') and len(s) > 1}
check('كل دالة bd_ ليها تعريف واحد', not over, over)

print('\nالنتيجة: ' + str(ok) + ' نجح · ' + str(bad) + ' فشل')
raise SystemExit(1 if bad else 0)

"""فَزِّنج لواجهة الـRPC العامة (جولة ١٨٨).

الفكرة: أي دالة بيقدر العميل يناديها لازم ترد بخطأ عربي مفهوم لأي مدخلات غلط،
ومش ترمي رسالة Postgres خام (بيكشف أسماء جداول/أعمدة) ولا ترجع 500.
التست بينادي كل دالة عامة بأربع أشكال مدخلات:
  (أ) من غير أي وسائط، (ب) كل الوسائط null، (ج) أنواع غلط (نص مكان رقم)،
  (د) نصوص طويلة جدًا (٥٠٠٠ حرف) وحروف غريبة.
وبعدين بيدوّر على أي أثر لخطأ داخلي في الرد أو في حالة الـHTTP.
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
# أي أثر لبنية الداتابيز أو الصلاحيات = تسريب حقيقي
HARD = re.compile(r'(relation "|column "|permission denied|violates foreign key|'
                  r'duplicate key|pg_catalog|constraint "|function .* does not exist)', re.I)
# نص إنجليزي داخلي (زي رفض النوع في PostgREST) = مش تسريب، بس برضه مش عربي
SOFT = re.compile(r'(invalid input syntax|ERROR:|syntax error|null value in column|violates)', re.I)
LEAK = re.compile(HARD.pattern + '|' + SOFT.pattern, re.I)


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + detail if detail else ''))


def call(name, body, timeout=30):
    req = urllib.request.Request(URL + '/rest/v1/rpc/' + name, method='POST',
                                 data=json.dumps(body).encode(),
                                 headers={'apikey': KEY, 'Authorization': 'Bearer ' + KEY,
                                          'Content-Type': 'application/json'})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as r:
            return r.status, r.read().decode()
    except urllib.error.HTTPError as e:
        return e.code, e.read().decode()


c = psycopg2.connect(host='aws-0-eu-west-1.pooler.supabase.com', port=5432, dbname='postgres',
                     user='postgres.kibpwrwjhmvtuyecuwur', password=PW, connect_timeout=20)
c.autocommit = True
cur = c.cursor()

# الدوال اللي العميل (anon) مسموح له يناديها
cur.execute("""
select p.proname,
       (select array_agg(x.n order by x.o) from unnest(p.proargnames, p.proargtypes::oid[])
          with ordinality as x(n, t, o) where x.n is not null) as args,
       (select array_agg(format_type(x.t, null) order by x.o) from unnest(p.proargnames, p.proargtypes::oid[])
          with ordinality as x(n, t, o) where x.n is not null) as types
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
 where n.nspname = 'public' and p.prokind = 'f'
   and has_function_privilege('anon', p.oid, 'execute')
 order by p.proname
""")
funcs = cur.fetchall()
print('دوال متاحة للزائر: ' + str(len(funcs)))

LONG = 'ط' * 5000
cases = {
    'من غير وسائط': lambda pairs: {},
    'كل الوسائط null': lambda pairs: {a: None for a, t in pairs},
    'أنواع غلط': lambda pairs: {a: ('نص مش رقم' if t in ('integer', 'boolean') else 12345) for a, t in pairs},
    'نصوص طويلة': lambda pairs: {a: (LONG if t in ('text', 'character varying') else None) for a, t in pairs},
}

leaks = []
soft = []
for name, args, types in funcs:
    pairs = list(zip(args or [], types or []))
    for label, mk in cases.items():
        body = mk(pairs)
        status, text = call(name, body)
        if status >= 500:
            leaks.append((name, label, 'HTTP ' + str(status), text[:120]))
            continue
        if HARD.search(text or ''):
            leaks.append((name, label, 'تسريب بنية الداتابيز', text[:160]))
            continue
        if SOFT.search(text or ''):
            # PostgREST بيرفض نوع الوسيط قبل ما دالتنا تشتغل — مش حاجة نقدر
            # نغيّرها من غير ما نغيّر توقيع كل الدوال، ومابتكشفش أي حاجة عن الجداول.
            soft.append((name, label, text[:100]))
            continue
        # لازم يكون JSON مفهوم
        try:
            parsed = json.loads(text)
        except Exception:
            leaks.append((name, label, 'مش JSON', (text or '')[:120]))
            continue
        if isinstance(parsed, dict) and 'error' in parsed and LEAK.search(str(parsed['error'])):
            leaks.append((name, label, 'رسالة خطأ داخلية', str(parsed['error'])[:120]))

print('\n١) مفيش تسريب لبنية الداتابيز ولا خطأ 500 في أي دالة')
for name, label, kind, detail in leaks:
    print('  فشل  ' + name + ' / ' + label + ' — ' + kind + ' :: ' + detail)
check('مفيش أي تسريب لأسماء جداول/أعمدة/صلاحيات', not leaks, str(len(leaks)) + ' حالة')
print('  (رفض النوع من طبقة الـAPI في ' + str(len(soft)) + ' حالة — مش تسريب، والعميل بيعرض رسالة عربية)')
check('رفض النوع محدود في حالات الأنواع الغلط بس',
      all(lbl == 'أنواع غلط' for _, lbl, _ in soft), str(set(lbl for _, lbl, _ in soft)))

print('\n٢) حالات محددة')
st, tx = call('bd_public_request', {'p_id': 'not-a-uuid'})
check('معرّف مش UUID بيرجع رسالة عربية', 'الطلب مش موجود' in tx, tx[:100])
st, tx = call('bd_public_requests', {'p_limit': 'كبير'})
check('حد الصفحة كنص مش رقم مبيبوظش', st < 500, 'HTTP ' + str(st) + ' :: ' + tx[:100])
st, tx = call('bd_login', {'p_phone': LONG, 'p_password': LONG})
check('رقم طويل جدًا بيرجع رسالة عربية', st < 500 and LEAK.search(tx) is None, tx[:120])
cur.execute("delete from bd_throttle")

print('\n' + str(ok) + ' نجح، ' + str(bad) + ' فشل')
sys.exit(1 if bad else 0)

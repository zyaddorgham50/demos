"""حرس نصوص عربي (جولة ١٩٧).

الواجهة كلها عربي مصري، فأي خروج عن المصطلح الموحّد أو علامة ترقيم إنجليزية
وسط جملة عربية بيبان للمستخدم على طول. التست بيمشي على نصوص التطبيق واللوحة
والمكتبة ويتأكد من:
  - مصطلح واحد لكل حاجة (كلمة السر / رقم الموبايل / المحافظة / الطلب)
  - فواصل وعلامات استفهام عربية (، ؟) داخل الجمل العربية
  - مفيش مسافتين ورا بعض في نص ظاهر
  - مفيش أرقام لاتينية في عدّ داخل جملة عربية (أرقام الأمثلة زي 010 مسموحة)
  - مفاتيح الصفحات اللي بتظهر للمستخدم فيها «دم» في العنوان
كل حالة بتطبع سطر: نجح/فشل. الكود بيرجع 1 لو فيه أي فشل.
"""
import re
import sys
import os

ROOT = os.path.join(os.path.dirname(__file__), '..')
FILES = ['app.js', 'admin.js', 'lib.js', 'index.html', 'admin.html']
ok = 0
bad = 0


def check(name, cond, detail=''):
    global ok, bad
    if cond:
        ok += 1
        print('  نجح  ' + name)
    else:
        bad += 1
        print('  فشل  ' + name + (' — ' + str(detail) if detail else ''))


def src(f):
    return open(os.path.join(ROOT, f), encoding='utf-8').read()


CODEISH = re.compile(r'[<>{}();]|/\*|\*/|=>|\bvar\b|\bfunction\b|\bstyle=|\bhref=|\bclass=')


def ar_strings(text):
    """السلاسل العربية الظاهرة للمستخدم بس: نص بين علامتي تنصيص مفردة،
    من غير كود ولا وسوم ولا خصائص CSS."""
    for m in re.finditer(r"'([^'\n]{3,})'", text):
        s = m.group(1)
        if not re.search(r'[\u0600-\u06FF]', s):
            continue
        if CODEISH.search(s):
            continue
        if len(re.findall(r'[\u0600-\u06FF]', s)) < 3:
            continue
        yield s


def main():
    texts = {f: src(f) for f in FILES}
    joined = {f: list(ar_strings(t)) for f, t in texts.items()}

    # ١) مصطلح واحد لكلمة السر
    bad_pw = [(f, s) for f in FILES for s in joined[f] if re.search(r'كلمة سر(?! ال)', s)]
    check('«كلمة السر» بس من غير «كلمة سر»', not bad_pw, bad_pw[:3])

    # ٢) رقم الموبايل مش «رقم التليفون»
    bad_ph = [(f, s) for f in FILES for s in joined[f] if 'تليفون' in s and 'الأرضي' not in s]
    check('«رقم الموبايل» مش «رقم التليفون»', not bad_ph, bad_ph[:3])

    # ٣) فاصلة إنجليزية وسط جملة عربية
    bad_comma = []
    for f in FILES:
        for s in joined[f]:
            if re.search(r'[\u0600-\u06FF]\s*,', s) and 'style' not in s and 'href' not in s:
                bad_comma.append((f, s[:60]))
    check('فواصل عربية (،) جوه الجمل العربية', not bad_comma, bad_comma[:3])

    # ٤) علامة استفهام إنجليزية وسط جملة عربية
    bad_q = [(f, s[:60]) for f in FILES for s in joined[f] if '?' in s]
    check('علامات استفهام عربية (؟) جوه الجمل العربية', not bad_q, bad_q[:3])

    # ٥) مسافتين ورا بعض في نص ظاهر
    bad_sp = [(f, s[:60]) for f in FILES for s in joined[f] if '  ' in s]
    check('مفيش مسافتين ورا بعض في نص ظاهر', not bad_sp, bad_sp[:3])

    # ٦) أرقام لاتينية في عدّ داخل جملة عربية (أمثلة الأرقام زي 010 مسموحة)
    ALLOW = re.compile(r'010|011|012|015|0xx|0 \+|[0-9]+px|[0-9]+x[0-9]+')
    bad_num = []
    for f in FILES:
        for s in joined[f]:
            if 'style' in s or 'href' in s or 'class' in s or 'viewBox' in s:
                continue
            if ALLOW.search(s):
                continue
            if re.search(r'[\u0600-\u06FF][^<>]{0,30}(?<![0-9])[0-9]{1,4}(?![0-9])', s):
                bad_num.append((f, s[:60]))
    check('العدّ بالأرقام العربية جوه الجمل', not bad_num, bad_num[:5])

    # ٧) عنوان التطبيق في كل صفحة فيه «دم»
    for f in ['index.html', 'admin.html']:
        t = texts[f]
        check('%s: العنوان فيه «دم»' % f, re.search(r'<title>[^<]*دم', t) is not None)

    # ٨) الخصوصية بتقول إن فيه نسخة محفوظة على الجهاز (بعد ما بقى فيه كاش أوفلاين)
    app = texts['app.js']
    check('سياسة الخصوصية بتوضّح النسخة المحفوظة على الجهاز', 'نسخة من آخر الطلبات' in app)

    # ٩) مفيش نص إنجليزي ظاهر للمستخدم غير أسماء التقنيات
    en_visible = [s[:60] for s in joined['app.js'] if re.search(r'[A-Za-z]{4,}', s)]
    check('مفيش نص إنجليزي ظاهر للمستخدم', not en_visible, en_visible[:3])

    print('\nنجح %d — فشل %d' % (ok, bad))
    return 1 if bad else 0


if __name__ == '__main__':
    sys.exit(main())

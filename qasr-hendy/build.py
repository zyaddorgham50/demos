# -*- coding: utf-8 -*-
from data import MENU, CATS, GALLERY

def esc(s): return s.replace("&","&amp;").replace("<","&lt;").replace(">","&gt;")

def row(name, price, subs):
    if price:
        extra = ""
        if subs:
            extra = f'<small>{esc(subs[0][0])}</small>' if subs[0][1] is None else ""
        return f'<div class="m-row"><span class="m-name">{esc(name)}{extra}</span><span class="m-dots"></span><span class="m-price">{price}<span>ج.م</span></span></div>'
    cells = "".join(f'<span><i>{esc(l)}</i><b>{p}</b></span>' for l,p in subs if p)
    note = "".join(f'<small>{esc(l)}</small>' for l,p in subs if p is None)
    return (f'<div class="m-row multi"><span class="m-name">{esc(name)}{note}</span>'
            f'<span class="m-prices">{cells}</span></div>')

panels = []
for i,(cid,label,img,cap,items) in enumerate(MENU):
    rows = "".join(row(n,p,s) for n,p,s in items)
    panels.append(
      f'<div class="menu-panel" id="p-{cid}" role="tabpanel" aria-labelledby="t-{cid}" {"hidden" if i else ""}>'
      f'<div class="menu-body"><figure class="menu-visual"><img src="assets/{img}" alt="{esc(label)}" loading="lazy" width="815" height="1153"><figcaption>{esc(cap)}</figcaption></figure>'
      f'<div class="menu-list">{rows}</div></div></div>')
PANELS = "".join(panels)
TABS = "".join(f'<button class="tab" role="tab" id="t-{cid}" aria-controls="p-{cid}" aria-selected="{"true" if i==0 else "false"}">{label}</button>' for i,(cid,label,*_) in enumerate(MENU))
CATS_HTML = "".join(f'<article class="cat"><img src="assets/{img}" alt="{esc(name)}" loading="lazy" width="815" height="1153"><div class="cat-body"><div class="line"></div><h3>{name}</h3><p>{esc(desc)}</p></div></article>' for name,img,desc in CATS)
GAL_HTML = "".join(f'<button class="{cls}" data-src="assets/{img}" data-cap="{esc(cap)}" aria-label="{esc(cap)}"><img src="assets/{img}" alt="{esc(cap)}" loading="lazy" width="815" height="1153"></button>' for img,cap,cls in GALLERY)
TICKER = "".join(f'<figure><img src="assets/{img}" alt="" loading="lazy" width="815" height="1153"></figure>' for img,cap,cls in GALLERY[:7])

LOGO = ('<svg viewBox="0 0 40 46" fill="none" aria-hidden="true">'
 '<path d="M20 2c6 7.6 10 13 10 18.4C30 26.4 25.6 30 20 30s-10-3.6-10-9.6C10 15 14 9.6 20 2z" stroke="#d8ac5e" stroke-width="1.6"/>'
 '<path d="M20 12c3 3.8 5 6.4 5 9 0 3-2.2 4.8-5 4.8s-5-1.8-5-4.8c0-2.6 2-5.2 5-9z" fill="#d8ac5e" fill-opacity=".28" stroke="#d8ac5e" stroke-width="1.1"/>'
 '<path d="M8 34h24M12 34v6M28 34v6M8 40h24" stroke="#d8ac5e" stroke-width="1.4" stroke-linecap="round"/></svg>')

HTML = """<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>قصر هندي للمشويات | مشويات ومأكولات شرقية — طنطا</title>
<meta name="description" content="قصر هندي للمشويات والمأكولات الشرقية في طنطا — كباب وكفتة وريش على الفحم، طواجن، أطباق رئيسية، ومنيو كامل بالأسعار. شارع الحلو، طنطا.">
<meta name="theme-color" content="#0b0807">
<meta property="og:title" content="قصر هندي للمشويات — طنطا">
<meta property="og:description" content="أكبر مطعم في الدلتا. منيو المشويات والأطباق الشرقية بالأسعار.">
<meta property="og:image" content="assets/hero.jpg">
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 40 46'%3E%3Cpath d='M20 2c6 7.6 10 13 10 18.4C30 26.4 25.6 30 20 30s-10-3.6-10-9.6C10 15 14 9.6 20 2z' fill='none' stroke='%23d8ac5e' stroke-width='2'/%3E%3Cpath d='M8 34h24M12 34v6M28 34v6M8 40h24' stroke='%23d8ac5e' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E">
<link rel="stylesheet" href="assets/style.css">
</head>
<body>

<header class="hdr" id="hdr">
  <div class="hdr-in wrap">
    <a class="brand" href="#top" aria-label="قصر هندي">
      %%LOGO%%
      <span><b>قصر هندي</b><span>للمشويات والمأكولات الشرقية</span></span>
    </a>
    <nav class="nav">
      <a href="#menu">المنيو</a>
      <a href="#cats">الأقسام</a>
      <a href="#gallery">الصور</a>
      <a href="#place">المكان</a>
    </nav>
    <a class="btn btn-gold" href="tel:+20403288835">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>
      اتصل بينا
    </a>
  </div>
</header>

<main id="top">
<section class="hero">
  <div class="hero-bg"><img src="assets/hero.jpg" alt="صينية مشويات على الفحم في قصر هندي" width="815" height="1153" fetchpriority="high"></div>
  <div class="hero-in">
    <div class="hero-tag">طنطا · شارع الحلو · أكبر مطعم في الدلتا</div>
    <h1>قصر هندي<small>مشويات ومأكولات شرقية</small></h1>
    <p class="lead">أكبر مطعم في الدلتا. كباب وكفتة وريش على الفحم، طواجن فخارية، وحمام محشي — حكايتنا أصلها مزارعنا.</p>
    <div class="hero-cta">
      <a class="btn btn-gold" href="#menu">شوف المنيو والأسعار
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 12H5M12 5l-7 7 7 7"/></svg>
      </a>
      <a class="btn btn-ghost" href="#place">العنوان والفرع</a>
    </div>
    <div class="hero-meta">
      <div><span class="star">★</span> <b>٤٫٢</b> على جوجل — ٣٨٠ مراجعة</div>
      <div>الطلب والحجز: <b>٠٤٠٣٢٨٨٨٣٥</b></div>
      <div><b>٩ أقسام</b> في المنيو</div>
    </div>
  </div>
</section>

<section class="ticker" aria-hidden="true"><div class="ticker-track">%%TICKER%%%%TICKER%%</div></section>

<section class="sec" id="story">
  <div class="ornament"></div>
  <div class="wrap story">
    <div class="story-txt">
      <div class="eyebrow">حكايتنا</div>
      <h2 class="sec-title">أصل الحكاية <em>مزارعنا</em></h2>
      <p>هندي مش مطعم بيشتري لحمة وخلاص. الحكاية بتبدأ من مزارعنا وجزاراتنا، وبتخلص على الفحم في مطبخ طنطا — عشان الطعم يفضل زي ما هو من أول يوم.</p>
      <p>أكثر من ١٠٠ ألف متابع على فيسبوك، وصالات كبيرة تستقبل العيلة كلها في شارع الحلو.</p>
      <div class="stats">
        <div class="stat"><b>٤٫٢ ★</b><span>تقييم جوجل</span></div>
        <div class="stat"><b>٣٨٠</b><span>مراجعة على جوجل</span></div>
        <div class="stat"><b>١٠٤+</b><span>صنف في المنيو</span></div>
      </div>
    </div>
    <div class="story-img"><img src="assets/i1.jpg" alt="صالة قصر هندي من الداخل" loading="lazy" width="1200" height="801"></div>
  </div>
</section>

<section class="sec" id="cats" style="padding-top:0">
  <div class="wrap">
    <div class="eyebrow">الأقسام</div>
    <h2 class="sec-title">إيه اللي <em>هتاكل</em> عندنا؟</h2>
    <p class="sec-lead">ست أقسام رئيسية، وكل قسم فيه اختياراته. دوس على القسم تشوف أطباقه.</p>
    <div class="cats">%%CATS%%</div>
  </div>
</section>

<section class="sec menu-sec" id="menu">
  <div class="wrap">
    <div class="eyebrow">المنيو</div>
    <h2 class="sec-title">المنيو <em>والأسعار</em></h2>
    <p class="sec-lead">الأسعار بالجنيه المصري، من منيو المطعم. الأطباق اللي بالكيلو ليها تلت أسعار حسب الوزن.</p>
    <div class="tabs" role="tablist" aria-label="أقسام المنيو">%%TABS%%</div>
    %%PANELS%%
    <p class="menu-note">الأسعار قابلة للتغيير — يفضل تتأكد بالتليفون قبل الطلب.</p>
  </div>
</section>

<section class="sec" id="gallery">
  <div class="wrap">
    <div class="eyebrow">الصور</div>
    <h2 class="sec-title">من <em>مطبخنا</em> وصالاتنا</h2>
    <p class="sec-lead">صور حقيقية من المطعم ومنيو المطعم الرسمي.</p>
    <div class="gal">%%GAL%%</div>
  </div>
</section>

<section class="sec" id="place">
  <div class="wrap">
    <div class="eyebrow">المكان</div>
    <h2 class="sec-title">تعالى <em>لينا</em> في طنطا</h2>
    <div class="place">
      <div class="place-card">
        <h3>العنوان والتواصل</h3>
        <div class="info">
          <div class="info-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/></svg>
            <div><b>العنوان</b><p>شارع الحلو مع علي بك الأكبر، أمام جمعية رسالة — طنطا، الغربية ٣١١١١</p></div>
          </div>
          <div class="info-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>
            <div><b>التليفون</b><p><a href="tel:+20403288835" dir="ltr">040 3288835</a> — <a href="tel:+20403288836" dir="ltr">040 3288836</a></p></div>
          </div>
          <div class="info-row">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>
            <div><b>المواعيد</b><p>مفتوح يوميًا — اتصل قبل الحضور للتأكد من مواعيد الفرع.</p></div>
          </div>
        </div>
        <div class="place-cta">
          <a class="btn btn-gold" href="tel:+20403288835">اتصل واحجز</a>
          <a class="btn btn-ghost" href="https://www.google.com/maps/search/?api=1&query=%D9%82%D8%B5%D8%B1%20%D9%87%D9%86%D8%AF%D9%8A%20%D9%84%D9%84%D9%85%D8%B4%D9%88%D9%8A%D8%A7%D8%AA%20%D8%B7%D9%86%D8%B7%D8%A7" target="_blank" rel="noopener">افتح على الخريطة</a>
        </div>
      </div>
      <div class="place-img"><img src="assets/i3.jpg" alt="قاعة قصر هندي" loading="lazy" width="1400" height="1050"></div>
    </div>
  </div>
</section>
</main>

<footer class="ft">
  <div class="wrap">
    <div class="brand">%%LOGO%%<span><b>قصر هندي</b><span>للمشويات والمأكولات الشرقية</span></span></div>
    <p>شارع الحلو، طنطا — الغربية · ٠٤٠٣٢٨٨٨٣٥ · ٠٤٠٣٢٨٨٨٣٦</p>
    <p class="fine">كل الصور من المطعم ومنيو المطعم الرسمي. الأسعار من منيو المطعم وقابلة للتغيير.</p>
  </div>
</footer>

<div class="mbar">
  <a class="p" href="tel:+20403288835"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8.1 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.5c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>اتصال</a>
  <a class="s" href="#menu">المنيو</a>
  <a class="s" href="https://www.google.com/maps/search/?api=1&query=%D9%82%D8%B5%D8%B1%20%D9%87%D9%86%D8%AF%D9%8A%20%D9%84%D9%84%D9%85%D8%B4%D9%88%D9%8A%D8%A7%D8%AA%20%D8%B7%D9%86%D8%B7%D8%A7" target="_blank" rel="noopener">الاتجاهات</a>
</div>

<div class="lb" id="lb" role="dialog" aria-modal="true" aria-label="عرض الصور">
  <button class="lb-close" id="lbClose" aria-label="إغلاق">✕</button>
  <button class="lb-btn lb-prev" id="lbPrev" aria-label="السابق">›</button>
  <img id="lbImg" alt="">
  <button class="lb-btn lb-next" id="lbNext" aria-label="التالي">‹</button>
  <div class="lb-cap" id="lbCap"></div>
</div>

<script src="assets/app.js" defer></script>
</body>
</html>
"""
HTML = (HTML.replace("%%LOGO%%", LOGO).replace("%%TICKER%%", TICKER)
            .replace("%%CATS%%", CATS_HTML).replace("%%TABS%%", TABS)
            .replace("%%PANELS%%", PANELS).replace("%%GAL%%", GAL_HTML))
open("index.html","w",encoding="utf-8").write(HTML)
print("index.html", len(HTML), "bytes")

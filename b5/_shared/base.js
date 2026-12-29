/* ============================================================
   b5 shared behaviour — one place for what every b5 site needs.
   - back to top button
   - page scroll lock while a cart drawer is open
   - theme persistence helper (window.b5Theme)
   ============================================================ */
(function () {
  'use strict';

  /* back to top -------------------------------------------------- */
  function mountTop() {
    if (document.getElementById('toTop')) return;
    var b = document.createElement('button');
    b.className = 'totop';
    b.id = 'toTop';
    b.type = 'button';
    b.setAttribute('aria-label', 'لأعلى');
    b.textContent = '↑';
    document.body.appendChild(b);
    var onScroll = function () { b.classList.toggle('on', window.scrollY > 900); };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    b.addEventListener('click', function () {
      window.scrollTo({ top: 0, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    });
  }

  /* cart drawer scroll lock -------------------------------------- */
  function mountLock() {
    var ov = document.getElementById('ov') || document.getElementById('cartOv') || document.getElementById('sheet');
    if (!ov || ov.dataset.lockBound) return;
    ov.dataset.lockBound = '1';
    new MutationObserver(function () {
      document.body.style.overflow = ov.classList.contains('open') ? 'hidden' : '';
    }).observe(ov, { attributes: true, attributeFilter: ['class'] });
  }

  /* theme helper -------------------------------------------------- */
  window.b5Theme = function (opts) {
    var root = document.documentElement;
    var key = opts.key || 'b5-theme';
    var saved = null;
    try { saved = localStorage.getItem(key); } catch (e) {}
    if (saved) root.dataset.theme = saved;
    else if (opts.system !== false && matchMedia('(prefers-color-scheme: dark)').matches) root.dataset.theme = 'dark';
    var btn = document.getElementById(opts.buttonId || 'themeBtn');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var dark = root.dataset.theme === 'dark';
      if (dark) { delete root.dataset.theme; } else { root.dataset.theme = 'dark'; }
      try { localStorage.setItem(key, dark ? 'light' : 'dark'); } catch (e) {}
      var m = document.querySelector('meta[name=theme-color]');
      if (m && opts.light && opts.dark) m.setAttribute('content', dark ? opts.light : opts.dark);
      document.body.classList.add('theming');
      setTimeout(function () { document.body.classList.remove('theming'); }, 520);
    });
  };

  function boot() { mountTop(); mountLock(); }
  if (document.readyState === 'loading') addEventListener('DOMContentLoaded', boot);
  else boot();
})();

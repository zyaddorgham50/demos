(function () {
  'use strict';

  var PHONE = '201013844402';
  var VENUE = 'عبدو وارث';

  /* ---------- menu tabs ---------- */
  var tabs = Array.prototype.slice.call(document.querySelectorAll('.tab'));
  var panels = Array.prototype.slice.call(document.querySelectorAll('.panel'));
  tabs.forEach(function (tab) {
    tab.addEventListener('click', function () {
      var key = tab.getAttribute('data-tab');
      tabs.forEach(function (t) {
        var on = t === tab;
        t.classList.toggle('is-on', on);
        t.setAttribute('aria-selected', on ? 'true' : 'false');
      });
      panels.forEach(function (p) {
        var on = p.getAttribute('data-panel') === key;
        p.classList.toggle('is-on', on);
        if (on) { p.removeAttribute('hidden'); } else { p.setAttribute('hidden', ''); }
      });
    });
  });

  /* ---------- booking sheet ---------- */
  var sheet = document.getElementById('sheet');
  var lastFocus = null;
  var purpose = 'حجز طرابيزة';

  function openSheet() {
    lastFocus = document.activeElement;
    sheet.removeAttribute('hidden');
    document.body.classList.add('lock');
    var first = document.getElementById('fName');
    if (first) { setTimeout(function () { first.focus(); }, 120); }
  }
  function closeSheet() {
    sheet.setAttribute('hidden', '');
    document.body.classList.remove('lock');
    if (lastFocus && lastFocus.focus) { lastFocus.focus(); }
  }

  Array.prototype.forEach.call(document.querySelectorAll('[data-open-sheet]'), function (b) {
    b.addEventListener('click', function (e) { e.preventDefault(); openSheet(); });
  });
  Array.prototype.forEach.call(document.querySelectorAll('[data-close-sheet]'), function (b) {
    b.addEventListener('click', closeSheet);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !sheet.hasAttribute('hidden')) { closeSheet(); }
  });

  /* ---------- purpose chips ---------- */
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  chips.forEach(function (chip) {
    chip.addEventListener('click', function () {
      purpose = chip.getAttribute('data-purpose') || 'استفسار';
      chips.forEach(function (c) { c.classList.toggle('is-on', c === chip); });
      syncLink();
    });
  });

  /* ---------- whatsapp message ---------- */
  var fName = document.getElementById('fName');
  var fPhone = document.getElementById('fPhone');
  var fCount = document.getElementById('fCount');
  var fTime = document.getElementById('fTime');
  var fNote = document.getElementById('fNote');
  var waSend = document.getElementById('waSend');

  function hhmm(v) { return v || ''; }

  function fillTimes() {
    if (!fTime) { return; }
    for (var h = 12; h <= 23; h++) {
      for (var m = 0; m < 60; m += 30) {
        var h12 = h % 12; if (h12 === 0) { h12 = 12; }
        var label = h12 + ':' + (m === 0 ? '00' : m) + ' م';
        var opt = document.createElement('option');
        opt.value = label; opt.textContent = label;
        fTime.appendChild(opt);
      }
    }
  }
  fillTimes();

  function buildMessage() {
    var lines = ['السلام عليكم ' + VENUE + '،', 'نوع الرسالة: ' + purpose];
    var name = (fName.value || '').trim();
    var phone = (fPhone.value || '').trim();
    var count = (fCount.value || '').trim();
    var time = hhmm((fTime.value || '').trim());
    var note = (fNote.value || '').trim();
    if (name) { lines.push('الاسم: ' + name); }
    if (phone) { lines.push('الموبايل: ' + phone); }
    if (count) { lines.push('عدد الأشخاص: ' + count); }
    if (time) { lines.push('الوقت: ' + time); }
    if (note) { lines.push('التفاصيل: ' + note); }
    lines.push('شكراً.');
    return lines.join('\n');
  }

  function syncLink() {
    waSend.setAttribute('href', 'https://wa.me/' + PHONE + '?text=' + encodeURIComponent(buildMessage()));
  }

  [fName, fPhone, fCount, fTime, fNote].forEach(function (el) {
    if (el) { el.addEventListener('input', syncLink); el.addEventListener('change', syncLink); }
  });
  syncLink();

  /* ---------- video placeholders ---------- */
  var reelGrid = document.querySelector('.reel-grid');
  var hintTimer = null;
  Array.prototype.forEach.call(document.querySelectorAll('.play'), function (btn) {
    btn.addEventListener('click', function () {
      if (!reelGrid) { return; }
      var hint = reelGrid.querySelector('.reel-hint');
      if (!hint) {
        hint = document.createElement('p');
        hint.className = 'reel-hint';
        hint.textContent = 'الفيديو بيتضاف من المطعم على القسم ده.';
        reelGrid.parentNode.insertBefore(hint, reelGrid.nextSibling);
      }
      hint.classList.add('is-on');
      clearTimeout(hintTimer);
      hintTimer = setTimeout(function () { hint.classList.remove('is-on'); }, 2600);
    });
  });
})();

/* تست الـservice worker (جولة ١٩٩).
   الـSW هو اللي بيحدد التطبيق بيفتح إزاي على نت ضعيف أو من غير نت خالص،
   وأي غلط فيه معناه شاشة بيضا أو نسخة قديمة. التست بيشغّل sw.js جوه بيئة
   وهمية (self/caches/fetch/Response) ويتأكد من:
     - نت بطيء + نسخة مخزّنة → النسخة بتظهر على طول (مش شاشة بيضا)
     - نت سريع → اللي جاي من الشبكة، والكاش بيتحدّث
     - من غير نت + كاش → النسخة المخزّنة
     - من غير نت + مفيش كاش → خطأ حقيقي (مش HTML مكان جافاسكريبت)
     - ملف بنسخة (?v=) → من الكاش من غير ما يضرب الشبكة
   لو حاجة فشلت بيطبع سطر، والكود بيرجع 1.
*/
'use strict';
var fs = require('fs');
var path = require('path');
var vm = require('vm');

var src = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + detail : '')); }
}

function makeResponse(body, status) {
  var r = {
    body: body, ok: (status || 200) < 400, status: status || 200, statusText: '',
    clone: function () { return makeResponse(body, status); }
  };
  return r;
}

/* بيئة وهمية: كاش + شبكة + self */
function makeEnv(opts) {
  opts = opts || {};
  var store = opts.store || {};          /* url -> response */
  var handlers = {};
  var netCalls = [];
  var cachePuts = [];
  var sandbox = {
    console: console,
    setTimeout: setTimeout,
    clearTimeout: clearTimeout,
    Promise: Promise,
    URL: URL,
    location: { origin: 'https://zyaddorgham50.github.io' },
    self: {
      addEventListener: function (type, fn) { handlers[type] = fn; },
      skipWaiting: function () { return Promise.resolve(); },
      clients: { claim: function () { return Promise.resolve(); } }
    },
    Response: function (body, init) { return makeResponse(body, init && init.status); },
    caches: {
      open: function () { return Promise.resolve({
        put: function (req, res) { cachePuts.push(String(req.url || req)); return Promise.resolve(); },
        addAll: function () { return Promise.resolve(); }
      }); },
      match: function (key) {
        var u = typeof key === 'string' ? key : String(key.url || key);
        var hit = store[u] || store['./index.html'] && u === './index.html' ? (store[u] || store['./index.html']) : store[u];
        return Promise.resolve(hit || null);
      },
      keys: function () { return Promise.resolve([]); },
      'delete': function () { return Promise.resolve(true); }
    },
    fetch: function (req) {
      netCalls.push(String(req.url || req));
      return opts.network ? opts.network(req) : Promise.resolve(makeResponse('net'));
    }
  };
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return { sandbox: sandbox, handlers: handlers, netCalls: netCalls, cachePuts: cachePuts };
}

function fire(env, req) {
  var out = null;
  env.handlers.fetch({ request: req, respondWith: function (p) { out = p; } });
  return out;
}

function reqOf(url, mode, method) {
  return { url: url, mode: mode || 'no-cors', method: method || 'GET' };
}

(async function () {
  /* ١) نت بطيء + كاش: النسخة المخزّنة تظهر بسرعة */
  var t0 = Date.now();
  var env = makeEnv({
    store: { './index.html': makeResponse('cached-page') },
    network: function () { return new Promise(function () {}); }   /* ما بيردش أبدًا */
  });
  var p = fire(env, reqOf('https://zyaddorgham50.github.io/demos/dam/', 'navigate'));
  check('صفحة على نت بطيء: فيه رد', !!p);
  var guard = new Promise(function (r) { setTimeout(function () { r(null); }, 6000); });
  var res = await Promise.race([p, guard]);
  var took = Date.now() - t0;
  check('صفحة على نت بطيء: النسخة المخزّنة ظهرت', res && res.body === 'cached-page', res && res.body);
  check('صفحة على نت بطيء: ظهرت في أقل من ٥ ثواني', took < 5000, took + 'ms');

  /* ٢) نت سريع: اللي جاي من الشبكة، والكاش بيتحدّث */
  var env2 = makeEnv({
    store: { './index.html': makeResponse('old-page') },
    network: function () { return Promise.resolve(makeResponse('fresh-page')); }
  });
  var res2 = await fire(env2, reqOf('https://zyaddorgham50.github.io/demos/dam/', 'navigate'));
  check('صفحة على نت سريع: بتاخد اللي من الشبكة', res2 && res2.body === 'fresh-page', res2 && res2.body);
  check('صفحة على نت سريع: الكاش بيتحدّث', env2.cachePuts.length === 1, env2.cachePuts.length);

  /* ٣) من غير نت + كاش */
  var env3 = makeEnv({
    store: { './index.html': makeResponse('cached-page') },
    network: function () { return Promise.reject(new Error('offline')); }
  });
  var res3 = await fire(env3, reqOf('https://zyaddorgham50.github.io/demos/dam/', 'navigate'));
  check('من غير نت: النسخة المخزّنة اتعرضت', res3 && res3.body === 'cached-page', res3 && res3.body);

  /* ٤) من غير نت ومفيش كاش: خطأ حقيقي */
  var env4 = makeEnv({ network: function () { return Promise.reject(new Error('offline')); } });
  var res4 = await fire(env4, reqOf('https://zyaddorgham50.github.io/demos/dam/', 'navigate'));
  check('من غير نت ومفيش كاش: رد بخطأ مش صفحة', !!res4 && (res4.status === 504 || !res4.ok), res4 && res4.status);

  /* ٥) ملف بنسخة (?v=) بيتقرا من الكاش من غير شبكة */
  var env5 = makeEnv({
    store: { 'https://zyaddorgham50.github.io/demos/dam/app.js?v=175': makeResponse('cached-js') },
    network: function () { return Promise.resolve(makeResponse('net-js')); }
  });
  var res5 = await fire(env5, reqOf('https://zyaddorgham50.github.io/demos/dam/app.js?v=175', 'no-cors'));
  check('ملف بنسخة: من الكاش', res5 && res5.body === 'cached-js', res5 && res5.body);
  check('ملف بنسخة: مفيش نداء شبكة', env5.netCalls.length === 0, env5.netCalls.length);

  /* ٦) ملف عادي والشبكة فاصلة ومفيش كاش: 504 مش HTML */
  var env6 = makeEnv({ network: function () { return Promise.reject(new Error('offline')); } });
  var res6 = await fire(env6, reqOf('https://zyaddorgham50.github.io/demos/dam/other.js', 'no-cors'));
  check('ملف من غير كاش ونت فاصل: 504', !!res6 && res6.status === 504, res6 && res6.status);

  /* ٧) طلبات سوبابيس ومواقع تانية ما بتتقاطعش */
  var env7 = makeEnv({});
  var p7 = fire(env7, reqOf('https://xyz.supabase.co/rest/v1/rpc/bd_stats', 'no-cors'));
  check('طلبات سوبابيس مش بتعدي على الـSW', p7 === null);

  console.log('\n' + ok + ' نجح، ' + bad + ' فشل');
  process.exit(bad ? 1 : 0);
}());

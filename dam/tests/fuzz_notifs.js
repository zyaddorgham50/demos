/* تست صمود شيت الإشعارات مع بيانات ناقصة/غريبة (جولة ٢٢٢).
   الإشعارات بتيجي من السيرفر، وأي حقل ناقص (عنوان/نص/تاريخ/رقم طلب) أو نص طويل
   أو HTML مينفعش يكسر الجرس أو يعرض «undefined/null» للمستخدم.
   لو jsdom مش متثبت، التست بيتخطى نفسه. */
'use strict';
var fs = require('fs');
var path = require('path');
var ok = 0, bad = 0;
function check(name, cond, detail) {
  if (cond) { ok++; console.log('  نجح  ' + name); }
  else { bad++; console.log('  فشل  ' + name + (detail ? ' — ' + detail : '')); }
}
var JSDOM;
try { JSDOM = require('jsdom').JSDOM; }
catch (e) { console.log('jsdom مش متاح — التست اتخطى (npm install jsdom)'); process.exit(0); }
var root = path.join(__dirname, '..');

var html=fs.readFileSync(path.join(root, 'index.html'),'utf8');
var libSrc=fs.readFileSync(path.join(root, 'lib.js'),'utf8');
var appSrc=fs.readFileSync(path.join(root, 'app.js'),'utf8');
var ME={ok:true,user:{id:'d1',role:'donor',name:'متبرع',blood_type:'O+',governorate:'أسيوط',is_active:true,can_donate:true,phone:'01000000002'}};
function boot(items){
  var dom=new JSDOM(html,{url:'https://x.github.io/demos/dam/#/me',runScripts:'outside-only',pretendToBeVisual:true});
  var w=dom.window;
  var resp={bd_me_json:ME, bd_notifications:{ok:true,items:items,total:items.length,unread:items.filter(function(i){return !i.is_read;}).length},
    bd_my_pledges:{ok:true,pledges:[],total:0}, bd_stats:{ok:true,donors:1,hospitals:1,open_requests:0,fulfilled:0,governorates:1},
    bd_public_requests:{ok:true,requests:[],total:0,shown:0,offset:0}};
  w.fetch=function(url){var n=String(url).split('/rpc/')[1]||'';var o=resp[n]||{ok:true};
    return Promise.resolve({ok:true,status:200,json:function(){return Promise.resolve(o);},text:function(){return Promise.resolve(JSON.stringify(o));}});};
  w.scrollTo=function(){};w.HTMLElement.prototype.scrollIntoView=function(){};
  w.localStorage.setItem('dam.v2.token','tok');
  w.eval(libSrc);w.eval(appSrc);
  return w;
}
var now=new Date().toISOString();
var cases={
 'title null':[{id:'n1',title:null,body:'x',is_read:false,created_at:now}],
 'body null':[{id:'n2',title:'عنوان',body:null,is_read:false,created_at:now}],
 'created null':[{id:'n3',title:'عنوان',body:'نص',is_read:false,created_at:null}],
 'created bad':[{id:'n4',title:'عنوان',body:'نص',is_read:false,created_at:'xxx'}],
 'request null':[{id:'n5',title:'عنوان',body:'نص',is_read:false,created_at:now,request_id:null}],
 'long body':[{id:'n6',title:'عنوان طويل '.repeat(6),body:'نص '.repeat(80),is_read:false,created_at:now}],
 'html':[{id:'n7',title:'<img src=x onerror=alert(1)>',body:'<b>x</b>',is_read:false,created_at:now}],
 'read':[{id:'n8',title:'عنوان',body:'نص',is_read:true,created_at:now}]
};
(async function(){
  for (var k in cases){
    var w=boot(cases[k]);
    await new Promise(function(r){setTimeout(r,1200);});
    var bell=Array.prototype.filter.call(w.document.querySelectorAll('button'),function(b){return (b.getAttribute('aria-label')||'').indexOf('شعار')!==-1;})[0];
    if(bell) bell.click();
    await new Promise(function(r){setTimeout(r,900);});
    var box=w.document.getElementById('sheet-body');
    var t=(box.textContent||'').replace(/\s+/g,' ').trim();
    var probs=[];
    if(/\bundefined\b|\bnull\b|\bNaN\b/.test(t)) probs.push('نص فيه undefined/null/NaN');
    if(box.querySelectorAll('img').length) probs.push('HTML اتحقن');
    if(!t.length) probs.push('فاضي');
    check('شيت الإشعارات مع ' + k, probs.length === 0, probs.join(' | ') + ' :: ' + t.slice(0, 80));
    w.close();
  }
  console.log('\n' + (bad ? 'فيه ' + bad + ' فشل' : 'كله نجح') + ' — نجح ' + ok + ' / ' + (ok + bad));
  process.exit(bad ? 1 : 0);
})();

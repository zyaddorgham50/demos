/* shared premium motion */
(function(){
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion:reduce)').matches;
  if(reduce) return;
  /* reveal with stagger */
  var els = [].slice.call(document.querySelectorAll('.e-rev'));
  if('IntersectionObserver' in window){
    var io = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); io.unobserve(e.target); } });
    },{threshold:.12,rootMargin:'0px 0px -6% 0px'});
    els.forEach(function(el,i){ el.style.setProperty('--d', (i%4)*90+'ms'); io.observe(el); });
    var mo = new IntersectionObserver(function(es){
      es.forEach(function(e){ if(e.isIntersecting){ e.target.classList.add('in'); mo.unobserve(e.target); } });
    },{threshold:.2});
    [].slice.call(document.querySelectorAll('.e-mask')).forEach(function(el){ mo.observe(el); });
  } else { els.forEach(function(el){ el.classList.add('in'); }); }

  /* parallax */
  var par = [].slice.call(document.querySelectorAll('[data-par]'));
  if(par.length){
    var ticking=false;
    function upd(){
      var vh = window.innerHeight;
      par.forEach(function(el){
        var r = el.getBoundingClientRect();
        if(r.bottom < -200 || r.top > vh+200) return;
        var k = (r.top + r.height/2 - vh/2) / vh;
        var amt = parseFloat(el.getAttribute('data-par')) || 0.08;
        el.style.transform = 'translate3d(0,'+(-k*amt*100).toFixed(2)+'px,0)';
      });
      ticking=false;
    }
    window.addEventListener('scroll',function(){ if(!ticking){ ticking=true; requestAnimationFrame(upd); } },{passive:true});
    upd();
  }

  /* counters */
  var cs = [].slice.call(document.querySelectorAll('[data-cnt]'));
  if(cs.length && 'IntersectionObserver' in window){
    var co = new IntersectionObserver(function(es){
      es.forEach(function(e){
        if(!e.isIntersecting) return;
        var el=e.target, target=parseFloat(el.getAttribute('data-cnt')), dec=(String(target).indexOf('.')>-1)?1:0, t0=null;
        function step(ts){ if(!t0)t0=ts; var k=Math.min(1,(ts-t0)/1300); var v=target*(1-Math.pow(1-k,3)); el.textContent=v.toFixed(dec); if(k<1) requestAnimationFrame(step); }
        requestAnimationFrame(step); co.unobserve(el);
      });
    },{threshold:.5});
    cs.forEach(function(el){ co.observe(el); });
  }

  /* magnetic buttons */
  [].slice.call(document.querySelectorAll('.btn, .add, .e-card .e-go')).forEach(function(b){
    b.addEventListener('mousemove',function(ev){
      var r=b.getBoundingClientRect();
      var x=(ev.clientX-r.left-r.width/2)/r.width, y=(ev.clientY-r.top-r.height/2)/r.height;
      b.style.transform='translate('+(x*4).toFixed(2)+'px,'+(y*3-1).toFixed(2)+'px)';
    });
    b.addEventListener('mouseleave',function(){ b.style.transform=''; });
  });

  /* tilt cards */
  [].slice.call(document.querySelectorAll('.e-tilt')).forEach(function(c){
    c.addEventListener('mousemove',function(ev){
      var r=c.getBoundingClientRect();
      var x=(ev.clientX-r.left)/r.width-.5, y=(ev.clientY-r.top)/r.height-.5;
      c.style.transform='perspective(900px) rotateY('+(x*4).toFixed(2)+'deg) rotateX('+(-y*4).toFixed(2)+'deg) translateY(-3px)';
    });
    c.addEventListener('mouseleave',function(){ c.style.transform=''; });
  });

  /* smooth anchors */
  document.addEventListener('click',function(e){
    var a=e.target.closest?e.target.closest('a[href^="#"]'):null;
    if(!a) return;
    var id=a.getAttribute('href'); if(id.length<2) return;
    var t=document.querySelector(id); if(!t) return;
    e.preventDefault(); t.scrollIntoView({behavior:'smooth',block:'start'});
  });
})();

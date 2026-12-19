(function(){
  "use strict";
  var doc=document, html=doc.documentElement;
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- header + progress ---------- */
  var header=doc.getElementById("header"), progress=doc.getElementById("progress");
  var lastY=0, heroH=window.innerHeight*0.75;
  function onScroll(){
    var y=window.scrollY||0;
    header.classList.toggle("solid", y>40);
    if(y>lastY && y>heroH) header.classList.add("hide"); else header.classList.remove("hide");
    lastY=y;
    var h=doc.body.scrollHeight-window.innerHeight;
    progress.style.width=(h>0? (y/h*100):0)+"%";
    if(y>window.innerHeight*0.55) doc.querySelector(".mobile-bar").classList.add("show");
    else doc.querySelector(".mobile-bar").classList.remove("show");
  }
  window.addEventListener("scroll", onScroll, {passive:true});
  onScroll();

  /* ---------- burger ---------- */
  var burger=doc.getElementById("burger"), nav=doc.getElementById("nav");
  burger.addEventListener("click", function(){
    var open=nav.classList.toggle("open");
    burger.classList.toggle("open", open);
    burger.setAttribute("aria-expanded", open?"true":"false");
  });
  nav.addEventListener("click", function(e){
    if(e.target.tagName==="A"){ nav.classList.remove("open"); burger.classList.remove("open"); }
  });

  /* ---------- reveal ---------- */
  var items=[].slice.call(doc.querySelectorAll("[data-reveal]"));
  if(reduce || !("IntersectionObserver" in window)){
    items.forEach(function(el){el.classList.add("in");});
  } else {
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(en){
        if(en.isIntersecting){
          var el=en.target;
          var sibs=[].slice.call(el.parentNode.children).filter(function(n){return n.hasAttribute && n.hasAttribute("data-reveal");});
          var i=Math.max(0,sibs.indexOf(el));
          el.style.transitionDelay=Math.min(i*70,420)+"ms";
          el.classList.add("in");
          io.unobserve(el);
        }
      });
    },{threshold:.14, rootMargin:"0px 0px -8% 0px"});
    items.forEach(function(el){io.observe(el);});
  }

  /* ---------- whatsapp prefilled ---------- */
  var waMsg="السلام عليكم، عايز أطلب من واحة الطيب 🌴";
  [].slice.call(doc.querySelectorAll("[data-wa]")).forEach(function(a){
    var base=a.getAttribute("href").split("?")[0];
    a.setAttribute("href", base+"?text="+encodeURIComponent(waMsg));
    a.setAttribute("target","_blank"); a.setAttribute("rel","noopener");
  });

  /* ---------- language toggle ---------- */
  var langBtn=doc.getElementById("langBtn"), en=false;
  var arabicTexts=new Map();
  function collect(){
    [].slice.call(doc.querySelectorAll("[data-en]")).forEach(function(el){
      if(!arabicTexts.has(el)) arabicTexts.set(el, el.innerHTML);
    });
  }
  collect();
  langBtn.addEventListener("click", function(){
    en=!en;
    html.classList.toggle("en", en);
    html.setAttribute("dir", en?"ltr":"rtl");
    html.setAttribute("lang", en?"en":"ar");
    langBtn.textContent = en ? "AR" : "EN";
    arabicTexts.forEach(function(ar, el){
      el.innerHTML = en ? el.getAttribute("data-en") : ar;
    });
    doc.querySelectorAll("title").forEach(function(){});
    doc.title = en ? "Wahat El Tayeb | Mandi & Haneeth — Assiut" : "واحة الطيب | مندي وحنيذ ومضغوط — أسيوط";
  });

  /* ---------- lightbox ---------- */
  var figs=[].slice.call(doc.querySelectorAll("#gallery .g"));
  var lb=doc.getElementById("lightbox"), lbImg=doc.getElementById("lbImg"), idx=0;
  function show(i){
    idx=(i+figs.length)%figs.length;
    var img=figs[idx].querySelector("img");
    lbImg.src=img.src; lbImg.alt=img.alt;
    lb.classList.add("open"); lb.setAttribute("aria-hidden","false");
  }
  figs.forEach(function(f,i){ f.addEventListener("click", function(){ show(i); }); });
  doc.getElementById("lbClose").addEventListener("click", function(){ lb.classList.remove("open"); lb.setAttribute("aria-hidden","true"); });
  doc.getElementById("lbPrev").addEventListener("click", function(e){ e.stopPropagation(); show(idx+1); });
  doc.getElementById("lbNext").addEventListener("click", function(e){ e.stopPropagation(); show(idx-1); });
  lb.addEventListener("click", function(e){ if(e.target===lb){ lb.classList.remove("open"); lb.setAttribute("aria-hidden","true"); } });
  doc.addEventListener("keydown", function(e){
    if(!lb.classList.contains("open")) return;
    if(e.key==="Escape") lb.classList.remove("open");
    if(e.key==="ArrowLeft") show(idx+1);
    if(e.key==="ArrowRight") show(idx-1);
  });

  /* ---------- video ---------- */
  var video=doc.getElementById("reel"), play=doc.getElementById("playBtn");
  play.addEventListener("click", function(){
    play.classList.add("hidden");
    video.setAttribute("controls","controls");
    video.play();
  });
  video.addEventListener("pause", function(){ if(video.currentTime===0) play.classList.remove("hidden"); });

  /* ---------- hero dust ---------- */
  var cv=doc.getElementById("dust");
  if(cv && !reduce){
    var ctx=cv.getContext("2d"), W=0,H=0, parts=[];
    function size(){
      W=cv.width=cv.offsetWidth*Math.min(devicePixelRatio||1,2);
      H=cv.height=cv.offsetHeight*Math.min(devicePixelRatio||1,2);
    }
    size(); window.addEventListener("resize", size);
    for(var i=0;i<42;i++){
      parts.push({x:Math.random()*W,y:Math.random()*H,r:(Math.random()*1.7+.5),vy:-(Math.random()*.28+.08),vx:(Math.random()-.5)*.16,a:Math.random()*.5+.18});
    }
    (function loop(){
      ctx.clearRect(0,0,W,H);
      for(var i=0;i<parts.length;i++){
        var p=parts[i];
        p.y+=p.vy; p.x+=p.vx;
        if(p.y< -10){ p.y=H+10; p.x=Math.random()*W; }
        var g=ctx.createRadialGradient(p.x,p.y,0,p.x,p.y,p.r*5);
        g.addColorStop(0,"rgba(242,193,78,"+p.a+")");
        g.addColorStop(1,"rgba(242,193,78,0)");
        ctx.fillStyle=g; ctx.beginPath(); ctx.arc(p.x,p.y,p.r*5,0,6.2832); ctx.fill();
      }
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- subtle parallax on story shots ---------- */
  if(!reduce){
    var shots=[].slice.call(doc.querySelectorAll(".shot"));
    window.addEventListener("scroll", function(){
      var y=window.scrollY;
      shots.forEach(function(s,i){
        var r=s.getBoundingClientRect();
        if(r.bottom<0||r.top>window.innerHeight) return;
        var off=(r.top+r.height/2-window.innerHeight/2)*0.03*(i?-1:1);
        s.style.setProperty("--py", off.toFixed(1)+"px");
      });
    },{passive:true});
  }
})();

/* MORY BRAND — cart + drawer + WhatsApp order */
(function () {
  var WA = "201004235426";
  var cart = [];
  try { cart = JSON.parse(localStorage.getItem("mory-cart") || "[]") || []; } catch (e) { cart = []; }

  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };

  var grid = $("#prodGrid");
  var countEl = $("#cartN");
  var drawer = $("#drawer");
  var backdrop = $("#backdrop");
  var body = $("#drawerBody");
  var emptyMsg = $("#emptyMsg");
  var toastEl = $("#toast");
  var toastTimer = null;

  function save() {
    try { localStorage.setItem("mory-cart", JSON.stringify(cart)); } catch (e) {}
  }

  function total() {
    return cart.reduce(function (n, l) { return n + l.qty; }, 0);
  }

  function renderCount(tick) {
    var n = total();
    countEl.textContent = n;
    countEl.classList.toggle("on", n > 0);
    if (tick) {
      countEl.classList.remove("tick");
      void countEl.offsetWidth;
      countEl.classList.add("tick");
    }
  }

  function toast(msg) {
    toastEl.textContent = msg;
    toastEl.classList.add("on");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("on"); }, 2200);
  }

  function renderDrawer() {
    $$(".line", body).forEach(function (n) { n.remove(); });
    if (!cart.length) {
      emptyMsg.style.display = "block";
      return;
    }
    emptyMsg.style.display = "none";
    cart.forEach(function (l, i) {
      var el = document.createElement("div");
      el.className = "line";
      el.innerHTML =
        '<img src="' + l.img + '" alt="">' +
        '<div><h4>' + l.name + '</h4><small>' + l.size + ' · ' + l.price + '</small>' +
        '<div class="qty"><button type="button" data-a="dec" data-i="' + i + '">−</button>' +
        '<span>' + l.qty + '</span>' +
        '<button type="button" data-a="inc" data-i="' + i + '">+</button></div></div>' +
        '<button type="button" class="rm" data-a="rm" data-i="' + i + '">حذف</button>';
      body.appendChild(el);
    });
  }

  function addLine(name, size, price, img) {
    var found = null;
    for (var i = 0; i < cart.length; i++) {
      if (cart[i].name === name && cart[i].size === size) { found = cart[i]; break; }
    }
    if (found) { found.qty += 1; } else { cart.push({ name: name, size: size, price: price, img: img, qty: 1 }); }
    save();
    renderCount(true);
    renderDrawer();
    toast("اتضاف للسلة: " + name + " — " + size);
  }

  if (grid) {
    $$(".prod", grid).forEach(function (card) {
      var name = card.getAttribute("data-name");
      var price = card.getAttribute("data-price");
      var img = ($("img", card) || {}).getAttribute ? $("img", card).getAttribute("src") : "";
      var szWrap = $(".sizes", card);
      if (szWrap) {
        $$(".sz", szWrap).forEach(function (b) {
          b.addEventListener("click", function () {
            $$(".sz", szWrap).forEach(function (x) { x.classList.remove("on"); });
            b.classList.add("on");
          });
        });
      }
      if (szWrap && !$(".sz.on", szWrap)) { var f0 = $(".sz", szWrap); if (f0) f0.classList.add("on"); }
      var addBtn = $(".add", card);
      if (addBtn) {
        addBtn.addEventListener("click", function () {
          var picked = $(".sz.on", szWrap);
          if (!picked) {
            toast("اختار المقاس الأول");
            if (szWrap) { szWrap.scrollIntoView({ block: "center", behavior: "smooth" }); }
            return;
          }
          addLine(name, picked.textContent.trim(), price, img);
        });
      }
    });
  }

  function openDrawer() {
    renderDrawer();
    drawer.classList.add("on");
    drawer.setAttribute("aria-hidden", "false");
    backdrop.classList.add("on");
    document.body.style.overflow = "hidden";
  }

  function closeDrawer() {
    drawer.classList.remove("on");
    drawer.setAttribute("aria-hidden", "true");
    backdrop.classList.remove("on");
    document.body.style.overflow = "";
  }

  var cartBtn = $("#cartBtn");
  if (cartBtn) cartBtn.addEventListener("click", openDrawer);
  var drawerX = $("#drawerX");
  if (drawerX) drawerX.addEventListener("click", closeDrawer);
  if (backdrop) backdrop.addEventListener("click", closeDrawer);
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDrawer(); });

  body.addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]");
    if (!b) return;
    var i = parseInt(b.getAttribute("data-i"), 10);
    var a = b.getAttribute("data-a");
    if (!cart[i]) return;
    if (a === "inc") cart[i].qty += 1;
    if (a === "dec") { cart[i].qty -= 1; if (cart[i].qty < 1) cart.splice(i, 1); }
    if (a === "rm") cart.splice(i, 1);
    save();
    renderCount(false);
    renderDrawer();
  });

  var checkout = $("#checkout");
  if (checkout) {
    checkout.addEventListener("click", function () {
      if (!cart.length) { toast("السلة فاضية"); return; }
      var lines = cart.map(function (l, i) {
        return (i + 1) + ") " + l.name + " — " + l.size + " × " + l.qty;
      }).join("\n");
      var msg = "طلب من موقع MORY BRAND\n\n" + lines + "\n\nعدد القطع: " + total() +
        "\nالأسعار تتأكد على واتساب.\nالاستلام: الهدي مول — الدور الأرضي، ٢٦ يوليو، أسيوط.";
      window.open("https://wa.me/" + WA + "?text=" + encodeURIComponent(msg), "_blank");
    });
  }

  var fab = $("#fabWa");
  if (fab) fab.addEventListener("click", function () {
    window.open("https://wa.me/" + WA, "_blank");
  });

  var head = $("#head");
  window.addEventListener("scroll", function () {
    if (head) head.classList.toggle("scrolled", window.scrollY > 12);
  }, { passive: true });

  var burger = $("#burger");
  var nav = $("#nav");
  if (burger && nav) {
    burger.addEventListener("click", function () { nav.classList.toggle("on"); });
    $$("a", nav).forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("on"); });
    });
  }

  renderCount(false);
  renderDrawer();
})();

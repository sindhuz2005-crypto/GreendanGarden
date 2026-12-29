/* Greenden - shared script: cart, wishlist, quick view popup, menu, search, newsletter. */
var GD = (function () {
  var CART = 'greenden_cart', WISH = 'greenden_wish';
  function read(k, d) { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } }
  function write(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function inr(n) { return '\u20B9' + Math.round(n).toLocaleString('en-IN'); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  /* ---------- Cart ---------- */
  var Cart = {
    load: function () { return read(CART, []); },
    save: function (items) { write(CART, items); GD.badges(); },
    count: function () { return Cart.load().reduce(function (n, i) { return n + i.qty; }, 0); },
    subtotal: function () { return Cart.load().reduce(function (n, i) { return n + i.qty * i.price; }, 0); },
    add: function (item, qty, silent) {
      var items = Cart.load();
      var f = items.find(function (i) { return i.id === item.id; });
      if (f) f.qty += (qty || 1); else items.push({ id: item.id, name: item.name, price: item.price, img: item.img, qty: qty || 1 });
      Cart.save(items);
      if (!silent) toast('\uD83D\uDED2 ' + item.name + ' added to cart');
    },
    setQty: function (id, q) { Cart.save(Cart.load().map(function (i) { if (i.id === id) i.qty = q; return i; }).filter(function (i) { return i.qty > 0; })); },
    remove: function (id) { Cart.save(Cart.load().filter(function (i) { return i.id !== id; })); },
    clear: function () { Cart.save([]); }
  };

  /* ---------- Wishlist ---------- */
  var Wish = {
    load: function () { return read(WISH, []); },
    has: function (id) { return Wish.load().indexOf(id) !== -1; },
    toggle: function (id, name) {
      var w = Wish.load(), i = w.indexOf(id);
      if (i === -1) { w.push(id); toast('\u2665 ' + (name || 'Item') + ' saved to wishlist'); } else { w.splice(i, 1); }
      write(WISH, w); GD.badges(); GD.syncHearts();
      document.dispatchEvent(new CustomEvent('gd:wish'));
    }
  };

  function toast(msg) {
    var t = document.createElement('div');
    t.textContent = msg;
    t.className = 'fixed bottom-5 right-5 z-[70] max-w-[90vw] translate-y-4 rounded-xl bg-[#0d3b2b] px-5 py-3 text-sm text-white opacity-0 shadow-2xl transition duration-300';
    document.body.appendChild(t);
    requestAnimationFrame(function () { t.classList.remove('translate-y-4', 'opacity-0'); });
    setTimeout(function () { t.classList.add('translate-y-4', 'opacity-0'); setTimeout(function () { t.remove(); }, 300); }, 2000);
  }

  function badges() {
    var c = Cart.count(), w = Wish.load().length;
    document.querySelectorAll('.cart-count').forEach(function (b) { b.textContent = c; b.classList.toggle('hidden', c === 0); });
    document.querySelectorAll('.wish-count').forEach(function (b) { b.textContent = w; b.classList.toggle('hidden', w === 0); });
  }
  function syncHearts() {
    document.querySelectorAll('[data-wish]').forEach(function (b) {
      var card = b.closest('.product'); if (!card) return;
      var on = Wish.has(card.dataset.id);
      b.textContent = on ? '\u2665' : '\u2661';
      b.classList.toggle('text-red-500', on);
      b.classList.toggle('text-gray-600', !on);
      b.setAttribute('aria-pressed', on);
    });
    var mw = document.getElementById('gdModalWish');
    if (mw && mw.dataset.id) { var on2 = Wish.has(mw.dataset.id); mw.textContent = on2 ? '\u2665 Saved' : '\u2661 Wishlist'; mw.classList.toggle('text-red-500', on2); }
  }
  function fromCard(el) {
    var d = el.dataset;
    return { id: d.id, name: d.title, price: Number(d.price), img: d.img };
  }

  /* ---------- Quick view popup ---------- */
  var modal, current = null;
  function buildModal() {
    modal = document.createElement('div');
    modal.id = 'gdModal';
    modal.className = 'fixed inset-0 z-[60] hidden items-center justify-center bg-black/60 p-4';
    modal.innerHTML =
      '<div class="relative grid max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl md:grid-cols-2">' +
      '<button id="gdModalClose" aria-label="Close" class="absolute right-3 top-3 z-10 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-xl shadow hover:bg-white">&times;</button>' +
      '<img id="gdmImg" src="" alt="" class="aspect-[4/5] w-full object-cover md:h-full" />' +
      '<div class="flex flex-col p-6">' +
      '<span id="gdmBadge" class="w-fit rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800"></span>' +
      '<h3 id="gdmTitle" class="mt-3 text-2xl font-bold text-[#0d3b2b]"></h3>' +
      '<p id="gdmRating" class="mt-1 text-sm text-gray-600"></p>' +
      '<p class="mt-3 flex items-baseline gap-2"><span id="gdmPrice" class="text-2xl font-bold text-[#0f4d37]"></span><span id="gdmMrp" class="text-sm text-gray-400 line-through"></span><span id="gdmOff" class="text-sm font-semibold text-emerald-700"></span></p>' +
      '<p id="gdmDesc" class="mt-3 text-sm text-gray-600"></p>' +
      '<dl id="gdmSpecs" class="mt-4 space-y-1 text-sm"></dl>' +
      '<div class="mt-auto flex flex-wrap items-center gap-2 pt-6">' +
      '<div class="flex items-center rounded-lg border"><button id="gdmMinus" type="button" class="h-10 w-10 hover:bg-gray-100">-</button><span id="gdmQty" class="w-8 text-center text-sm">1</span><button id="gdmPlus" type="button" class="h-10 w-10 hover:bg-gray-100">+</button></div>' +
      '<button id="gdmAdd" type="button" class="h-10 flex-1 rounded-lg bg-[#0f4d37] px-4 text-sm font-semibold text-white transition hover:bg-[#0d3b2b]">Add to Cart</button>' +
      '<button id="gdModalWish" type="button" class="h-10 rounded-lg border px-3 text-sm transition hover:bg-gray-50">\u2661 Wishlist</button>' +
      '</div>' +
      '<a id="gdmBuy" href="cart.html" class="mt-2 block rounded-lg bg-black py-2.5 text-center text-sm font-semibold text-white transition hover:bg-gray-800">Buy Now</a>' +
      '</div></div>';
    document.body.appendChild(modal);
    var qty = 1;
    function setQty(n) { qty = Math.max(1, Math.min(20, n)); document.getElementById('gdmQty').textContent = qty; }
    modal.addEventListener('click', function (e) { if (e.target === modal) closeModal(); });
    document.getElementById('gdModalClose').addEventListener('click', closeModal);
    document.getElementById('gdmMinus').addEventListener('click', function () { setQty(qty - 1); });
    document.getElementById('gdmPlus').addEventListener('click', function () { setQty(qty + 1); });
    document.getElementById('gdmAdd').addEventListener('click', function () { if (current) { Cart.add(fromCard(current), qty); closeModal(); } });
    document.getElementById('gdmBuy').addEventListener('click', function () { if (current) Cart.add(fromCard(current), qty, true); });
    document.getElementById('gdModalWish').addEventListener('click', function () { if (current) Wish.toggle(current.dataset.id, current.dataset.title); });
    modal.setQty = setQty;
  }
  function openModal(card) {
    if (!modal) buildModal();
    current = card; var d = card.dataset;
    modal.setQty(1);
    document.getElementById('gdmImg').src = d.img; document.getElementById('gdmImg').alt = d.title;
    document.getElementById('gdmBadge').textContent = d.label;
    document.getElementById('gdmTitle').textContent = d.title;
    document.getElementById('gdmRating').textContent = '\u2605 ' + d.rating + ' (' + d.reviews + ' reviews)';
    document.getElementById('gdmPrice').textContent = inr(d.price);
    document.getElementById('gdmMrp').textContent = inr(d.mrp);
    document.getElementById('gdmOff').textContent = Math.round((1 - d.price / d.mrp) * 100) + '% off';
    document.getElementById('gdmDesc').textContent = d.desc;
    document.getElementById('gdmSpecs').innerHTML = (d.specs || '').split('|').filter(Boolean).map(function (s) {
      var i = s.indexOf(':'); return '<div class="flex gap-2"><dt class="w-20 shrink-0 text-gray-500">' + esc(s.slice(0, i)) + '</dt><dd class="font-medium">' + esc(s.slice(i + 1)) + '</dd></div>';
    }).join('');
    document.getElementById('gdModalWish').dataset.id = d.id;
    syncHearts();
    modal.classList.remove('hidden'); modal.classList.add('flex');
  }
  function closeModal() { if (modal) { modal.classList.add('hidden'); modal.classList.remove('flex'); current = null; } }
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') closeModal(); });

  /* ---------- Delegated clicks (cards) ---------- */
  document.addEventListener('click', function (e) {
    var add = e.target.closest('[data-add]');
    if (add) { var c = add.closest('.product'); if (c) { Cart.add(fromCard(c)); } return; }
    var w = e.target.closest('[data-wish]');
    if (w) { var c2 = w.closest('.product'); if (c2) Wish.toggle(c2.dataset.id, c2.dataset.title); return; }
    var q = e.target.closest('.product');
    if (q && !e.target.closest('a')) openModal(q);
  });

  /* ---------- Menu, search, newsletter ---------- */
  document.addEventListener('DOMContentLoaded', function () {
    badges(); syncHearts();
    var mb = document.getElementById('menuBtn');
    if (mb) mb.addEventListener('click', function () {
      var m = document.getElementById('mobileMenu'); m.classList.toggle('hidden'); m.classList.toggle('flex');
    });
    document.querySelectorAll('.nav-search').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var q = f.querySelector('input').value.trim();
        if (document.body.dataset.page === 'products') return; // products page filters live
        location.href = 'products.html' + (q ? '?q=' + encodeURIComponent(q) : '');
      });
    });
    document.querySelectorAll('.join-form').forEach(function (f) {
      f.addEventListener('submit', function (e) {
        e.preventDefault();
        var input = f.querySelector('input'), msg = f.parentElement.querySelector('.join-msg');
        var ok = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(input.value.trim());
        msg.textContent = ok ? 'Welcome to the Plant Club! \uD83C\uDF3F' : 'Please enter a valid email address.';
        msg.classList.remove('hidden'); msg.classList.toggle('text-red-300', !ok); msg.classList.toggle('text-emerald-300', ok);
        if (ok) { var s = read('greenden_subscribers', []); s.push({ email: input.value.trim(), date: new Date().toISOString() }); write('greenden_subscribers', s); send('newsletter', { email: input.value.trim() }); input.value = ''; }
      });
    });
  });
  window.addEventListener('pageshow', function () { badges(); syncHearts(); });


  /* Send a submission to the local Greenden server so it prints in the terminal. Calls cb(true/false). */
  function send(type, data, cb) {
    var url = /^https?:$/.test(location.protocol) ? '/api/message' : 'http://localhost:3000/api/message';
    try {
      fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify({ type: type, data: data }) })
        .then(function (r) { cb && cb(r.ok); }).catch(function () { cb && cb(false); });
    } catch (e) { cb && cb(false); }
  }

  return { send: send, Cart: Cart, Wish: Wish, inr: inr, esc: esc, toast: toast, badges: badges, syncHearts: syncHearts, read: read, write: write };
})();

/* Greenden - cart + checkout page (demo payment, nothing is charged or sent anywhere). */
(function () {
  var Cart = GD.Cart, inr = GD.inr, esc = GD.esc;
  var $ = function (id) { return document.getElementById(id); };
  var discountPct = 0, FREE_SHIP = 999, SHIP = 59, COD_FEE = 49;
  var payVal = function () { return document.querySelector('input[name=pay]:checked').value; };

  function totals() {
    var sub = Cart.subtotal(), disc = Math.round(sub * discountPct);
    var ship = sub === 0 || sub >= FREE_SHIP ? 0 : SHIP;
    var cod = payVal() === 'cod' ? COD_FEE : 0;
    return { sub: sub, disc: disc, ship: ship, cod: cod, total: sub - disc + ship + cod };
  }
  function render() {
    var items = Cart.load(), empty = items.length === 0;
    $('emptyBox').classList.toggle('hidden', !empty);
    $('checkout').classList.toggle('hidden', empty);
    $('checkout').classList.toggle('grid', !empty);
    if (empty) return;
    $('rows').innerHTML = items.map(function (i) {
      return '<div class="flex items-center gap-4 py-4">' +
        '<img src="' + esc(i.img) + '" alt="' + esc(i.name) + '" class="h-24 w-20 rounded-lg object-cover" />' +
        '<div class="flex-1"><p class="font-semibold">' + esc(i.name) + '</p><p class="text-sm text-gray-600">' + inr(i.price) + '</p>' +
        '<div class="mt-2 flex items-center gap-2">' +
        '<button type="button" data-dec="' + esc(i.id) + '" class="h-7 w-7 rounded border hover:bg-gray-100">-</button>' +
        '<span class="w-6 text-center text-sm">' + i.qty + '</span>' +
        '<button type="button" data-inc="' + esc(i.id) + '" class="h-7 w-7 rounded border hover:bg-gray-100">+</button>' +
        '<button type="button" data-del="' + esc(i.id) + '" class="ml-3 text-xs text-red-600 hover:underline">Remove</button></div></div>' +
        '<p class="font-semibold">' + inr(i.price * i.qty) + '</p></div>';
    }).join('');
    var t = totals();
    $('sSub').textContent = inr(t.sub);
    $('sDisc').textContent = '-' + inr(t.disc);
    $('sDiscRow').classList.toggle('hidden', t.disc === 0); $('sDiscRow').classList.toggle('flex', t.disc !== 0);
    $('sShip').textContent = t.ship === 0 ? 'FREE' : inr(t.ship);
    $('sCodRow').classList.toggle('hidden', t.cod === 0); $('sCodRow').classList.toggle('flex', t.cod !== 0);
    $('sTotal').textContent = inr(t.total);
    $('shipNote').textContent = t.sub >= FREE_SHIP ? 'You get free shipping on this order.' : 'Add ' + inr(FREE_SHIP - t.sub) + ' more for free shipping.';
    $('payBtn').textContent = payVal() === 'cod' ? 'Place Order - ' + inr(t.total) : 'Pay ' + inr(t.total);
  }

  $('rows').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var items = Cart.load(), find = function (id) { return items.find(function (i) { return i.id === id; }); };
    if (b.dataset.inc) Cart.setQty(b.dataset.inc, find(b.dataset.inc).qty + 1);
    if (b.dataset.dec) Cart.setQty(b.dataset.dec, find(b.dataset.dec).qty - 1);
    if (b.dataset.del) Cart.remove(b.dataset.del);
    render();
  });
  $('applyCoupon').addEventListener('click', function () {
    var code = $('coupon').value.trim().toUpperCase(), msg = $('couponMsg');
    if (code === 'GREEN10') { discountPct = 0.1; msg.textContent = 'Coupon applied: 10% off'; msg.className = 'mt-2 text-xs text-emerald-700'; }
    else { discountPct = 0; msg.textContent = 'Invalid coupon code'; msg.className = 'mt-2 text-xs text-red-600'; }
    render();
  });
  document.querySelectorAll('input[name=pay]').forEach(function (r) {
    r.addEventListener('change', function () {
      ['card', 'upi', 'cod'].forEach(function (k) { $('panel-' + k).classList.toggle('hidden', r.value !== k); });
      render();
    });
  });
  $('cardNo').addEventListener('input', function (e) { e.target.value = e.target.value.replace(/\D/g, '').slice(0, 16).replace(/(.{4})/g, '$1 ').trim(); });
  $('exp').addEventListener('input', function (e) { var v = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = v.length > 2 ? v.slice(0, 2) + '/' + v.slice(2) : v; });
  ['phone', 'pin', 'cvv'].forEach(function (id) { $(id).addEventListener('input', function (e) { e.target.value = e.target.value.replace(/\D/g, ''); }); });

  function luhn(num) {
    var sum = 0, dbl = false;
    for (var i = num.length - 1; i >= 0; i--) { var d = parseInt(num[i], 10); if (dbl) { d *= 2; if (d > 9) d -= 9; } sum += d; dbl = !dbl; }
    return sum % 10 === 0;
  }
  function validate() {
    var v = function (id) { return $(id).value.trim(); };
    if (!v('name') || !v('address') || !v('city') || !v('state')) return 'Please fill in all delivery details.';
    if (!/^[6-9]\d{9}$/.test(v('phone'))) return 'Enter a valid 10-digit mobile number.';
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v('email'))) return 'Enter a valid email address.';
    if (!/^\d{6}$/.test(v('pin'))) return 'Enter a valid 6-digit pincode.';
    var pay = payVal();
    if (pay === 'card') {
      var num = v('cardNo').replace(/\s/g, '');
      if (!v('cardName')) return 'Enter the name on the card.';
      if (num.length !== 16 || !luhn(num)) return 'Enter a valid 16-digit card number.';
      var m = v('exp').match(/^(\d{2})\/(\d{2})$/);
      if (!m || +m[1] < 1 || +m[1] > 12) return 'Enter expiry as MM/YY.';
      var now = new Date();
      if (2000 + +m[2] < now.getFullYear() || (2000 + +m[2] === now.getFullYear() && +m[1] < now.getMonth() + 1)) return 'This card has expired.';
      if (!/^\d{3,4}$/.test(v('cvv'))) return 'Enter a valid CVV.';
    }
    if (pay === 'upi' && !/^[\w.\-]{2,}@[a-zA-Z]{2,}$/.test(v('upiId'))) return 'Enter a valid UPI ID (name@bank).';
    return '';
  }
  $('orderForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var err = validate();
    $('err').textContent = err; $('err').classList.toggle('hidden', !err);
    if (err) return;
    var btn = $('payBtn'); btn.disabled = true;
    btn.innerHTML = '<span class="h-5 w-5 animate-spin rounded-full border-2 border-white border-t-transparent"></span> Processing payment...';
    setTimeout(function () {
      var pay = payVal(), t = totals(), items = Cart.load();
      var id = 'GD' + Date.now().toString().slice(-7) + Math.floor(Math.random() * 90 + 10);
      var eta = new Date(Date.now() + 5 * 86400000).toDateString();
      var order = { id: id, date: new Date().toISOString(), items: items, total: t.total, pay: pay, name: $('name').value.trim(), email: $('email').value.trim() };
      var all = GD.read('greenden_orders', []); all.push(order); GD.write('greenden_orders', all);
      GD.send('order', { id: id, name: order.name, email: order.email, items: items.map(function (i) { return i.name + ' x ' + i.qty; }), total: t.total, payment: pay });
      $('oId').textContent = id; $('oName').textContent = order.name; $('oEmail').textContent = order.email;
      $('oPay').textContent = pay === 'card' ? 'Card (paid)' : pay === 'upi' ? 'UPI (paid)' : 'Cash on Delivery';
      $('oTotal').textContent = inr(t.total); $('oEta').textContent = eta;
      $('oItems').innerHTML = items.map(function (i) { return '<li>' + esc(i.name) + ' x ' + i.qty + '</li>'; }).join('');
      Cart.clear();
      $('checkout').classList.add('hidden'); $('checkout').classList.remove('grid');
      $('title').textContent = 'Order Confirmed';
      $('success').classList.remove('hidden');
      window.scrollTo(0, 0);
    }, 1600);
  });
  render();
})();

/* Greenden - home page: contact form. */
(function () {
  var f = document.getElementById('contactForm'); if (!f) return;
  var msg = document.getElementById('cfMsg');
  function show(text, ok) { msg.textContent = text; msg.classList.remove('hidden'); msg.classList.toggle('text-red-600', !ok); msg.classList.toggle('text-emerald-700', ok); }
  f.addEventListener('submit', function (e) {
    e.preventDefault();
    var g = function (id) { return document.getElementById(id).value.trim(); };
    if (!g('cfFullName') || !g('cfMessage')) { show('Please enter your name and message.', false); return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(g('cfEmailAddress'))) { show('Please enter a valid email address.', false); return; }
    var all = GD.read('greenden_queries', []);
    var q = { name: g('cfFullName'), email: g('cfEmailAddress'), address: g('cfAddressStreet'), city: g('cfCity'), country: g('cfCountryRegion'), state: g('cfStateProvince'), zip: g('cfZipcode'), message: g('cfMessage'), date: new Date().toISOString() };
    all.push(q);
    GD.write('greenden_queries', all);
    f.reset();
    show('Thank you! We have received your query and will get back to you soon.', true);
    GD.send('contact', q, function (ok) {
      if (!ok) show('Thank you! Your message is saved on this device. (Run the Greenden server - start.bat - to see messages in the terminal.)', true);
    });
  });
})();

/* Planting video popup. */
(function () {
  var btn = document.getElementById('watchBtn'), modal = document.getElementById('videoModal'), v = document.getElementById('gdVideo');
  if (!btn || !modal || !v) return;
  function open() { modal.classList.remove('hidden'); modal.classList.add('flex'); var p = v.play(); if (p && p.catch) p.catch(function () {}); }
  function close() { v.pause(); modal.classList.add('hidden'); modal.classList.remove('flex'); }
  btn.addEventListener('click', open);
  document.getElementById('videoClose').addEventListener('click', close);
  modal.addEventListener('click', function (e) { if (e.target === modal) close(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') close(); });
})();

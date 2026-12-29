/* Greenden - products page: category tabs, sub-category chips, tag filters, search, sort, show more. */
(function () {
  var C = window.GD_CATS;
  var grid = document.getElementById('grid');
  var cards = [].slice.call(grid.children);
  var PAGE = 24;
  var params = new URLSearchParams(location.search);
  var state = {
    g: params.get('g') || 'all', cat: params.get('cat') || '', q: params.get('q') || '',
    sort: params.get('sort') || 'featured', tags: (params.get('tag') || '').split(',').filter(Boolean),
    wish: params.get('wish') === '1', n: PAGE
  };
  if (state.cat) { var c0 = cards.find(function (c) { return c.dataset.sub === state.cat; }); if (c0) state.g = c0.dataset.group; }
  var BASE = 'flex h-11 w-full items-center justify-center truncate rounded-full border px-3 text-center text-sm transition ';
  var ON = 'border-[#0f4d37] bg-[#0f4d37] text-white';
  var OFF = 'border-gray-300 bg-white text-gray-700 hover:border-[#0f4d37] hover:text-[#0f4d37]';
  var $ = function (id) { return document.getElementById(id); };

  function chip(label, active, onClick, extra) {
    var b = document.createElement('button');
    b.type = 'button'; b.textContent = label; b.title = label;
    b.className = BASE + (active ? ON : OFF) + (extra || '');
    b.addEventListener('click', onClick);
    return b;
  }
  function renderControls() {
    var gt = $('groupTabs'); gt.innerHTML = '';
    gt.appendChild(chip('All Products', state.g === 'all', function () { state.g = 'all'; state.cat = ''; state.n = PAGE; run(); }, ' font-semibold'));
    Object.keys(C.groups).forEach(function (g) {
      gt.appendChild(chip(C.groups[g].label, state.g === g, function () { state.g = g; state.cat = ''; state.n = PAGE; run(); }, ' font-semibold'));
    });
    var sc = $('subChips'); sc.innerHTML = '';
    if (state.g !== 'all') {
      sc.appendChild(chip('All ' + C.groups[state.g].label, !state.cat, function () { state.cat = ''; state.n = PAGE; run(); }));
      C.groups[state.g].subs.forEach(function (s) {
        sc.appendChild(chip(s[1], state.cat === s[0], function () { state.cat = s[0]; state.n = PAGE; run(); }));
      });
    }
    $('subWrap').classList.toggle('hidden', state.g === 'all');
    var tc = $('tagChips'); tc.innerHTML = '';
    var showTags = state.g === 'all' || state.g === 'plants';
    C.tags.forEach(function (t) {
      tc.appendChild(chip(t[1], state.tags.indexOf(t[0]) !== -1, function () {
        var i = state.tags.indexOf(t[0]); if (i === -1) state.tags.push(t[0]); else state.tags.splice(i, 1); state.n = PAGE; run();
      }, ''));
    });
    tc.appendChild(chip('\u2665 Wishlist', state.wish, function () { state.wish = !state.wish; state.n = PAGE; run(); }, ''));
    if (!showTags) { /* tags only apply to plants; keep wishlist chip usable */ [].slice.call(tc.children).forEach(function (b, i) { if (i < C.tags.length) b.classList.add('hidden'); }); }
  }
  function matches(c) {
    var d = c.dataset;
    if (state.g !== 'all' && d.group !== state.g) return false;
    if (state.cat && d.sub !== state.cat) return false;
    if (state.q && d.name.indexOf(state.q.toLowerCase()) === -1 && d.search.indexOf(state.q.toLowerCase()) === -1) return false;
    var tg = d.tags.split(' ');
    for (var i = 0; i < state.tags.length; i++) if (tg.indexOf(state.tags[i]) === -1) return false;
    if (state.wish && !GD.Wish.has(d.id)) return false;
    return true;
  }
  var sorters = {
    featured: function (a, b) { return b.dataset.pop - a.dataset.pop; },
    'price-asc': function (a, b) { return a.dataset.price - b.dataset.price; },
    'price-desc': function (a, b) { return b.dataset.price - a.dataset.price; },
    rating: function (a, b) { return b.dataset.rating - a.dataset.rating || b.dataset.reviews - a.dataset.reviews; },
    name: function (a, b) { return a.dataset.name.localeCompare(b.dataset.name); }
  };
  function updateUrl() {
    var p = new URLSearchParams();
    if (state.g !== 'all' && !state.cat) p.set('g', state.g);
    if (state.cat) p.set('cat', state.cat);
    if (state.q) p.set('q', state.q);
    if (state.tags.length) p.set('tag', state.tags.join(','));
    if (state.sort !== 'featured') p.set('sort', state.sort);
    if (state.wish) p.set('wish', '1');
    try { history.replaceState(null, '', location.pathname + (p.toString() ? '?' + p : '')); } catch (e) {}
  }
  function run() {
    renderControls();
    var list = cards.filter(matches).sort(sorters[state.sort] || sorters.featured);
    var keep = {}; list.forEach(function (c, i) { keep[c.dataset.id] = i; });
    var frag = document.createDocumentFragment();
    list.forEach(function (c, i) { c.classList.toggle('hidden', i >= state.n); frag.appendChild(c); });
    cards.forEach(function (c) { if (!(c.dataset.id in keep)) { c.classList.add('hidden'); frag.appendChild(c); } });
    grid.appendChild(frag);
    $('count').textContent = list.length + (list.length === 1 ? ' product' : ' products');
    $('empty').classList.toggle('hidden', list.length !== 0);
    $('more').classList.toggle('hidden', list.length <= state.n);
    $('moreBtn').textContent = 'Show more (' + Math.min(PAGE, list.length - state.n) + ' of ' + (list.length - state.n) + ' remaining)';
    var title = state.cat ? (cards.find(function (c) { return c.dataset.sub === state.cat; }) || { dataset: { label: 'Products' } }).dataset.label : (state.g === 'all' ? 'Our Products' : C.groups[state.g].label);
    $('pageTitle').textContent = title;
    $('sortSel').value = state.sort;
    document.querySelectorAll('.nav-search input').forEach(function (i) { if (i.value !== state.q) i.value = state.q; });
    updateUrl();
  }
  $('moreBtn').addEventListener('click', function () { state.n += PAGE; run(); });
  $('sortSel').addEventListener('change', function (e) { state.sort = e.target.value; run(); });
  $('clearBtn').addEventListener('click', function () { state.g = 'all'; state.cat = ''; state.q = ''; state.tags = []; state.wish = false; state.n = PAGE; run(); });
  document.querySelectorAll('.nav-search input').forEach(function (i) {
    i.addEventListener('input', function (e) { state.q = e.target.value.trim(); state.n = PAGE; run(); });
  });
  document.addEventListener('gd:wish', function () { if (state.wish) run(); });
  run();
})();

/* Garage mode: rotating cars, each with an editable service card. */
(function () {
  var cars = App.config.cars, views = [], current = 0, timer = null, editing = null, spinning = false, lastPick = -1;
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function el(tag, cls, parent, text) {
    var n = document.createElement(tag);
    if (cls) { n.className = cls; }
    if (text) { n.textContent = text; }
    if (parent) { parent.appendChild(n); }
    return n;
  }
  function parseDate(s) { /* local time; new Date('2026-01-02') would be UTC and can show the day before */
    var p = /^(\d{4})-(\d{2})-(\d{2})$/.exec(s || '');
    return p ? new Date(+p[1], p[2] - 1, +p[3]) : null;
  }
  function ago(d) {
    var now = new Date(), days = Math.round((new Date(now.getFullYear(), now.getMonth(), now.getDate()) - d) / 86400000);
    var months = (now.getFullYear() - d.getFullYear()) * 12 + now.getMonth() - d.getMonth() - (now.getDate() < d.getDate() ? 1 : 0);
    if (days <= 0) { return 'today'; }
    if (days === 1) { return 'yesterday'; }
    if (months < 1) { return days + ' days ago'; }
    if (months < 24) { return months + (months === 1 ? ' month ago' : ' months ago'); }
    return Math.floor(months / 12) + ' years ago';
  }
  function commas(n) { return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }

  function build(car, i) {
    var v = { car: car, photos: car.photos.slice(), next: 0 };
    v.root = el('article', 'car', App.$('cars'));
    var cover = el('div', 'covered', v.root);
    cover.innerHTML = '<svg viewBox="0 0 1000 360" aria-hidden="true"><ellipse cx="500" cy="332" rx="470" ry="20" fill="#000" opacity=".5"/>' +
      '<g fill="#08090a"><circle cx="232" cy="284" r="46"/><circle cx="772" cy="284" r="46"/></g>' +
      '<path class="sheet" d="' + car.cover + '"/></svg>';
    v.img = el('img', 'photo', v.root);
    v.img.alt = '';
    v.img.onload = function () { v.img.className = 'photo on'; };
    v.img.onerror = function () {
      v.photos.splice(v.photos.indexOf(v.trying), 1);
      v.img.className = 'photo';
      nextPhoto(v);
    };
    var foot = el('div', 'foot', v.root), title = el('div', 'title', foot);
    v.label = el('p', 'label', title, car.sub);
    el('h1', '', title, car.name);
    v.card = el('button', 'service', foot);
    v.card.type = 'button';
    v.card.onclick = function () { openEditor(car); };
    var dot = el('button', '', App.$('dots'));
    dot.type = 'button';
    dot.setAttribute('aria-label', car.name);
    dot.onclick = function () { if (!spinning && !settling) { go(i); } };
    v.dot = dot;
    views.push(v);
    fillCard(v);
    nextPhoto(v);
  }
  function nextPhoto(v) {
    if (!v.photos.length) { return; }
    var src = v.photos[v.next++ % v.photos.length];
    if (src === v.trying) { return; }
    v.trying = src;
    v.img.src = src;
  }

  function fillCard(v) {
    var s = App.store.get('service.' + v.car.id) || {}, d = parseDate(s.date);
    v.card.innerHTML = '';
    el('span', 'k', v.card, 'Last oil change');
    el('span', 'v', v.card, d ? MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear() : 'Tap to add');
    if (d) { el('span', 'note', v.card, ago(d)); }
    if (s.miles) { el('span', 'v miles', v.card, commas(s.miles) + ' mi'); }
  }

  function go(i, holdMs) {
    var j;
    i = (i + views.length) % views.length;
    if (i !== current) { views[current].label.textContent = views[current].car.sub; } /* clear an old "Today it's the" */
    current = i;
    for (j = 0; j < views.length; j++) {
      views[j].root.className = 'car' + (j === current ? ' on' : '');
      views[j].dot.className = j === current ? 'on' : '';
    }
    fillCard(views[current]); /* keeps "3 months ago" fresh */
    clearTimeout(timer);
    timer = setTimeout(rotate, holdMs || App.config.carMs);
  }
  function rotate() {
    if (App.overlayOpen()) { timer = setTimeout(rotate, App.config.carMs); return; }
    var leaving = views[current];
    go(current + 1);
    setTimeout(function () { if (views[current] !== leaving) { nextPhoto(leaving); } }, 2000);
  }

  /* Which car today? Good weather favors the S2000, bad weather counts against it, and snow or ice rules it out.
     The same car never comes up twice in a row. */
  App.carOdds = function (last) {
    var w = App.weatherNow;
    return cars.map(function (c, i) {
      if (i === last) { return 0; }
      if (c.id !== 's2000' || !w) { return 1; }
      return w.tone === 'yes' ? 2 : (w.word === 'Leave it in the garage' ? 0 : (w.tone === 'no' ? 0.5 : 1));
    });
  };
  function choose() {
    var odds = App.carOdds(lastPick), total = 0, i, r;
    for (i = 0; i < odds.length; i++) { total += odds[i]; }
    r = Math.random() * total;
    for (i = 0; i < odds.length; i++) { r -= odds[i]; if (odds[i] && r < 0) { return i; } }
    return odds.indexOf(Math.max.apply(null, odds));
  }
  App.$('which-car').onclick = function () {
    if (spinning || settling) { return; }
    var pick = choose(), n = views.length, steps = 3 * n + (pick - current + n) % n, step = 0;
    spinning = true;
    lastPick = pick;
    App.$('cars').className = 'spin';
    App.$('which-car').disabled = true;
    (function next() {
      step++;
      go(current + 1, App.config.pickMs);
      if (step < steps) { setTimeout(next, 70 + 330 * Math.pow(step / steps, 3)); return; }
      var v = views[current], w = App.weatherNow;
      v.label.textContent = v.car.id === 's2000' && w && w.tone === 'yes' ? w.word + ', so take the' : 'Today, take the';
      App.$('cars').className = 'picked';
      App.$('which-car').disabled = false;
      spinning = false;
      setTimeout(function () { if (!spinning) { App.$('cars').className = ''; } }, 700);
    }());
  };

  /* Swipe between cars: the picture follows the finger, then slides over or springs back */
  var drag = null, settling = false, garage = App.$('garage');
  function neighbor(dx) { return (current + (dx < 0 ? 1 : -1) + views.length) % views.length; }
  function slide(view, x, moving) {
    var s = view.root.style;
    s.transition = moving ? 'transform .34s cubic-bezier(.2,.8,.2,1)' : 'none';
    s.opacity = 1; s.visibility = 'visible';
    s.transform = 'translate3d(' + x + 'px,0,0)';
  }
  function settle(view) { view.root.style.cssText = ''; }

  garage.addEventListener('pointerdown', function (e) {
    if (!e.isPrimary || spinning || settling || views.length < 2) { return; }
    drag = { x: e.clientX, y: e.clientY, at: Date.now(), dx: 0, on: false, side: -1 };
  });
  window.addEventListener('pointermove', function (e) {
    var dx, side, w = window.innerWidth;
    if (!drag || !e.isPrimary) { return; }
    dx = e.clientX - drag.x;
    if (!drag.on) {
      if (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - drag.y)) { return; } /* still a tap, or up and down */
      if (spinning) { drag = null; return; }
      drag.on = true;
      clearTimeout(timer);
    }
    drag.dx = dx;
    side = neighbor(dx);
    if (drag.side !== -1 && drag.side !== side) { settle(views[drag.side]); }
    drag.side = side;
    slide(views[current], dx, false);
    slide(views[side], dx + (dx < 0 ? w : -w), false);
  });
  function release(e) {
    var d = drag, w = window.innerWidth, from, to, far;
    if (!d || (e && !e.isPrimary)) { return; }
    drag = null;
    if (!d.on) { return; }
    swallowClick();
    far = e.type === 'pointerup' && (Math.abs(d.dx) > w * 0.22 || (Math.abs(d.dx) > 36 && Date.now() - d.at < 300)); /* a drag, or a quick flick */
    from = views[current]; to = views[d.side];
    settling = true;
    slide(from, far ? (d.dx < 0 ? -w : w) : 0, true);
    slide(to, far ? 0 : (d.dx < 0 ? w : -w), true);
    setTimeout(function () {
      App.$('cars').className = 'spin'; /* swap without a fade */
      go(far ? d.side : current, far ? App.config.pickMs : 0);
      settle(from); settle(to);
      settling = false;
      setTimeout(function () { if (!spinning) { App.$('cars').className = ''; } }, 60);
    }, 360);
  }
  window.addEventListener('pointerup', release);
  window.addEventListener('pointercancel', release);
  /* A swipe that starts on a button must not press it */
  function swallowClick() {
    function stop(e) { e.stopPropagation(); e.preventDefault(); }
    garage.addEventListener('click', stop, true);
    setTimeout(function () { garage.removeEventListener('click', stop, true); }, 80);
  }

  function openEditor(car) {
    var s = App.store.get('service.' + car.id) || {};
    editing = car;
    App.$('service-name').textContent = car.name;
    App.$('service-date').value = s.date || '';
    App.$('service-miles').value = s.miles || '';
    App.$('service-msg').textContent = '';
    App.$('service').hidden = false;
  }
  function closeEditor() {
    if (document.activeElement) { document.activeElement.blur(); }
    App.$('service').hidden = true;
    go(current);
  }
  App.$('service-cancel').onclick = closeEditor;
  App.$('service').getElementsByTagName('form')[0].onsubmit = function (e) {
    e.preventDefault();
    var date = App.$('service-date').value, d = parseDate(date);
    var miles = App.$('service-miles').value.replace(/[,\s]/g, '');
    var bad = '';
    if (date && !d) { bad = 'That date doesn\u2019t look right.'; }
    else if (d && d > new Date()) { bad = 'That date is in the future.'; }
    else if (miles && !/^\d{1,7}$/.test(miles)) { bad = 'Mileage should be numbers only.'; }
    else if (!App.store.set('service.' + editing.id, { date: date, miles: miles ? +miles : null })) { bad = 'The iPad wouldn\u2019t save that.'; }
    if (bad) { App.$('service-msg').textContent = bad; return; }
    closeEditor();
  };

  App.startGarage = function () {
    for (var i = 0; i < cars.length; i++) { build(cars[i], i); }
    go(0);
  };
}());

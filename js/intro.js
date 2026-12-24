/* Startup sequence and the Christmas message.
   Everything on the gauge is drawn by draw(ms), so any moment can be checked with App.startupFrame(ms). */
(function () {
  var TAU = Math.PI * 2, MAX = 9000, REDLINE = 8000; /* AP2 (2.2L F22C1) redline */
  var FONT = '-apple-system, "SF Pro Display", "Helvetica Neue", Arial, sans-serif';
  var canvas = App.$('tach').getElementsByTagName('canvas')[0], ctx = canvas.getContext('2d');
  /* Honda mark, on a 24x24 grid (Simple Icons) */
  var LOGO = 'M23.902 6.87c-.33-3.218-2.47-3.895-4.354-4.204-.946-.16-2.63-.3-3.716-.34-.946-.06-3.168-.09-3.835-.09-.657 0-2.89.03-3.835.09-1.076.04-2.77.18-3.716.34C2.563 2.985.42 3.66.092 6.87c-.08.877-.1 2.023-.09 3.248.03 2.031.2 3.406.3 4.363.07.657.338 2.62.687 3.636.478 1.395.916 1.803 1.424 2.222.937.757 2.471.996 2.79 1.056 1.733.31 5.24.368 6.784.368 1.544 0 5.05-.05 6.784-.368.329-.06 1.863-.29 2.79-1.056.508-.419.946-.827 1.424-2.222.35-1.016.628-2.979.698-3.636.1-.957.279-2.332.299-4.363.04-1.225.01-2.371-.08-3.248m-1.176 5.4c-.19 2.57-.418 4.104-.747 5.22-.29.976-.637 1.623-1.165 2.092-.867.787-2.063.956-2.76 1.056-1.514.23-4.055.3-6.057.3-2.002 0-4.543-.08-6.057-.3-.697-.1-1.893-.269-2.76-1.056-.518-.469-.876-1.126-1.155-2.093-.329-1.105-.558-2.65-.747-5.22-.11-1.543-.09-4.054.08-5.4.258-2.011 1.255-3.018 3.387-3.396.996-.18 2.34-.31 3.606-.37 1.016-.07 2.7-.1 3.636-.09.936-.01 2.62.03 3.636.09 1.275.06 2.61.19 3.606.37 2.142.378 3.139 1.395 3.388 3.397.199 1.345.229 3.856.11 5.4m-5.202-8.39c-.548 2.462-.767 3.588-1.216 5.37-.428 1.715-.767 3.298-1.335 4.065-.587.777-1.365.947-1.893 1.006-.279.03-.478.04-1.066.05-.596 0-.796-.02-1.075-.05-.528-.06-1.315-.229-1.892-1.006-.578-.767-.907-2.35-1.335-4.064-.47-1.773-.678-2.91-1.236-5.37 0 0-.548.02-.797.04-.329.02-.588.05-.867.09.343 5.372.692 11.079 1.126 16.13a21.983 21.983 0 002.39.169c.33-1.266.748-3.02 1.207-3.767.378-.608.966-.677 1.295-.717.518-.07.956-.08 1.165-.08.2-.01.637 0 1.165.08.33.05.917.11 1.295.717.47.747.877 2.5 1.206 3.766 0 0 .358-.01 1.165-.05.41-.018.82-.058 1.226-.12.458-5.39.785-10.728 1.126-16.128-.28-.04-.538-.07-.867-.09-.23-.02-.787-.04-.787-.04z', logo = null, afterXmas = null;

  /* Timeline, in ms */
  var T = { snap: 1450, logo: 1700, dock: 2750, ring: 2900, rev: 3400, peak: 4350, fall: 4650, idle: 5650, end: 5850 };

  function clamp(x) { return x < 0 ? 0 : (x > 1 ? 1 : x); }
  function part(ms, from, to) { return clamp((ms - from) / (to - from)); }
  function outCubic(p) { return 1 - Math.pow(1 - p, 3); }
  function inCubic(p) { return p * p * p; }
  function inOut(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function spring(p) { return p >= 1 ? 1 : 1 - Math.exp(-6.5 * p) * Math.cos(7.5 * p); }
  function mix(a, b, p) { return a + (b - a) * p; }
  function white(a) { return 'rgba(255,255,255,' + a.toFixed(3) + ')'; }

  function glow(x, y, r, rgb, a) {
    if (a <= 0 || r <= 0) { return; }
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a.toFixed(3) + ')');
    g.addColorStop(0.4, 'rgba(' + rgb + ',' + (a * 0.32).toFixed(3) + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  function stroke(x1, y1, x2, y2, w, style) {
    ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2);
    ctx.lineWidth = w; ctx.strokeStyle = style; ctx.stroke();
  }
  function box(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  /* Inline-four seen from the side: 1 and 4 rise together while 2 and 3 fall, firing 1-3-4-2 */
  var FIRES_AT = [0, 3, 1, 2]; /* half-turns after cylinder 1 */
  function engine(ms) {
    var show = outCubic(part(ms, 80, 450)), snap = inCubic(part(ms, T.snap, T.logo));
    if (!show || snap >= 1) { return; }
    var s = ms / 1000, turn = 4 * s + 7.5 * s * s, i, x, up, top, pin, since, fire, g;
    ctx.save();
    ctx.scale(1 - snap, 1 - snap);
    ctx.globalAlpha = show * (1 - snap * 0.4);
    ctx.lineCap = 'butt';
    g = ctx.createLinearGradient(0, 58, 0, 72);               /* crankshaft */
    g.addColorStop(0, '#d9dde2'); g.addColorStop(1, '#3a3e44');
    ctx.fillStyle = g;
    box(-128, 60, 256, 9, 4); ctx.fill();
    for (i = 0; i < 4; i++) {
      x = -87 + i * 58;
      up = Math.cos(turn + (i === 1 || i === 2 ? Math.PI : 0));
      top = -50 - 20 * up; pin = 64.5 - 20 * up;
      /* time since this cylinder last fired, in half-turns out of a four-stroke cycle */
      since = ((turn / Math.PI - FIRES_AT[i]) % 4 + 4) % 4;
      fire = since < 1 ? Math.pow(1 - since, 2) : 0;
      glow(x, top - 6, 46, '255,176,92', 0.9 * fire);
      glow(x, top - 4, 20, '255,255,255', 0.9 * fire);
      box(x - 25, -86, 50, 98, 7);                            /* cylinder */
      ctx.lineWidth = 1.1; ctx.strokeStyle = white(0.22); ctx.stroke();
      ctx.beginPath();                                        /* twin cams, at half crank speed */
      [-12, 12].forEach(function (dx) {
        var a = turn / 2 + i * Math.PI / 2 + (dx > 0 ? 0.9 : 0), cx = x + dx, cy = -103;
        ctx.moveTo(cx + 6, cy); ctx.arc(cx, cy, 6, 0, TAU);
        ctx.moveTo(cx + Math.cos(a) * 6 + 3.4, cy + Math.sin(a) * 6);
        ctx.arc(cx + Math.cos(a) * 6, cy + Math.sin(a) * 6, 3.4, 0, TAU);
      });
      ctx.fillStyle = '#7d848e'; ctx.fill();
      ctx.fillStyle = '#50555d';                              /* crank webs and counterweight */
      box(x - 13, Math.min(pin, 64.5) - 7, 6, Math.abs(pin - 64.5) + 14, 3); ctx.fill();
      box(x + 7, Math.min(pin, 64.5) - 7, 6, Math.abs(pin - 64.5) + 14, 3); ctx.fill();
      g = ctx.createLinearGradient(x - 5, 0, x + 5, 0);       /* rod */
      g.addColorStop(0, '#8b929c'); g.addColorStop(0.4, '#e9ecf0'); g.addColorStop(1, '#646a73');
      ctx.fillStyle = g;
      box(x - 4, top + 18, 8, pin - top - 18, 3); ctx.fill();
      box(x - 8, pin - 7, 16, 14, 5); ctx.fill();
      g = ctx.createLinearGradient(x - 22, 0, x + 22, 0);     /* piston */
      g.addColorStop(0, '#4a4f57'); g.addColorStop(0.3, '#fff'); g.addColorStop(0.62, '#a3a9b2'); g.addColorStop(1, '#30343a');
      ctx.fillStyle = g;
      box(x - 22, top, 44, 31, 4); ctx.fill();
      stroke(x - 22, top + 6, x + 22, top + 6, 1.3, 'rgba(0,0,0,.6)');
      stroke(x - 22, top + 10.5, x + 22, top + 10.5, 1.3, 'rgba(0,0,0,.6)');
    }
    ctx.restore();
  }

  /* The mark lands, catches the light, then docks inside the gauge */
  function badge(ms) {
    var p = part(ms, T.logo - 40, T.logo + 850), dock = inOut(part(ms, T.dock, T.ring + 450)), size, g, s;
    if (p <= 0) { return; }
    size = mix(0.72, 1, spring(p)) * mix(142, 44, dock);
    ctx.save();
    ctx.globalAlpha = clamp(p * 5);
    ctx.translate(0, mix(0, -24, dock));
    ctx.scale(size / 24, size / 24);
    ctx.translate(-12, -11.4);
    if (!logo) { logo = new Path2D(LOGO); }
    g = ctx.createLinearGradient(0, 2, 0, 21);
    g.addColorStop(0, '#fff'); g.addColorStop(0.45, '#d3d7dd'); g.addColorStop(0.52, '#9299a3'); g.addColorStop(1, '#e4e7eb');
    ctx.fillStyle = g; ctx.fill(logo);
    s = part(ms, T.logo + 250, T.logo + 1050);
    if (s > 0 && s < 1) {
      s = mix(-14, 34, inOut(s));
      g = ctx.createLinearGradient(s - 5, 0, s + 5, 5);
      g.addColorStop(0, 'rgba(90,98,110,0)'); g.addColorStop(0.3, 'rgba(90,98,110,.75)');
      g.addColorStop(0.5, '#fff'); g.addColorStop(0.7, 'rgba(90,98,110,.75)'); g.addColorStop(1, 'rgba(90,98,110,0)');
      ctx.fillStyle = g; ctx.fill(logo);
    }
    ctx.restore();
  }

  function rpmAt(ms) {
    if (ms < T.rev) { return 0; }
    if (ms < T.peak) { return REDLINE * inOut(part(ms, T.rev, T.peak)); }
    if (ms < T.fall) { return REDLINE + Math.sin((ms - T.peak) / 22) * 50; }
    return mix(REDLINE, 900, outCubic(part(ms, T.fall, T.idle)));
  }

  /* AP2-style cluster: a wide arc of tightly spaced bars, with curved fuel and temperature gauges below */
  var AMBER = '255,150,40', RED = '255,48,36', OX = 0, OY = 46, RX = 170, RY = 128, FROM = 171, TO = 9, arcTable = null;

  function onArc(deg, k) {
    var a = deg * Math.PI / 180;
    return [OX + (RX + k) * Math.cos(a), OY - (RY + k) * Math.sin(a)];
  }
  /* Even spacing along the oval, so every 100 rpm bar is the same width */
  function degAt(p) {
    var i, a, b, len = 0;
    if (!arcTable) {
      arcTable = [0];
      for (i = 1; i <= 240; i++) {
        a = onArc(FROM + (TO - FROM) * (i - 1) / 240, 0); b = onArc(FROM + (TO - FROM) * i / 240, 0);
        len += Math.sqrt((a[0] - b[0]) * (a[0] - b[0]) + (a[1] - b[1]) * (a[1] - b[1]));
        arcTable.push(len);
      }
    }
    len = clamp(p) * arcTable[240];
    for (i = 1; i < 240 && arcTable[i] < len; i++) {}
    return FROM + (TO - FROM) * (i - 1 + (len - arcTable[i - 1]) / (arcTable[i] - arcTable[i - 1])) / 240;
  }
  function bar(deg, inner, outer, w, style) {
    var a = onArc(deg, inner), b = onArc(deg, outer);
    stroke(a[0], a[1], b[0], b[1], w, style);
  }
  function rgba(rgb, a) { return 'rgba(' + rgb + ',' + a.toFixed(3) + ')'; }

  var SEGMENTS = ['1110111', '0010010', '1011101', '1011011', '0111010', '1101011', '1101111', '1010010', '1111111', '1111011'];
  function digit(n, x, y, w, h, rgb, alpha) { /* seven-segment: top, upper left, upper right, middle, lower left, lower right, bottom */
    var m = h / 2, g = 2.2, lines = [[g, 0, w - g, 0], [0, g, 0, m - g], [w, g, w, m - g], [g, m, w - g, m], [0, m + g, 0, h - g], [w, m + g, w, h - g], [g, h, w - g, h]], i, on, l;
    for (i = 0; i < 7; i++) {
      on = n !== null && SEGMENTS[n].charAt(i) === '1'; l = lines[i];
      stroke(x + l[0] - l[1] * 0.1, y + l[1], x + l[2] - l[3] * 0.1, y + l[3], 5, rgba(rgb, alpha * (on ? 1 : 0.06)));
    }
  }

  function gauge(ms, rpm) {
    var build = part(ms, T.ring, T.ring + 750), i, n, p, a, red, lit, text, hot = clamp((rpm - 7000) / 900), bars = MAX / 100, rgb, side;
    if (build <= 0) { return; }
    ctx.save();
    ctx.lineCap = 'butt';
    glow(0, -20, 180, hot > 0.5 ? RED : AMBER, 0.1 * outCubic(build) + 0.13 * hot);

    for (i = 0; i < bars; i++) {
      n = i * 100; red = n >= REDLINE; rgb = red ? RED : AMBER;
      p = outCubic(clamp(build * 2.2 - i / bars * 1.2));      /* bars rise from left to right */
      if (p <= 0) { continue; }
      lit = clamp((rpm - n) / 100);
      a = degAt((i + 0.5) / bars);
      if (lit > 0.05) { bar(a, -16, 16, 7, rgba(rgb, 0.13 * lit)); }
      bar(a, -12, -12 + 24 * p, 3.5, rgba(rgb, Math.max((red ? 0.3 : 0.14) * p, lit)));
    }
    for (i = 0; i <= MAX / 1000; i++) {
      p = outCubic(clamp(build * 2.2 - i / 9 * 1.2));
      if (p <= 0) { continue; }
      a = degAt(i / 9);
      rgb = i * 1000 >= REDLINE ? '255,92,80' : '255,255,255';
      bar(a, -20, -15, 1.6, rgba(rgb, 0.8 * p));
      n = onArc(a, -31);
      ctx.fillStyle = rgba(rgb, 0.95 * p);
      ctx.font = 'italic 600 17px ' + FONT; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(String(i), n[0], n[1]);
    }

    p = outCubic(part(ms, T.ring + 350, T.rev + 150));
    if (p > 0) {
      text = String(Math.round(rpm / 50) * 50);
      for (i = 0; i < 4; i++) {
        n = i - (4 - text.length);
        digit(n < 0 ? null : +text.charAt(n), -72 + i * 40, 12, 26, 46, hot > 0.5 ? '255,84,66' : AMBER, p);
      }
      ctx.font = 'italic 600 12px ' + FONT; ctx.textAlign = 'center'; ctx.fillStyle = white(0.6 * p);
      ctx.fillText('r/min', 0, 76);
      for (side = -1; side <= 1; side += 2) {                 /* temperature on the left, fuel on the right */
        for (i = 0; i < 12; i++) {
          lit = i < Math.round((side < 0 ? 6 : 12) * outCubic(part(ms, T.rev, T.peak)));
          a = -52 + i * 3.1;
          bar(side < 0 ? 180 - a : a, -16, -5, 4, rgba(side > 0 && i < 2 && !lit ? RED : AMBER, (lit ? 0.95 : 0.16) * p));
        }
        ctx.font = 'italic 600 12px ' + FONT; ctx.fillStyle = white(0.8 * p);
        n = onArc(side < 0 ? 180 + 58 : -58, -10); ctx.fillText(side < 0 ? 'C' : 'E', n[0], n[1]);
        n = onArc(side < 0 ? 180 + 11 : -11, -10); ctx.fillText(side < 0 ? 'H' : 'F', n[0], n[1]);
      }
    }
    ctx.restore();
  }

  function clear() {
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(canvas.width / 400, 0, 0, canvas.width / 400, canvas.width / 2, canvas.width / 2);
  }

  /* Easter egg: a climb to 6,000 rpm, then VTEC takes it to the limiter */
  var V = { kick: 1700, top: 2250, fall: 3500, end: 4400 }, VTEC_AT = 6000;
  function vtecRpm(ms) {
    if (ms < V.kick) { return mix(900, VTEC_AT, inOut(part(ms, 250, V.kick))); }
    if (ms < V.top) { return mix(VTEC_AT, REDLINE, outCubic(part(ms, V.kick, V.top))); }
    if (ms < V.fall) { return REDLINE - 260 * Math.abs(Math.sin((ms - V.top) / 70)); } /* bouncing off the limiter */
    return mix(REDLINE, 900, outCubic(part(ms, V.fall, V.end)));
  }
  function drawVtec(ms) {
    var hit = part(ms, V.kick, V.kick + 550), shake = hit > 0 ? Math.pow(1 - hit, 2) * 7 : 0, on, out, size;
    clear();
    ctx.translate(Math.sin(ms / 11) * shake, Math.cos(ms / 14) * shake);
    if (hit > 0 && hit < 1) { glow(0, -20, mix(90, 178, outCubic(hit)), '255,70,50', 0.9 * Math.pow(1 - hit, 2)); }
    gauge(T.idle, vtecRpm(ms));
    badge(T.idle);
    on = part(ms, V.kick, V.kick + 450); out = 1 - part(ms, V.fall, V.fall + 500);
    if (on > 0 && out > 0) {
      ctx.save();
      ctx.globalAlpha = clamp(on * 5) * out;
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = white(0.85); ctx.font = 'italic 600 13px ' + FONT;
      ctx.fillText('just kicked in, yo!', 0, 145);
      size = mix(2.1, 1, spring(on));
      ctx.translate(0, 115); ctx.scale(size, size);
      ctx.fillStyle = '#ff3b30'; ctx.font = 'italic 800 46px ' + FONT;
      ctx.fillText('VTEC', 0, 0);
      ctx.restore();
    }
  }

  function draw(ms) {
    var f = part(ms, T.logo - 60, T.logo + 650);
    clear();
    engine(ms);
    if (f > 0 && f < 1) { glow(0, 0, mix(60, 198, outCubic(f)), '255,255,255', 0.95 * Math.pow(1 - f, 2)); }
    gauge(ms, rpmAt(ms));
    badge(ms);
  }
  function fit() {
    var size = Math.min(window.innerWidth, window.innerHeight) || 810;
    canvas.width = canvas.height = Math.round(size * Math.min(window.devicePixelRatio || 1, 2));
    canvas.style.width = canvas.style.height = size + 'px';
  }
  function frameOf(paint) {
    return function (ms) { fit(); App.$('tach').className = 'cover'; App.$('tach').hidden = false; paint(ms); };
  }
  App.startupFrame = frameOf(draw);
  App.vtecFrame = frameOf(drawVtec);

  /* Runs one full-screen sequence. Starting another replaces the one on screen. */
  var run = 0, playing = '', elapsed = 0;
  function play(name, paint, length, done) {
    var screen = App.$('tach'), start = null, mine = ++run, ended = false;
    playing = name; elapsed = 0;
    fit();
    screen.className = 'cover'; screen.hidden = false;
    function end() {
      if (ended || mine !== run) { return; }
      ended = true; screen.className = 'cover out';
      setTimeout(function () {
        if (mine !== run) { return; }
        screen.hidden = true; playing = '';
        if (done) { done(); }
      }, 650);
    }
    function frame(now) {
      if (ended || mine !== run) { return; }
      if (start === null) { start = now; }
      elapsed = now - start;
      try { paint(elapsed); } catch (e) { return end(); } /* never trap Dad behind a broken animation */
      if (elapsed < length) { requestAnimationFrame(frame); } else { end(); }
    }
    requestAnimationFrame(frame);
    setTimeout(end, length + 3000);
  }
  App.sweep = function (done) { if (!playing) { play('startup', draw, T.end, done); } };
  App.vtec = function () { if (playing !== 'vtec') { play('vtec', drawVtec, V.end); } };

  /* Three quick taps on either tach: the small one in the top bar, or the big one at startup */
  var taps = 0, tapTimer = null, mini = App.$('mini-tach');
  function showTaps() { mini.setAttribute('data-revs', taps); }
  function tap() {
    clearTimeout(tapTimer);
    taps++;
    showTaps();
    if (taps >= 3) { App.vtec(); }
    tapTimer = setTimeout(function () { taps = 0; showTaps(); }, taps >= 3 ? 400 : 1600);
  }
  (function drawMini() {
    var h = '', i, a;
    for (i = 0; i < 9; i++) {
      a = (171 - i * 20.25) * Math.PI / 180;
      h += '<path class="b' + Math.floor(i / 3) + (i === 8 ? ' red' : '') + '" d="M' + (24 + 13 * Math.cos(a)).toFixed(1) + ' ' + (24 - 12 * Math.sin(a)).toFixed(1) +
        'L' + (24 + 22 * Math.cos(a)).toFixed(1) + ' ' + (24 - 20 * Math.sin(a)).toFixed(1) + '"/>';
    }
    mini.innerHTML = '<svg viewBox="0 0 48 28" width="48" height="28" aria-hidden="true">' + h + '</svg>';
  }());
  /* Counted as the finger lands, so quick taps are never dropped. This also works while the buttons are faded out:
     the tap that wakes the screen counts too, if it lands on the small tach. */
  document.addEventListener('pointerdown', function (e) {
    var r, slack = 14;
    if (!e.isPrimary) { return; }
    if (playing) {
      /* Only once the gauge is up, so extra taps on "Engine start" don't set it off */
      if (playing === 'startup' && elapsed > T.ring) { tap(); }
      return;
    }
    if (App.overlayOpen()) { return; }
    r = mini.getBoundingClientRect();
    if (e.clientX > r.left - slack && e.clientX < r.right + slack && e.clientY > r.top - slack && e.clientY < r.bottom + slack) { tap(); }
  });
  mini.onclick = function (e) { if (e.detail === 0) { tap(); } }; /* keyboard or VoiceOver */

  /* The greeting waits as a closed gift, then writes itself when Dad taps. It counts as seen only when he presses the
     start button, so nothing (like the nightly reload) can use it up before he's there. */
  var WRITE_MS = 5200, AKA_MS = 1400, xmasTimers = [], opened = false;
  function later(fn, ms) { xmasTimers.push(setTimeout(fn, ms)); }
  function stopXmas() { while (xmasTimers.length) { clearTimeout(xmasTimers.pop()); } }

  App.showXmas = function (done) {
    var m = App.config.message, snow = App.$('snow'), aka = App.$('xmas-aka'), i, f, size;
    stopXmas();
    opened = false;
    App.lightPaint.clear();
    App.$('xmas-from').textContent = '- ' + m.from;
    App.$('xmas-from').className = '';
    App.$('xmas-go').className = '';
    aka.innerHTML = '';
    m.aka.forEach(function (name) { f = document.createElement('span'); f.textContent = name; aka.appendChild(f); });
    snow.innerHTML = '';
    for (i = 0; i < 44; i++) {
      f = document.createElement('i'); size = 2 + Math.random() * 6;
      f.style.cssText = 'left:' + (Math.random() * 100) + '%;width:' + size + 'px;height:' + size + 'px;opacity:' + (0.15 + size / 14) +
        ';animation-duration:' + (20 - size * 1.4) + 's;animation-delay:-' + (Math.random() * 20) + 's';
      snow.appendChild(f);
    }
    afterXmas = done;
    App.$('xmas').className = 'cover wait';
    App.$('xmas').hidden = false;
  };

  App.$('xmas-open').onclick = function () {
    var names = App.$('xmas-aka').children, at = WRITE_MS + 900, i;
    if (opened) { return; }
    opened = true;
    App.$('xmas').className = 'cover';
    later(function () { App.lightPaint.write(App.config.message.head, WRITE_MS); }, 600);
    later(function () { App.$('xmas-from').className = 'on'; }, at);
    for (i = 0; i < names.length; i++) { reveal(names[i], at + 1100 + i * AKA_MS); }
    later(function () { App.$('xmas-go').className = 'on'; }, at + 1300 + names.length * AKA_MS);
    function reveal(el, ms) { later(function () { el.className = 'on'; }, ms); }
  };
  window.addEventListener('resize', function () {
    if (opened && !App.$('xmas').hidden) { App.lightPaint.show(App.config.message.head, 1); }
  });

  App.$('xmas-go').onclick = function () {
    var next = afterXmas;
    if (!opened || App.$('xmas-go').className !== 'on') { return; }
    App.$('xmas-go').className = 'on pressed';
    later(function () {
      afterXmas = null; opened = false;
      stopXmas();
      App.sweep();
      App.$('xmas').hidden = true;
      App.$('snow').innerHTML = '';
      App.lightPaint.clear();
      if (next) { next(); }
    }, 420);
  };
}());

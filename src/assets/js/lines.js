// A glossy tube winding through space, ember into maroon, grown from the
// home page's ribbon, for the quieter pages.
//
//   <canvas data-lines="orbit" data-around=".term" [data-tilt="-1"]
//           [data-around-narrow=".one"]></canvas>
//     a tube looping around an element, over the page: behind the element,
//     then round in front of it
//   <canvas data-lines="still" data-fam="0-7" data-seed="any text"></canvas>
//     a large still piece of the tube, behind a box's words
//   <canvas data-lines="whirl" data-around=".term"></canvas>
//     the home page's vortex, level lines whirled round an element; without
//     data-around, a still one set by its seed, [data-still] [data-dots]
//   <canvas data-lines="sweep"></canvas>
//     a very large tube running the full width of the canvas
//   <canvas data-lines="through" data-around=".a, .b"></canvas>
//     a very large tube running side to side behind the elements
//
// Each canvas fills its box and moves only while on screen. For readers who
// ask for less motion, each is drawn once. Drawn at the screen's own density,
// up to two pixels per point, so the edges stay sharp; and in software, as
// the home page's ribbon is, where the graphics card left seams.
(function () {
  var cs = [].slice.call(document.querySelectorAll("canvas[data-lines]"));
  // every tube moves very slowly, an eighth of its first pace
  var SPEED = 0.12;
  if (!cs.length) return;
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var root = document.documentElement;
  var mix = function (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; };
  var rgba = function (c, a) { return "rgba(" + (c[0] | 0) + "," + (c[1] | 0) + "," + (c[2] | 0) + "," + Math.max(0, Math.min(1, a)).toFixed(3) + ")"; };
  // the tube's colours: ember by default, or another tone named by
  // data-tone, so a page's tubes needn't all match
  var TONES = {
    ember: { a: [236, 96, 58], b: [248, 144, 104], c: [186, 70, 54], lo: [150, 56, 46], loD: [96, 32, 28], rim: [255, 206, 182] },
    amber: { a: [240, 164, 58], b: [252, 206, 112], c: [196, 112, 40], lo: [164, 92, 34], loD: [110, 56, 18], rim: [255, 236, 190] },
    wine: { a: [176, 56, 84], b: [226, 85, 122], c: [92, 24, 40], lo: [92, 24, 40], loD: [60, 14, 26], rim: [255, 200, 214] },
    gold: { a: [228, 160, 52], b: [247, 204, 116], c: [140, 84, 18], lo: [140, 84, 18], loD: [80, 46, 10], rim: [255, 236, 190] },
    flame: { a: [240, 118, 72], b: [250, 172, 124], c: [150, 48, 30], lo: [150, 48, 30], loD: [90, 28, 18], rim: [255, 214, 192] },
    rose: { a: [222, 80, 116], b: [244, 138, 164], c: [150, 44, 74], lo: [130, 40, 66], loD: [80, 22, 40], rim: [255, 206, 220] },
    indigo: { a: [96, 106, 238], b: [138, 150, 255], c: [62, 40, 150], lo: [26, 20, 72], loD: [12, 10, 36], rim: [196, 204, 255] },
  };
  function palette(dark, tone) {
    var T = TONES[tone] || TONES.ember;
    return { dark: dark, bg: dark ? [11, 6, 7] : [255, 255, 255], lo: dark ? T.loD : T.lo, a: T.a, b: T.b, c: T.c, rim: T.rim };
  }

  // A tube along P, points [x, y, s, radius, haze], s running 0 to 1 along
  // it. Each short piece is stroked with a gradient across it, lit as a
  // round surface: a light up and to the left and toward the viewer gives
  // each slice its shade, a soft gleam where the light glances back, and a
  // faint rim at the edges. Pieces overlap at round ends, so the shading
  // runs on unbroken. keep(k) picks the pieces this canvas draws.
  var LX = -0.38, LY = -0.62, LZ = 0.69, HX = LX / 1.84, HY = LY / 1.84, HZ = (LZ + 1) / 1.84, ST = 11;
  function tube(ctx, P, C, t, keep, opt) {
    // drawn as the home page's cover ribbon is: ninety hairlines side by
    // side, ember on one side of the band and cream on the other, every
    // eleventh one white, strongest along its middle and fading to its
    // edges, the band turning slowly so it narrows where it twists. On a
    // light page the cream side is maroon and the white lines deep maroon,
    // so they show. The band keeps within the width the tube had, so it
    // stays clear of what the tube stayed clear of
    opt = opt || {};
    var N = P.length - 1, LINES = opt.lines || 90, WID = opt.wide || 1.15, k, i;
    var nx = [], ny = [], tw = [];
    for (k = 0; k <= N; k++) {
      var A = P[Math.max(0, k - 1)], B = P[Math.min(N, k + 1)], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy) || 1;
      nx.push(-dy / dl); ny.push(dx / dl);
      tw.push(0.35 + 0.65 * Math.abs(Math.cos(P[k][2] * Math.PI * 1.3 + t * 0.15 + 0.6)));
    }
    var EMBER = C.a, FAR = C.dark ? mix(C.b, [241, 221, 210], 0.6) : C.c, ACC = C.dark ? [255, 255, 255] : mix(C.c, [30, 8, 10], 0.4);
    ctx.lineJoin = "round"; ctx.lineCap = "butt"; ctx.lineWidth = 0.7;
    for (i = 0; i < LINES; i++) {
      var u = i / (LINES - 1) - 0.5;
      var col = mix(EMBER, FAR, Math.max(0, Math.min(1, 0.5 + u * 1.6)));
      if (i % 11 === 0) col = ACC;
      var a = (0.1 + 0.5 * Math.pow(1 - Math.abs(u) * 2, 1.4)) * (C.dark ? 1 : 1.25);
      ctx.beginPath();
      var on = false;
      for (k = 0; k <= N; k++) {
        if (keep && k < N && !keep(k) && !(k > 0 && keep(k - 1))) { on = false; continue; }
        var p = P[k], half = p[3] * WID * tw[k];
        var x = p[0] + nx[k] * half * u * 2, y = p[1] + ny[k] * half * u * 2;
        if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; }
      }
      ctx.strokeStyle = rgba(col, Math.min(1, a)); ctx.stroke();
    }
  }



  var draw = {
    // the home page's vortex: fine level lines across the whole canvas,
    // pulled into a slow whirl around an element (data-around), cream or
    // maroon with every ninth one in ember, fading out toward the left so
    // the words there stay clear
    whirl: function (ctx, w, h, t, C0, seed, it) {
      // its centre: on an element (data-around), or, for a still one, set by
      // its seed in the lower right; the seed also sets its pull, its lines
      // and its colour, so no two are alike
      var ds = it.c.dataset, str = ds.seed || "", hsh = 2166136261;
      for (var q = 0; q < str.length; q++) { hsh ^= str.charCodeAt(q); hsh = Math.imul(hsh, 16777619); }
      var rnd = function () { hsh += 0x6D2B79F5; var z = hsh; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
      var rr = function (a, b) { return a + (b - a) * rnd(); };
      var tones = ["ember", "amber", "rose", "wine", "gold", "flame"], C = ds.tone ? palette(C0.dark, ds.tone) : ds.around ? C0 : palette(C0.dark, tones[Math.floor(rnd() * 6)]);
      var cx, cy, cr = it.c.getBoundingClientRect();
      if (ds.around) { var er = document.querySelector(ds.around).getBoundingClientRect(); cx = er.left - cr.left + er.width * 0.5; cy = er.top - cr.top + er.height * 0.5; }
      else { cx = w * rr(0.62, 0.86); cy = h * rr(0.6, 0.88); }
      var sig = Math.min(Math.max(w, h) * rr(0.3, 0.42), 560), amp = rr(1.8, 2.8) + Math.sin(t * 0.09 + (seed || 0)) * 0.3, rot = rr(0.7, 1.4) - 0.4 * Math.cos(t * 0.04);
      var N = ds.count ? +ds.count : !ds.around ? 64 : w < 760 ? 52 : 84, every = [7, 9, 11][Math.floor(rnd() * 3)], hotAt = Math.floor(rnd() * every), i, x;
      var base = C0.dark ? [241, 221, 210] : [92, 40, 43], hot = C.a, dots = "dots" in ds;
      var fadeFrom = ds.around ? (w < 760 ? 0.15 : 0.32) : 0.3;
      for (i = 0; i < N; i++) {
        var y0 = (i + 0.5) / N * h * 1.2 - h * 0.1, isHot = i % every === hotAt;
        var col = isHot ? hot : base, al = isHot ? (C0.dark ? 0.7 : 0.6) : (C0.dark ? 0.14 : 0.16);
        if (dots) al = isHot ? 0.85 : (C0.dark ? 0.32 : 0.3);
        else if (!ds.around) al = isHot ? 0.9 : (C0.dark ? 0.24 : 0.3);
        var g = ctx.createLinearGradient(0, 0, w, 0);
        g.addColorStop(0, rgba(col, 0)); g.addColorStop(fadeFrom, rgba(col, al * 0.25)); g.addColorStop(0.62, rgba(col, al)); g.addColorStop(1, rgba(col, al * 0.6));
        ctx.beginPath();
        for (x = -20; x <= w + 20; x += dots ? 11 : 6) {
          var dx = x - cx, dy = y0 - cy, d = Math.hypot(dx, dy);
          var phi = amp * Math.exp(-(d * d) / (sig * sig)) + rot * Math.exp(-d / sig);
          var c = Math.cos(phi), sn = Math.sin(phi), X = cx + dx * c - dy * sn, Y = cy + dx * sn + dy * c;
          if (dots) { ctx.moveTo(X + 1.3, Y); ctx.arc(X, Y, 1.3, 0, Math.PI * 2); }
          else x === -20 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
        }
        if (dots) { ctx.fillStyle = g; ctx.fill(); }
        else { ctx.strokeStyle = g; ctx.lineWidth = isHot ? 1 : 0.7; ctx.stroke(); }
      }
    },
    // a very large tube running the full width of its canvas, rising and
    // falling slowly, swelling where it comes nearer
    sweep: function (ctx, w, h, t, C, seed, it) {
      var P = [], N = 360, R = Math.max(22, Math.min(54, h * 0.18, w * 0.05)), amp = h * 0.12;
      for (var k = 0; k <= N; k++) {
        var s = k / N, x = -160 + (w + 320) * s, ph = s * Math.PI * 2.4 + t * 0.08 + seed, sn = Math.sin(ph);
        var y = h * 0.5 + amp * sn + amp * 0.4 * Math.sin(s * 7 - t * 0.05);
        P.push([x, y, s, R * (1 + 0.28 * Math.cos(ph)), 0]);
      }
      var d = it.d, o = it.whole || (it.whole = document.createElement("canvas"));
      if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
      var x = o.getContext("2d", { willReadFrequently: true });
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
      tube(x, P, C, t);
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 22 * d; ctx.shadowOffsetY = 16 * d;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0);
      ctx.restore();
    },
    // a still piece of the tube, large, in the lower right of a box behind
    // its words. data-fam picks one of eight forms (an arc, a wave, a loop,
    // a coil, two strands, a spiral, a figure of eight, a hook) and
    // data-seed sets its every measure and its colour, so no two boxes on the
    // site hold the same piece
    still: function (ctx, w, h, t, C0, seed, it) {
      var str = it.c.dataset.seed || "", hsh = 2166136261;
      for (var c = 0; c < str.length; c++) { hsh ^= str.charCodeAt(c); hsh = Math.imul(hsh, 16777619); }
      var rnd = function () { hsh += 0x6D2B79F5; var z = hsh; z = Math.imul(z ^ (z >>> 15), z | 1); z ^= z + Math.imul(z ^ (z >>> 7), z | 61); return ((z ^ (z >>> 14)) >>> 0) / 4294967296; };
      var rr = function (a, b) { return a + (b - a) * rnd(); };
      var tones = ["ember", "amber", "rose", "wine", "gold", "flame"], t0 = Math.floor(rnd() * 6);
      var C = palette(C0.dark, tones[t0]), C2 = palette(C0.dark, tones[(t0 + 2 + Math.floor(rnd() * 3)) % 6]), C3 = palette(C0.dark, tones[(t0 + 4) % 6]);
      // on a narrow box the piece keeps to its lower part, under the words
      var H = w < 560 ? h * 0.55 : h, Y = h - H, TAU = Math.PI * 2;
      var fam = +(it.c.dataset.fam || 0) % 8, N = 420, R = Math.max(10, Math.min(24, H * rr(0.045, 0.06)));
      var tro = function (x0, y0, x1, y1, rho, turns, ph) {
        return function (u) { var a = u * TAU * turns + ph; return [x0 + (x1 - x0) * u - rho * (Math.sin(a) - Math.sin(ph)), y0 + (y1 - y0) * u - rho * (Math.cos(ph) - Math.cos(a)), Math.cos(a)]; };
      };
      // eight forms, none crossing itself and none turning sharply: an arc, a
      // wave, a swoosh, two strands, three strands, a long bend, a half ring at
      // the edge, a rising wave
      var arcF = function (cx, cy, rad, a0, sp) { return function (u) { var a = Math.PI * (a0 + sp * u); return [cx + rad * Math.cos(a), cy + rad * Math.sin(a), u * 2 - 1]; }; };
      var waveF = function (x0, y0, rise, amp, per, ph) { return function (u) { var a = u * TAU * per + ph; return [w * (x0 + (1.15 - x0) * u), Y + H * (y0 - rise * u) + H * amp * Math.sin(a), Math.sin(a)]; }; };
      var forms = [
        function () { return [arcF(w * rr(1.0, 1.2), Y + H * rr(1.1, 1.35), H * rr(0.8, 1.05), rr(0.95, 1.1), rr(0.4, 0.55))]; },
        function () { return [waveF(rr(0.28, 0.42), 1.1, rr(0.6, 0.85), rr(0.1, 0.18), rr(0.7, 1.1), rr(0, TAU))]; },
        function () { var x0 = w * rr(0.4, 0.55), y0 = Y + H * 1.15, x3 = w * 1.15, y3 = Y + H * rr(0.2, 0.45), x1 = x0 + w * rr(0.05, 0.2), y1 = Y + H * rr(0.4, 0.6), x2 = x0 + w * rr(0.25, 0.4), y2 = Y + H * rr(0.75, 1.0);
          return [function (u) { var v = 1 - u; return [v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3, u * 2 - 1]; }]; },
        function () { var cx = w * rr(1.0, 1.15), cy = Y + H * rr(1.15, 1.35), rad = H * rr(0.7, 0.85), gap = H * rr(0.2, 0.26), a0 = rr(0.98, 1.08), sp = rr(0.42, 0.52);
          return [arcF(cx, cy, rad, a0, sp), arcF(cx, cy, rad + gap, a0, sp)]; },
        function () { var x0 = rr(0.3, 0.42), amp = rr(0.08, 0.14), per = rr(0.6, 0.9), ph = rr(0, TAU), rise = rr(0.4, 0.6), g = rr(0.16, 0.2);
          return [waveF(x0, 1.0, rise, amp, per, ph), waveF(x0 + 0.04, 1.0 + g, rise, amp, per, ph), waveF(x0 + 0.08, 1.0 + 2 * g, rise, amp, per, ph)]; },
        function () { var x0 = w * rr(0.55, 0.7), y0 = Y + H * 1.2, x3 = w * 1.2, y3 = Y + H * rr(0.3, 0.5), x1 = x0 - w * rr(0.05, 0.12), y1 = Y + H * rr(0.55, 0.75), x2 = x0 + w * rr(0.2, 0.3), y2 = Y + H * rr(0.85, 1.1);
          return [function (u) { var v = 1 - u; return [v * v * v * x0 + 3 * v * v * u * x1 + 3 * v * u * u * x2 + u * u * u * x3, v * v * v * y0 + 3 * v * v * u * y1 + 3 * v * u * u * y2 + u * u * u * y3, u * 2 - 1]; }]; },
        function () { return [arcF(w * rr(1.0, 1.06), Y + H * rr(0.62, 0.72), H * rr(0.38, 0.48), 0.5, 1)]; },
        function () { return [waveF(rr(0.4, 0.5), 1.2, rr(1.0, 1.25), rr(0.06, 0.1), rr(1.2, 1.6), rr(0, TAU))]; },
      ];
      var fs = forms[fam](), tubes = fs.map(function (f) {
        var P = [];
        for (var k = 0; k <= N; k++) { var u = k / N, q = f(u); P.push([q[0], q[1], u, R * (1 + 0.3 * q[2]) * (0.8 + 0.4 * u), 0]); }
        return P;
      });
      // kept clear of the box's words: moved down and to the right, a step
      // at a time, until no part of it comes near them
      var cr = it.c.getBoundingClientRect(), box = it.c.parentNode, tx = null;
      [].forEach.call(box.children, function (el) {
        if (el === it.c || el.getAttribute("aria-hidden") === "true") return;
        var r = el.getBoundingClientRect(); if (!r.width) return;
        var q = { l: r.left - cr.left - 20, t: r.top - cr.top - 20, r: r.right - cr.left + 20, b: r.bottom - cr.top + 20 };
        tx = tx ? { l: Math.min(tx.l, q.l), t: Math.min(tx.t, q.t), r: Math.max(tx.r, q.r), b: Math.max(tx.b, q.b) } : q;
      });
      if (tx) {
        for (var step = 0; step < 80; step++) {
          var hit = tubes.some(function (P) { return P.some(function (p) { var e = p[3] * 2.6; return p[0] + e > tx.l && p[0] - e < tx.r && p[1] + e > tx.t && p[1] - e < tx.b; }); });
          if (!hit) break;
          tubes.forEach(function (P) { P.forEach(function (p) { p[0] += 4; p[1] += 8; }); });
        }
      }
      // each runs on, the way it was heading, until both its ends are past
      // the box's edges, so no cut end shows inside it
      tubes.forEach(function (P) {
        var out = function (p) { return p[0] < -p[3] * 3 || p[0] > w + p[3] * 3 || p[1] < -p[3] * 3 || p[1] > h + p[3] * 3; };
        var grow = function (a, b, s) { var dx = a[0] - b[0], dy = a[1] - b[1], l = Math.hypot(dx, dy) || 1, st = 6; return [a[0] + dx / l * st, a[1] + dy / l * st, s, a[3], 0]; };
        for (var n = 0; n < 600 && !out(P[0]); n++) P.unshift(grow(P[0], P[1], 0));
        for (n = 0; n < 600 && !out(P[P.length - 1]); n++) P.push(grow(P[P.length - 1], P[P.length - 2], 1));
      });
      var d = it.d;
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 18 * d; ctx.shadowOffsetY = 12 * d;
      var o = it.whole || (it.whole = document.createElement("canvas"));
      if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
      var x = o.getContext("2d", { willReadFrequently: true });
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
      tubes.forEach(function (P, n) { tube(x, P, [C, C2, C3][n], rr(0, 9), null, { lines: 46, wide: 2.6 }); });
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0);
      ctx.restore();
    },
    // a very large tube running straight through, side to side: behind the
    // elements, so it shows in the gaps between them, rising and falling a
    // little and swelling as it nears. On narrow screens, where they stack,
    // it runs through the gap under the first one
    through: function (ctx, w, h, t, C, seed, it) {
      var els = [].slice.call(document.querySelectorAll(it.c.dataset.around));
      if (!els.length) return;
      var cr = it.c.getBoundingClientRect(), rs = els.map(function (x) { return x.getBoundingClientRect(); });
      var narrow = w < 760, cy, R, amp;
      if (narrow) {
        var a0 = rs[0];
        cy = a0.bottom + 48 - cr.top; R = 20; amp = 8;
      } else {
        var T = Math.min.apply(null, rs.map(function (q) { return q.top; })), B = Math.max.apply(null, rs.map(function (q) { return q.bottom; }));
        cy = (T + B) / 2 - cr.top; R = Math.max(28, Math.min(46, w * 0.034)); amp = (B - T) * 0.16;
      }
      var P = [], N = 300;
      for (var k = 0; k <= N; k++) {
        var s = k / N, x = -120 + (w + 240) * s;
        var ph = s * Math.PI * 2.2 + t * 0.35 + seed, sn = Math.sin(ph);
        var y = cy + amp * sn + amp * 0.35 * Math.sin(s * 9 + t * 0.5);
        P.push([x, y, s, R * (1 + 0.22 * Math.cos(ph)), 0]);
      }
      var d = it.d, o = it.whole || (it.whole = document.createElement("canvas"));
      if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
      var x = o.getContext("2d", { willReadFrequently: true });
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
      tube(x, P, C, t);
      ctx.save();
      ctx.shadowColor = "transparent";
      ctx.shadowBlur = 12 * d; ctx.shadowOffsetY = 10 * d;
      ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(o, 0, 0);
      ctx.restore();
    },
    // a loop around an element, as a ring round a planet: the far half
    // passes behind it, the near half across its face, and both ends
    // sweep out to the right, clear of the words, thicker as they come nearer, as if flying by.
    // The whole tube is drawn once, so its shading runs on unbroken; over
    // the element only its near half is shown
    orbit: function (ctx, w, h, t, C, seed, it) {
      // around one element, or several taken together (it passes behind each)
      var sel = w < 760 && it.c.dataset.aroundNarrow || it.c.dataset.around, els = [].slice.call(document.querySelectorAll(sel));
      if (!els.length) return;
      var cr = it.c.getBoundingClientRect(), rs = els.map(function (x) { return x.getBoundingClientRect(); });
      var L = Math.min.apply(null, rs.map(function (q) { return q.left; })), T = Math.min.apply(null, rs.map(function (q) { return q.top; }));
      var er = { left: L, top: T, width: Math.max.apply(null, rs.map(function (q) { return q.right; })) - L, height: Math.max.apply(null, rs.map(function (q) { return q.bottom; })) - T };
      var ex = er.left - cr.left, ey = er.top - cr.top, cx = ex + er.width / 2, cy = ey + er.height / 2;
      // with data-clear the band loops right round the element without
      // touching it: a rounded square path a set gap outside its edges,
      // level, the two ends sweeping off to the right
      if (it.c.dataset.clear) {
        var nar = w < 760, Rc = nar ? 14 : Math.max(18, Math.min(26, er.width * 0.042)), half = Rc * 1.15 * 1.28;
        var gap = +it.c.dataset.clear + half, a0 = er.width / 2 + gap, b0 = er.height / 2 + gap, cxx = ex + er.width / 2, cyy = ey + er.height / 2;
        var Q = [], M = 420, wb = 0.18 * Math.sin(t * 0.21 + seed);
        for (var q = 0; q <= M; q++) {
          var sq = q / M, eq = Math.abs(sq * 2 - 1), th2 = sq * Math.PI * 2 + wb, c2 = Math.cos(th2), s2 = Math.sin(th2);
          // a squircle, so the band clears the corners too
          var px = Math.sign(c2) * Math.pow(Math.abs(c2), 0.5), py = Math.sign(s2) * Math.pow(Math.abs(s2), 0.5);
          var out = 1 + (nar ? 0.4 : 1.4) * Math.pow(eq, 3) * (c2 > 0 ? 1 : 0);
          Q.push([cxx + a0 * px * out, cyy + b0 * py * (1 + 0.25 * (out - 1)), sq, Rc * (1 + 0.28 * s2), 0]);
        }
        tube(ctx, Q, C, t);
        return;
      }
      var narrow = w < 760, P = [], N = 360, R0 = narrow ? 12 : Math.max(12, Math.min(20, er.width * 0.032)), tilt = Math.min(1, 260 / (er.width / 2)) * (+it.c.dataset.tilt || 1), wob = 0.22 * Math.sin(t * 0.21 + seed);
      var ang = function (s) { return s * Math.PI * 2 + wob; };
      for (var k = 0; k <= N; k++) {
        var s = k / N, e = Math.abs(s * 2 - 1), spread = 1 + (narrow ? 1 : 2.6) * Math.pow(e, 2), th = ang(s), co = Math.cos(th), sn = Math.sin(th);
        // on the left it keeps to the gap beside the element, clear of the words
        var bl = Math.min(1, Math.max(0, co + 0.5)), bl2 = bl * bl * (3 - 2 * bl);
        var x = cx + ((er.width / 2 + (narrow ? 12 : 28)) * (1 - bl2) + (er.width / 2 + (narrow ? 20 : 50)) * spread * bl2) * co;
        var y = cy + er.height * ((narrow ? 0.56 : 0.5) + 0.06 * Math.sin(t * 0.17)) * (1 + 0.3 * (spread - 1)) * sn - (x - cx) * tilt * (narrow ? 0.05 : 0.14 + 0.04 * Math.sin(t * 0.13));
        var r = R0 * (1 + 0.28 * sn) * Math.pow(spread, 0.7);
        P.push([x, y, s, r, 0.4 * Math.max(0, -sn) * (1 - Math.min(1, e * 1.4))]);
      }
      var near = function (k) { return Math.sin(ang((k + 0.5) / N)) > 0; };
      var d = it.d, W = ctx.canvas.width, H = ctx.canvas.height;
      function off(name) {
        var o = it[name] || (it[name] = document.createElement("canvas"));
        if (o.width !== W || o.height !== H) { o.width = W; o.height = H; }
        var x = o.getContext("2d", { willReadFrequently: true });
        x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
        return x;
      }
      var a = off("whole"), b = off("near");
      tube(a, P, C, t); tube(b, P, C, t, near);
      function hole(x, g) {
        g = g || 0; x.beginPath();
        rs.forEach(function (q) { var l = q.left - cr.left - g, tp = q.top - cr.top - g; if (x.roundRect) x.roundRect(l, tp, q.width + 2 * g, q.height + 2 * g, 12 + g); else x.rect(l, tp, q.width + 2 * g, q.height + 2 * g); });
      }
      // each laid down with a soft shadow, the near half's falling on the element
      function lay(img) {
        ctx.shadowColor = "transparent";
        ctx.shadowBlur = 18 * d; ctx.shadowOffsetY = 12 * d;
        ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(img, 0, 0);
      }
      ctx.save(); lay(a.canvas); ctx.restore();
      ctx.save(); hole(ctx); ctx.clip(); ctx.clearRect(ex, ey, er.width, er.height); lay(b.canvas); ctx.restore();
      // and once more without its shadow, just past the element's edge, so
      // no faint seam is left where it crosses that soft edge
      ctx.save(); hole(ctx, 3); ctx.clip(); ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.drawImage(b.canvas, 0, 0); ctx.restore();
    },
  };

  var items = cs.map(function (c) {
    // a seed may be a number or any text; text counts as nothing here, and
    // the forms that use it read it themselves
    var sd = +(c.dataset.seed || 0) || 0;
    return { c: c, ctx: c.getContext("2d", { willReadFrequently: true }), fn: draw[c.dataset.lines], seed: sd, on: false, t: sd * 3 };
  }).filter(function (it) { return it.fn; });

  function paint(it, dt) {
    var r = it.c.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), d = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return;
    if (it.c.width !== Math.round(w * d) || it.c.height !== Math.round(h * d)) { it.c.width = Math.round(w * d); it.c.height = Math.round(h * d); it.drawn = false; }
    it.t += dt * SPEED;
    it.d = d; it.ctx.setTransform(d, 0, 0, d, 0, 0);
    it.ctx.clearRect(0, 0, w, h); it.ctx.lineJoin = "round";
    it.fn(it.ctx, w, h, it.t, palette(root.getAttribute("data-theme") === "dark", it.c.dataset.tone), it.seed, it);
    it.drawn = true;
  }

  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { var it = items.find(function (x) { return x.c === e.target; }); if (it) { it.on = e.isIntersecting; if (it.on && !it.drawn) paint(it, 0); } }); });
    items.forEach(function (it) { io.observe(it.c); });
  } else items.forEach(function (it) { it.on = true; paint(it, 0); });

  // a change of theme, or of size, redraws even what holds still
  new MutationObserver(function () { items.forEach(function (it) { it.drawn = false; if (it.on) paint(it, 0); }); }).observe(root, { attributes: true, attributeFilter: ["data-theme"] });
  window.addEventListener("resize", function () { items.forEach(function (it) { if (it.on) paint(it, 0); }); });
  if (reduce) return;

  var last = null;
  function frame(now) {
    var dt = last === null ? 0 : Math.min(0.05, (now - last) / 1000); last = now;
    items.forEach(function (it) { if (it.on && !((it.c.dataset.lines === "still" || "still" in it.c.dataset) && it.drawn)) paint(it, dt); });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

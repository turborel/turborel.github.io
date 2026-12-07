// A glossy tube winding through space, ember into maroon, grown from the
// home page's ribbon, for the quieter pages.
//
//   <canvas data-lines="orbit" data-around=".term" [data-tilt="-1"]
//           [data-around-narrow=".one"]></canvas>
//     a tube looping around an element, over the page: behind the element,
//     then round in front of it
//   <canvas data-lines="still" data-fam="0-7" data-seed="any text"></canvas>
//     a large still piece of the tube, behind a box's words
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
  // every tube moves very slowly, a third of its first pace
  var SPEED = 0.3;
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
  function tube(ctx, P, C, t, keep) {
    var N = P.length - 1, k;
    ctx.lineCap = "round";
    for (k = 0; k < N; k++) {
      if (keep && !keep(k)) continue;
      var A = P[k], B = P[k + 1], dx = B[0] - A[0], dy = B[1] - A[1], dl = Math.hypot(dx, dy) || 1;
      var nx = -dy / dl, ny = dx / dl, r = A[3];
      var fl = nx * LX + ny * LY, fh = nx * HX + ny * HY;
      var base = mix(mix(C.a, C.b, 0.5 + 0.5 * Math.sin(A[2] * 9 + t * 0.3)), C.c, 0.5 - 0.5 * Math.cos(A[2] * Math.PI * 3 + t * 0.25));
      var mx = (A[0] + B[0]) / 2, my = (A[1] + B[1]) / 2;
      var g = ctx.createLinearGradient(mx - nx * r, my - ny * r, mx + nx * r, my + ny * r);
      for (var q = 0; q < ST; q++) {
        var x = q / (ST - 1) * 2 - 1, z = Math.sqrt(Math.max(0, 1 - x * x));
        var dif = Math.max(0, x * fl + z * LZ), sp = Math.pow(Math.max(0, x * fh + z * HZ), 22), rim = Math.pow(1 - z, 3);
        var col = mix(C.lo, base, Math.min(1, 0.38 + 0.85 * dif));
        col = mix(col, C.rim, rim * 0.25);
        col = mix(col, [255, 248, 242], Math.min(1, sp * 0.95));
        g.addColorStop(q / (ST - 1), rgba(mix(col, C.bg, A[4]), 1));
      }
      ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]);
      ctx.lineWidth = Math.max(1, r * 2); ctx.strokeStyle = g; ctx.stroke();
    }
  }

  var draw = {
    // a very large tube running the full width of its canvas, rising and
    // falling slowly, swelling where it comes nearer
    sweep: function (ctx, w, h, t, C, seed, it) {
      var P = [], N = 360, R = Math.max(22, Math.min(64, h * 0.22, w * 0.05)), amp = h * 0.16;
      for (var k = 0; k <= N; k++) {
        var s = k / N, x = -160 + (w + 320) * s, ph = s * Math.PI * 2.4 + t * 0.2 + seed, sn = Math.sin(ph);
        var y = h * 0.5 + amp * sn + amp * 0.4 * Math.sin(s * 7 - t * 0.23);
        P.push([x, y, s, R * (1 + 0.28 * Math.cos(ph)), 0]);
      }
      var d = it.d, o = it.whole || (it.whole = document.createElement("canvas"));
      if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
      var x = o.getContext("2d", { willReadFrequently: true });
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
      tube(x, P, C, t);
      ctx.save();
      ctx.shadowColor = C.dark ? "rgba(0,0,0,0.6)" : "rgba(92,40,43,0.25)";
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
      var tones = ["ember", "amber", "rose"], t0 = Math.floor(rnd() * 3);
      var C = palette(C0.dark, tones[t0]), C2 = palette(C0.dark, tones[(t0 + 1 + Math.floor(rnd() * 2)) % 3]);
      // on a narrow box the piece keeps to its lower part, under the words
      var H = w < 560 ? h * 0.55 : h, Y = h - H, TAU = Math.PI * 2;
      var fam = +(it.c.dataset.fam || 0) % 8, N = 420, R = Math.max(14, Math.min(36, H * rr(0.06, 0.085)));
      var tro = function (x0, y0, x1, y1, rho, turns, ph) {
        return function (u) { var a = u * TAU * turns + ph; return [x0 + (x1 - x0) * u - rho * (Math.sin(a) - Math.sin(ph)), y0 + (y1 - y0) * u - rho * (Math.cos(ph) - Math.cos(a)), Math.cos(a)]; };
      };
      var forms = [
        function () { var cx = w * rr(1.0, 1.2), cy = Y + H * rr(1.1, 1.35), rad = H * rr(0.8, 1.05), a0 = rr(0.95, 1.1), sp = rr(0.4, 0.55);
          return [function (u) { var a = Math.PI * (a0 + sp * u); return [cx + rad * Math.cos(a), cy + rad * Math.sin(a), u * 2 - 1]; }]; },
        function () { var x0 = rr(0.28, 0.42), amp = rr(0.12, 0.24), per = rr(0.8, 1.6), ph = rr(0, TAU), rise = rr(0.6, 0.9);
          return [function (u) { var a = u * TAU * per + ph; return [w * (x0 + (1.12 - x0) * u), Y + H * (1.12 - rise * u) + H * amp * Math.sin(a), Math.sin(a)]; }]; },
        function () { return [tro(w * rr(0.45, 0.6), Y + H * rr(1.1, 1.2), w * rr(1.05, 1.15), Y + H * rr(0.7, 0.95), H * rr(0.2, 0.28), 1, rr(-0.3, 0.3))]; },
        function () { return [tro(w * rr(0.45, 0.55), Y + H * rr(1.12, 1.2), w * rr(1.1, 1.2), Y + H * rr(0.1, 0.35), H * rr(0.12, 0.17), Math.floor(rr(2, 4)), rr(-0.4, 0.4))]; },
        function () { var cx = w * rr(1.0, 1.15), cy = Y + H * rr(1.15, 1.35), rad = H * rr(0.75, 0.9), gap = H * rr(0.16, 0.22), a0 = rr(0.98, 1.08), sp = rr(0.42, 0.52);
          var arc = function (rd) { return function (u) { var a = Math.PI * (a0 + sp * u); return [cx + rd * Math.cos(a), cy + rd * Math.sin(a), u * 2 - 1]; }; };
          return [arc(rad), arc(rad + gap)]; },
        function () { var cx = w * rr(0.74, 0.84), cy = Y + H * rr(0.68, 0.78), r0 = H * rr(0.36, 0.46), turns = rr(1.3, 1.8), ph = rr(0, TAU);
          return [function (u) { var a = ph + u * TAU * turns, rd = r0 * (1.6 - 1.25 * u); return [cx + rd * Math.cos(a), cy + rd * Math.sin(a) * 0.8, Math.sin(a)]; }]; },
        function () { var cx = w * rr(0.74, 0.82), cy = Y + H * rr(0.72, 0.8), ax = w * rr(0.16, 0.22), ay = H * rr(0.2, 0.26), tilt = rr(-0.5, 0.5);
          return [function (u) { var a = u * TAU * 1.02 + 0.4, x = ax * Math.sin(a), y = ay * Math.sin(2 * a); return [cx + x * Math.cos(tilt) - y * Math.sin(tilt), cy + x * Math.sin(tilt) + y * Math.cos(tilt), Math.cos(a)]; }]; },
        function () { var x0 = w * rr(0.5, 0.62), y1 = Y + H * rr(0.42, 0.55), rad = H * rr(0.18, 0.25);
          return [function (u) {
            if (u < 0.4) { var v = u / 0.4; return [x0, Y + H * 1.15 - (Y + H * 1.15 - y1) * v, -1 + v]; }
            if (u < 0.7) { var a = Math.PI + (u - 0.4) / 0.3 * Math.PI; return [x0 + rad + rad * Math.cos(a), y1 + rad * Math.sin(a), Math.sin(a)]; }
            var v2 = (u - 0.7) / 0.3; return [x0 + 2 * rad + (w * 1.15 - x0 - 2 * rad) * v2, y1 + H * 0.5 * v2 * v2, v2]; }]; },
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
          var hit = tubes.some(function (P) { return P.some(function (p) { return p[0] + p[3] > tx.l && p[0] - p[3] < tx.r && p[1] + p[3] > tx.t && p[1] - p[3] < tx.b; }); });
          if (!hit) break;
          tubes.forEach(function (P) { P.forEach(function (p) { p[0] += 4; p[1] += 8; }); });
        }
      }
      var d = it.d;
      ctx.save();
      ctx.shadowColor = C0.dark ? "rgba(0,0,0,0.6)" : "rgba(92,40,43,0.22)";
      ctx.shadowBlur = 18 * d; ctx.shadowOffsetY = 12 * d;
      var o = it.whole || (it.whole = document.createElement("canvas"));
      if (o.width !== ctx.canvas.width || o.height !== ctx.canvas.height) { o.width = ctx.canvas.width; o.height = ctx.canvas.height; }
      var x = o.getContext("2d", { willReadFrequently: true });
      x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = "round";
      tubes.forEach(function (P, n) { tube(x, P, n ? C2 : C, rr(0, 9)); });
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
      ctx.shadowColor = C.dark ? "rgba(0,0,0,0.6)" : "rgba(92,40,43,0.3)";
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
        ctx.shadowColor = C.dark ? "rgba(0,0,0,0.55)" : "rgba(92,40,43,0.28)";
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
    return { c: c, ctx: c.getContext("2d", { willReadFrequently: true }), fn: draw[c.dataset.lines], seed: +(c.dataset.seed || 0), on: false, t: (+(c.dataset.seed || 0)) * 3 };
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
    items.forEach(function (it) { if (it.on && !(it.c.dataset.lines === "still" && it.drawn)) paint(it, dt); });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

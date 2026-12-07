// A glossy tube winding through space, ember into maroon, grown from the
// home page's ribbon, for the quieter pages.
//
//   <canvas data-lines="orbit" data-around=".term" [data-tilt="-1"]
//           [data-around-narrow=".one"]></canvas>
//     a tube looping around an element, over the page: behind the element,
//     then round in front of it
//   <canvas data-lines="through" data-around=".a, .b"></canvas>
//     a very large tube running side to side behind the elements
//
// Each canvas fills its box and moves only while on screen. For readers who
// ask for less motion, each is drawn once. Drawn at the screen's own density,
// up to two pixels per point, so the edges stay sharp; and in software, as
// the home page's ribbon is, where the graphics card left seams.
(function () {
  var cs = [].slice.call(document.querySelectorAll("canvas[data-lines]"));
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
    it.t += dt;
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
    items.forEach(function (it) { if (it.on) paint(it, dt); });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();

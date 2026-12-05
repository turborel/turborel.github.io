// The vista behind the top of each industry page: the home page's contour
// lines and maroon and ember glows, faint, drifting slowly. Each industry
// gets its own shape from its slug. Still when motion is reduced, paused
// when off screen.
(function () {
  var c = document.querySelector("canvas.ind-vista");
  if (!c || !c.getContext) return;
  var x = c.getContext("2d");
  var reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var seed = 0, s = c.getAttribute("data-seed") || "";
  for (var i = 0; i < s.length; i++) seed = (seed * 31 + s.charCodeAt(i)) % 9973;
  var r = function (k) { var v = Math.sin(seed * 12.9898 + k * 78.233) * 43758.5453; return v - Math.floor(v); };
  var amp = 0.05 + r(1) * 0.07, freq = 1.1 + r(2) * 1.4, tilt = -0.25 + r(3) * 0.3, gx = 0.55 + r(4) * 0.35;
  var W = 0, H = 0, dpr = 1, on = true, t0 = performance.now();
  function dark() {
    var d = document.documentElement.getAttribute("data-theme");
    return d ? d === "dark" : window.matchMedia("(prefers-color-scheme: dark)").matches;
  }
  function size() {
    dpr = Math.min(2, window.devicePixelRatio || 1);
    W = c.clientWidth; H = c.clientHeight;
    c.width = Math.round(W * dpr); c.height = Math.round(H * dpr);
    x.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function glow(cx, cy, rad, col) {
    var g = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    g.addColorStop(0, col); g.addColorStop(1, "rgba(0,0,0,0)");
    x.fillStyle = g; x.fillRect(0, 0, W, H);
  }
  function draw(now) {
    var t = (now - t0) / 1000, dk = dark();
    x.clearRect(0, 0, W, H);
    glow(W * gx, H * 0.1, Math.max(W, H) * 0.55, dk ? "rgba(92,40,43,0.55)" : "rgba(228,83,47,0.10)");
    glow(W * (gx - 0.45), H * 0.05, Math.max(W, H) * 0.4, dk ? "rgba(228,83,47,0.16)" : "rgba(92,40,43,0.06)");
    var n = 30;
    for (var k = 0; k < n; k++) {
      var f = k / (n - 1), base = H * (-0.1 + f * 0.95);
      x.beginPath();
      for (var px = 0; px <= W + 12; px += 12) {
        var u = px / W;
        var y = base + (u - 0.5) * H * tilt
          + Math.sin(u * Math.PI * freq + f * 2.4 + t * 0.12) * H * amp * (0.6 + f)
          + Math.sin(u * Math.PI * freq * 2.3 - f * 3.1 + t * 0.07) * H * amp * 0.35;
        px ? x.lineTo(px, y) : x.moveTo(px, y);
      }
      var a = (dk ? 0.16 : 0.13) * (1 - Math.abs(f - 0.35) * 0.9);
      x.strokeStyle = (k % 5 === 0 ? (dk ? "rgba(240,122,78," : "rgba(228,83,47,") : (dk ? "rgba(241,221,210," : "rgba(92,40,43,")) + Math.max(0.03, a).toFixed(3) + ")";
      x.lineWidth = k % 5 === 0 ? 1.1 : 0.7;
      x.stroke();
    }
    if (!reduce && on) requestAnimationFrame(draw);
  }
  size(); requestAnimationFrame(draw);
  window.addEventListener("resize", function () { size(); if (reduce) draw(performance.now()); });
  if ("IntersectionObserver" in window) new IntersectionObserver(function (es) {
    var was = on; on = es[0].isIntersecting; if (on && !was && !reduce) requestAnimationFrame(draw);
  }).observe(c);
  new MutationObserver(function () { if (reduce) draw(performance.now()); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
})();

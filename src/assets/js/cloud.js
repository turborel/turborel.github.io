// The Cloud button's card (src/_includes/cloud.njk) and the newsletter
// forms (newsletter-form.njk), on every page.
(function () {
  // Cloud: hover and keyboard focus open the card in CSS; a click or tap
  // toggles it (.open), and Escape or a click elsewhere closes it.
  var cloud = document.querySelector(".cloud");
  var btn = cloud && cloud.querySelector("button.cloud-btn");
  if (btn) {
    var set = function (open) {
      cloud.classList.toggle("open", open);
      btn.setAttribute("aria-expanded", open ? "true" : "false");
    };
    btn.addEventListener("click", function () { set(!cloud.classList.contains("open")); });
    // the card's art: a still whirl of fine lines, as on the home page and
    // the industry pages' panels, drawn when the card is first shown and
    // again when the theme changes
    var art = cloud.querySelector(".cc-art"), drawn = false;
    var paint = function () {
      if (!art) return;
      var r = art.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height), d = Math.min(window.devicePixelRatio || 1, 2);
      if (!w || !h) return;
      art.width = w * d; art.height = h * d;
      var ctx = art.getContext("2d"), dark = document.documentElement.getAttribute("data-theme") === "dark";
      ctx.setTransform(d, 0, 0, d, 0, 0); ctx.clearRect(0, 0, w, h);
      // fine lines across the band, bent through one soft fold, like cloth;
      // every fourth line runs through the palette (rose, amber, wine, gold,
      // flame, ember), the rest are faint
      var N = 46, base = dark ? [241, 221, 210] : [92, 40, 43];
      var HOT = [[222, 80, 116], [240, 164, 58], [176, 56, 84], [228, 160, 52], [240, 118, 72], [228, 83, 47]];
      for (var i = 0; i < N; i++) {
        var y0 = (i + 0.5) / N * h * 1.4 - h * 0.2, isHot = i % 4 === 1, c = isHot ? HOT[(i >> 2) % HOT.length] : base;
        ctx.strokeStyle = "rgba(" + c[0] + "," + c[1] + "," + c[2] + "," + (isHot ? (dark ? 0.85 : 0.8) : 0.17) + ")";
        ctx.lineWidth = isHot ? 1.1 : 0.7;
        ctx.beginPath();
        for (var x = -30; x <= w + 30; x += 3) {
          var u = x / w, k = Math.exp(-Math.pow((u - 0.62) / 0.16, 2));
          var X = x + Math.sin(y0 / h * Math.PI * 2) * k * 40, Y = y0 + Math.sin(u * Math.PI * 2.2) * h * 0.18 * (0.4 + k);
          x === -30 ? ctx.moveTo(X, Y) : ctx.lineTo(X, Y);
        }
        ctx.stroke();
      }
      drawn = true;
    };
    var first = function () { if (!drawn) paint(); };
    cloud.addEventListener("pointerenter", first); cloud.addEventListener("focusin", first); btn.addEventListener("click", first);
    new MutationObserver(function () { if (drawn) paint(); }).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    document.addEventListener("click", function (e) { if (!cloud.contains(e.target)) set(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && cloud.classList.contains("open")) { set(false); btn.focus(); }
    });
  }

  // Newsletter: send the address to the Google Form in the background and
  // say thanks. Google doesn't let a page read its reply, so the request
  // can't confirm the sign-up; only a network failure falls back to the
  // form's own submission (Google's page, in a new tab).
  [].forEach.call(document.querySelectorAll("form[data-newsletter]"), function (form) {
    form.addEventListener("submit", function (e) {
      if (!window.fetch || !window.FormData || !window.URLSearchParams) return;
      e.preventDefault();
      var button = form.querySelector('button[type="submit"]');
      if (button) button.disabled = true;
      fetch(form.action, { method: "POST", mode: "no-cors", body: new URLSearchParams(new FormData(form)) })
        .then(function () {
          form.classList.add("sent");
          var done = form.querySelector(".nl-done");
          if (done) done.hidden = false;
        })
        .catch(function () {
          if (button) button.disabled = false;
          form.submit();
        });
    });
  });
})();

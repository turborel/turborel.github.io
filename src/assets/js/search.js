// Site search, after Stripe's docs: the header's box opens a dialog over
// the page, with results while you type. Pagefind's index (built over
// _site after Eleventy) holds the docs for the latest release and the blog.
// Opens on a click of the box, "/" or Ctrl/Cmd+K. Without JavaScript the
// box is a plain form that goes to the /search/ page.
(function () {
  var SUGGEST = [
    { trail: "Volume I: User's Guide", title: "Getting started", url: "/docs/user/getting-started/" },
    { trail: "Volume II: SQL Reference Manual", title: "Statements", url: "/docs/sql/statements/" },
    { trail: "Volume II: SQL Reference Manual", title: "Data types", url: "/docs/sql/data-types/" },
    { trail: "Volume II: SQL Reference Manual", title: "Vectors", url: "/docs/sql/vectors/" },
    { trail: "Volume III: Operator's Guide", title: "Operator's Guide", url: "/docs/operator/" },
    { trail: "Volume IV: Client Reference", title: "The turborel client", url: "/docs/client/turborel/" }
  ];
  var ICON = '<svg width="18" height="18" viewBox="0 0 16 16" aria-hidden="true"><circle cx="7" cy="7" r="5.2" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M11 11l3.6 3.6" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>';
  var DOC = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 1.75h5.2L12.5 5v9.25h-8.5z" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/><path d="M9 2v3.25h3.25" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linejoin="round"/></svg>';
  var HASH = '<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6.25 2.5 5 13.5M11 2.5l-1.25 11M2.75 5.75h11M2.25 10.25h11" fill="none" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/></svg>';
  var ENTER = '<svg class="sx-go" width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M13 3v5.5a2 2 0 0 1-2 2H3.5M6.5 7.5l-3 3 3 3" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';

  var root, input, list, pf, rows = [], on = -1, last = "", opener = null;

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function build() {
    root = document.createElement("div");
    root.className = "sx"; root.hidden = true;
    root.innerHTML =
      '<div class="sx-scrim" data-close></div>' +
      '<div class="sx-panel" role="dialog" aria-modal="true" aria-label="Search">' +
        '<div class="sx-bar">' + ICON +
          '<input type="search" placeholder="Search the docs and blog" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="go" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="sx-list">' +
          '<button type="button" class="sx-esc" data-close aria-label="Close">Esc</button>' +
        '</div>' +
        '<div class="sx-list" id="sx-list" role="listbox" aria-label="Results"></div>' +
        '<div class="sx-foot" aria-hidden="true"><span><kbd>↑</kbd><kbd>↓</kbd> to move</span><span><kbd>↵</kbd> to open</span><span><kbd>esc</kbd> to close</span></div>' +
      '</div>';
    document.body.appendChild(root);
    input = root.querySelector("input");
    list = root.querySelector(".sx-list");
    root.addEventListener("click", function (e) { if (e.target.closest("[data-close]")) close(); });
    input.addEventListener("input", function () { run(input.value); });
    input.addEventListener("keydown", keys);
    list.addEventListener("mousemove", function (e) {
      var a = e.target.closest(".sx-hit"); if (a) mark(rows.indexOf(a), false);
    });
  }

  function open(text) {
    if (!root) build();
    opener = document.activeElement;
    root.hidden = false;
    document.documentElement.classList.add("sx-open");
    requestAnimationFrame(function () { root.classList.add("in"); });
    input.value = text || "";
    input.focus();
    run(input.value);
    load();
  }
  function close() {
    if (!root || root.hidden) return;
    root.classList.remove("in");
    root.hidden = true;
    document.documentElement.classList.remove("sx-open");
    if (opener && opener.id !== "hq" && opener.focus) opener.focus();
  }

  function load() {
    if (pf) return pf;
    pf = import("/pagefind/pagefind.js").then(function (m) {
      return m.options({ excerptLength: 22 }).then(function () { m.init(); return m; });
    });
    pf.catch(function () {});
    return pf;
  }

  function suggestions() {
    var html = '<p class="sx-group">Popular</p>';
    SUGGEST.forEach(function (s) { html += row(s.url, s.trail, esc(s.title), "", DOC); });
    paint(html);
  }

  function row(url, trail, title, excerpt, icon) {
    return '<a class="sx-hit" role="option" href="' + esc(url) + '">' +
      '<span class="sx-ic">' + icon + '</span>' +
      '<span class="sx-txt">' +
        (trail ? '<span class="sx-trail">' + esc(trail) + '</span>' : '') +
        '<span class="sx-title">' + title + '</span>' +
        (excerpt ? '<span class="sx-ex">' + excerpt + '</span>' : '') +
      '</span>' + ENTER + '</a>';
  }

  function paint(html) {
    list.innerHTML = html;
    rows = [].slice.call(list.querySelectorAll(".sx-hit"));
    rows.forEach(function (r, i) { r.id = "sx-o" + i; });
    mark(rows.length ? 0 : -1, false);
    list.scrollTop = 0;
  }

  function mark(i, scroll) {
    if (i < 0 && rows.length) i = 0;
    on = i;
    rows.forEach(function (r, j) { r.classList.toggle("on", j === i); r.setAttribute("aria-selected", j === i ? "true" : "false"); });
    if (i >= 0) { input.setAttribute("aria-activedescendant", rows[i].id); if (scroll) rows[i].scrollIntoView({ block: "nearest" }); }
    else input.removeAttribute("aria-activedescendant");
  }

  function keys(e) {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      if (!rows.length) return;
      var n = rows.length, d = e.key === "ArrowDown" ? 1 : -1;
      mark((on + d + n) % n, true);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (rows[on]) { if (e.metaKey || e.ctrlKey) window.open(rows[on].href); else location.href = rows[on].href; }
    } else if (e.key === "Escape") {
      e.preventDefault(); close();
    }
  }

  function run(q) {
    q = q.trim(); last = q;
    if (!q) { suggestions(); return; }
    load().then(function (m) {
      return m.debouncedSearch(q, {}, 120).then(function (s) {
        if (s === null || q !== last) return;
        if (!s.results.length) { paint('<p class="sx-none">No results for “' + esc(q) + '”. Try fewer words, or browse the <a href="/docs/">contents</a>.</p>'); return; }
        return Promise.all(s.results.slice(0, 10).map(function (r) { return r.data(); })).then(function (pages) {
          if (q !== last) return;
          var docs = "", blog = "";
          pages.forEach(function (p) {
            var title = esc(p.meta.title || p.url), trail = p.meta.trail || "";
            var subs = (p.sub_results || []).filter(function (s) { return s.url.indexOf("#") > 0 && s.title !== p.meta.title; }).slice(0, 2);
            var html = row(p.url, trail, title, p.excerpt, DOC);
            subs.forEach(function (s) { html += row(s.url, "", esc(s.title), s.excerpt, HASH).replace('class="sx-hit"', 'class="sx-hit sub"'); });
            if (p.url.indexOf("/blog/") === 0) blog += html; else docs += html;
          });
          paint((docs ? '<p class="sx-group">Documentation</p>' + docs : "") + (blog ? '<p class="sx-group">Blog</p>' + blog : ""));
        });
      });
    }, function () {
      paint('<p class="sx-none">Search isn’t available right now. The <a href="/docs/">contents</a> list every page.</p>');
    });
  }

  // The header's box, and the search button on small screens.
  var box = document.getElementById("hq");
  if (box) {
    box.readOnly = true;
    box.addEventListener("mousedown", function (e) { e.preventDefault(); open(); });
    box.addEventListener("focus", function () { box.blur(); open(); });
    box.form.addEventListener("submit", function (e) { e.preventDefault(); open(); });
  }
  [].forEach.call(document.querySelectorAll("[data-search-open]"), function (b) {
    b.addEventListener("click", function () { open(); });
  });
  document.addEventListener("keydown", function (e) {
    var t = e.target, typing = t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey) && !e.altKey) { e.preventDefault(); root && !root.hidden ? close() : open(); return; }
    if (e.key === "/" && !typing && !e.metaKey && !e.ctrlKey && !e.altKey) { e.preventDefault(); open(); }
  });
})();

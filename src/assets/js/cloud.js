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

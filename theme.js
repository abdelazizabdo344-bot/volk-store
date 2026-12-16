/* Day / night bulb for the static preview (mirrors src/lib/theme.ts).
   The choice is kept in localStorage "volk-theme"; a tiny inline script in <head> applies it before the page paints. */
(function () {
  var d = document.documentElement, K = "volk-theme";
  function isNight() { return d.getAttribute("data-theme") === "dark"; }
  function sync() {
    var n = isNight() ? "true" : "false";
    document.querySelectorAll(".vk-bulb").forEach(function (b) { b.setAttribute("aria-pressed", n); });
  }
  function apply(n) {
    if (n) d.setAttribute("data-theme", "dark"); else d.removeAttribute("data-theme");
    try { localStorage.setItem(K, n ? "dark" : "light"); } catch (e) {}
    sync();
  }
  function flip(btn) {
    var n = !isNight(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    btn.classList.remove("is-swing", "is-flick");
    void btn.offsetWidth;
    btn.classList.add("is-swing");
    if (!n) btn.classList.add("is-flick");
    setTimeout(function () { btn.classList.remove("is-swing", "is-flick"); }, 750);
    if (still) return apply(n);
    if (document.startViewTransition) {
      var r = btn.getBoundingClientRect(), x = r.left + r.width / 2, y = r.top + r.height / 2;
      var R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      var t = document.startViewTransition(function () { apply(n); });
      t.ready.then(function () {
        d.animate(
          { clipPath: ["circle(0px at " + x + "px " + y + "px)", "circle(" + R + "px at " + x + "px " + y + "px)"] },
          { duration: 650, easing: "cubic-bezier(.22,1,.36,1)", pseudoElement: "::view-transition-new(root)" }
        );
      }).catch(function () {});
    } else {
      d.classList.add("theme-fade");
      apply(n);
      setTimeout(function () { d.classList.remove("theme-fade"); }, 450);
    }
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest && e.target.closest(".vk-bulb");
    if (b) flip(b);
  });
  sync();
})();

/* Size guide page (size-guide.html / en-size-guide.html).
   The tables in the HTML are a copy for search engines; this script redraws them from VOLK_SIZE_GUIDE
   in products.js so the numbers stay in one place. Edit the numbers there, not in the HTML. */
(function () {
  var G = window.VOLK_SIZE_GUIDE;
  if (!G) return;
  var ar = (document.documentElement.getAttribute("lang") || "ar").indexOf("ar") === 0;
  function fmt(v) { return ar ? Number(v).toLocaleString("ar-EG") : String(v); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return "&#" + c.charCodeAt(0) + ";"; }); }
  var sample = document.querySelector("[data-sg-sample]");
  if (sample) sample.hidden = !G.sample;
  var rows = document.querySelector("[data-sg-rows] tbody");
  if (rows && G.rows) rows.innerHTML = G.rows.map(function (r) {
    return '<tr><th scope="row">' + esc(r[0]) + "</th>" + r.slice(1).map(function (v) { return "<td>" + fmt(v) + "</td>"; }).join("") + "</tr>";
  }).join("");
  var w = document.querySelector("[data-sg-weight] tbody");
  if (w && G.weight) w.innerHTML = G.weight.map(function (r) {
    return '<tr><th scope="row">' + esc(r[0]) + "</th><td>" + fmt(r[1]) + "–" + fmt(r[2]) + (ar ? " كجم" : " kg") + "</td></tr>";
  }).join("");
})();

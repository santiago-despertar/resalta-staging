/* Staging only (staging.resalta.co). Never copied to production. */
(function () {
  // No tracking from the test site: the Meta pixel snippet skips itself when fbq exists; Google Analytics honors this flag.
  window.fbq = function () {}; window._fbq = window.fbq;
  window["ga-disable-G-F5L2THEVH0"] = true;
  window.ttq = window.ttq || { track: function () {}, page: function () {}, load: function () {}, identify: function () {} };
  // No real payments from the test site.
  var f = window.fetch;
  window.fetch = function (u, o) {
    var s = String(u && u.url || u);
    if (/\/functions\/v1\/(create-checkout|upgrade-order)/.test(s)) {
      alert("Esto es staging: los pagos están desactivados aquí.");
      return Promise.reject(new Error("Pagos desactivados en staging"));
    }
    return f.apply(this, arguments);
  };
  // Small label so nobody confuses it with the real site.
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = "STAGING";
    b.setAttribute("style", "position:fixed;left:10px;bottom:10px;z-index:2147483647;font:600 10px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;color:#111;background:#FFD60A;padding:6px 8px;border-radius:6px;pointer-events:none;opacity:.9");
    document.body.appendChild(b);
  });
})();

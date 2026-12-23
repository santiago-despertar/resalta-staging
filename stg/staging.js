/* Staging only (staging.resalta.co). Never copied to production. */
(function () {
  // No tracking from the test site: the Meta pixel snippet skips itself when fbq exists; Google Analytics honors this flag.
  window.fbq = function () {}; window._fbq = window.fbq;
  window["ga-disable-G-F5L2THEVH0"] = true;
  window.ttq = window.ttq || { track: function () {}, page: function () {}, load: function () {}, identify: function () {} };
  // Demo account: /panel?demo=1 turns it on, ?demo=0 turns it off. Sample data, no real backend.
  var qs = new URLSearchParams(location.search);
  try { if (qs.get("demo") === "1") { localStorage.setItem("rs_demo", "1"); localStorage.removeItem("rs_demo_previa"); }
    if (qs.get("demo") === "previa") { localStorage.setItem("rs_demo", "1"); localStorage.setItem("rs_demo_previa", "1"); } if (qs.get("demo") === "0") { localStorage.removeItem("rs_demo"); var t = localStorage.getItem("sb-jxluabbugwdonqchbaxm-auth-token"); if (t && t.indexOf('"demo"') > -1) localStorage.removeItem("sb-jxluabbugwdonqchbaxm-auth-token"); } } catch (e) {}
  var DEMO = false; try { DEMO = localStorage.getItem("rs_demo") === "1"; } catch (e) {}
  if (DEMO) document.write('<script src="/stg/demo.js"><\/script>');
  // No real payments from the test site.
  var f = window.fetch;
  window.fetch = function (u, o) {
    var s = String(u && u.url || u);
    if (/\/functions\/v1\/(create-checkout|upgrade-order)/.test(s)) {
      alert("Esto es staging: los pagos están desactivados aquí.");
      return Promise.reject(new Error("Pagos desactivados en staging"));
    }
    if (DEMO && /\/functions\/v1\//.test(s)) {
      var name = s.split("/functions/v1/")[1].split("?")[0];
      return Promise.resolve(new Response(JSON.stringify(window.__RS_DEMO ? window.__RS_DEMO.fn(name) : { ok: true }), { status: 200, headers: { "Content-Type": "application/json" } }));
    }
    return f.apply(this, arguments);
  };
  // Small label so nobody confuses it with the real site.
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = DEMO ? "STAGING · DEMO" : "STAGING";
    b.setAttribute("style", "position:fixed;left:10px;bottom:10px;z-index:2147483647;font:600 10px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;color:#111;background:#FFD60A;padding:6px 8px;border-radius:6px;pointer-events:none;opacity:.9");
    document.body.appendChild(b);
  });
})();

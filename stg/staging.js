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
  // Payments are simulated here: nothing is ever charged. "Pagar" opens /stg/pago, and the pages after it behave as if
  // it had gone through. The simulated purchase lives in this browser only (rs_sim): { id, tier, metodo, sub, cancela, fin }.
  var leer = function () { try { return JSON.parse(localStorage.getItem("rs_sim") || "null"); } catch (e) { return null; } };
  var guardar = function (v) { try { v ? localStorage.setItem("rs_sim", JSON.stringify(v)) : localStorage.removeItem("rs_sim"); } catch (e) {} return v; };
  var con = function (d) { return guardar(Object.assign(leer() || {}, d)); };
  var enUnMes = function () { return new Date(Date.now() + 30 * 864e5).toISOString(); };
  var pre = qs.get("sim"); // shortcuts from /stg/funnel
  if (pre) guardar(pre === "no" ? null : { id: "demo-orden-1", tier: pre === "soft" ? "soft" : "hard", metodo: "tarjeta", sub: pre === "plus" || pre === "escaneo", cobrado: pre === "escaneo", fin: enUnMes() });
  window.__RS_SIM = { leer: leer, con: con, guardar: guardar };
  var resp = function (b) { return Promise.resolve(new Response(JSON.stringify(b), { status: 200, headers: { "Content-Type": "application/json" } })); };
  var simulada = function (name, b) {
    var m = leer() || {};
    if (name === "create-checkout") return { url: "/stg/pago?pedido=" + encodeURIComponent(b.order_id || "") + "&tier=" + (b.tier === "hard" ? "hard" : "soft") };
    if (name === "upgrade-order") { con({ tier: "hard" }); return { ok: true }; }
    if (name === "suscripcion") {
      if (b.accion === "activar" || b.accion === "suscribir") { con({ sub: true, cancela: false, cobrado: false, fin: enUnMes() }); return b.accion === "suscribir" ? { url: "/panel?suscripcion=ok" } : { ok: true, prueba: true, siguiente_cobro: enUnMes() }; }
      if (b.accion === "cancelar" || b.accion === "reactivar") { con({ cancela: b.accion === "cancelar" }); return { ok: true, cancela: b.accion === "cancelar", periodo_fin: m.fin }; }
      return { activa: !!m.sub, periodo_fin: m.sub ? m.fin : null, cancela: !!m.cancela, prueba: !!m.sub && !m.cobrado, disponible: !!m.sub && !!m.cobrado, nuevo: !m.sub, mes_gratis: !m.sub && m.tier !== "soft" };
    }
  };
  var f = window.fetch, t0 = Date.now(), gracias = /^\/gracias/.test(location.pathname);
  window.fetch = function (u, o) {
    var s = String(u && u.url || u), sim = leer();
    if (/\/functions\/v1\//.test(s)) {
      var name = s.split("/functions/v1/")[1].split("?")[0], b = {};
      try { b = JSON.parse(o && o.body || "{}"); } catch (e) {}
      var r = simulada(name, b); if (r) return new Promise(function (ok) { setTimeout(function () { ok(resp(r)); }, name === "create-checkout" || b.accion === "estado" ? 150 : 900); });
      if (DEMO) return resp(window.__RS_DEMO ? window.__RS_DEMO.fn(name) : { ok: true });
      if (gracias && sim && b.order_id === sim.id) return resp({ generando: true });
    }
    // a real analysis made on staging and "paid" in the simulator: the page after paying sees it as paid
    if (!DEMO && gracias && sim && sim.id && sim.metodo === "tarjeta" && s.indexOf("eq." + sim.id) > -1) {
      if (/\/rest\/v1\/orders\?/.test(s)) return f.apply(this, arguments).then(function (r) { return r.json().then(function (d) {
        var x = function (v) { if (v && typeof v === "object") { v.status = "pagado"; v.tier = sim.tier; } return v; };
        return new Response(JSON.stringify(Array.isArray(d) ? d.map(x) : x(d)), { status: r.status, headers: { "Content-Type": "application/json" } }); }); });
      // the report is only written after a real payment, so its numbers are the ones of the demo account
      if (/\/rest\/v1\/reports\?/.test(s)) return Date.now() - t0 < 7000 ? resp([]) : f("/stg/demo/reporte.json").then(function (r) { return r.json(); }).then(function (d) { return resp([{ puntajes: d.puntajes, potencial: d.potencial }]); });
    }
    return f.apply(this, arguments);
  };
  // that analysis is still unpaid for the server, so its account opens as the demo one
  if (!DEMO && gracias) document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="/panel"]'); if (!a || !leer()) return;
    e.preventDefault(); location.href = "/panel?demo=1" + (/ir=cuerpo/.test(a.href) ? "&ir=cuerpo" : "");
  }, true);
  // Small label so nobody confuses it with the real site.
  document.addEventListener("DOMContentLoaded", function () {
    var b = document.createElement("div");
    b.textContent = DEMO ? "STAGING · DEMO" : gracias && leer() ? "STAGING · NÚMEROS DE EJEMPLO" : "STAGING";
    b.setAttribute("style", "position:fixed;left:10px;" + (gracias ? "top:76px" : "bottom:10px") + ";z-index:2147483647;font:600 10px/1 Inter,system-ui,sans-serif;letter-spacing:.14em;color:#111;background:#FFD60A;padding:6px 8px;border-radius:6px;pointer-events:none;opacity:.9");
    document.body.appendChild(b);
  });
})();

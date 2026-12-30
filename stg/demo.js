/* Staging demo account: a full example analysis, served from this folder. Nothing reaches the real backend. */
(function () {
  var get = function (u) { var x = new XMLHttpRequest(); x.open("GET", u, false); x.send(); return JSON.parse(x.responseText); };
  var MED = get("/stg/demo/medidas.json"), REP = get("/stg/demo/reporte.json");
  var PREVIA = false; try { PREVIA = localStorage.getItem("rs_demo_previa") === "1"; } catch (e) {}
  var SIM = window.__RS_SIM && window.__RS_SIM.leer() || {}, TIER = SIM.tier === "soft" ? "soft" : "hard", OXXO = SIM.metodo === "oxxo";
  var T0 = Date.now(), GRACIAS = /^\/gracias/.test(location.pathname);
  var UID = "demo-0000", OID = "demo-orden-1";
  var USER = { id: UID, email: "demo@resalta.co", is_anonymous: false, created_at: "2026-11-02T16:00:00Z", user_metadata: { full_name: "Diego Ramírez" }, app_metadata: { provider: "email" } };
  var SES = { access_token: "demo", user: USER };
  var ANS = { nombre: "Diego Ramírez", sexo: "hombre", edad: 29, pais: "MX", objetivo: "verme mejor", estatura_cm: 176, peso_kg: 74 };
  var DB = {
    orders: [{ id: OID, user_id: UID, status: PREVIA || (GRACIAS && OXXO) ? "borrador" : "listo", tier: PREVIA ? null : TIER, origen: null, created_at: "2026-12-20T16:40:00Z", photos_consent_at: "2026-12-20T16:40:00Z", paid_at: "2026-12-20T16:52:00Z", delivered_at: "2026-12-20T17:00:00Z", medidas: MED, answers: ANS }],
    reports: PREVIA ? [] : [{ order_id: OID, data: REP }],
    fotos: [], fisico: [], eventos: [], leads: [], afiliados: []
  };
  var FOTOS = { frente: "/stg/demo/frente.jpg", perfil_izq: "/stg/demo/perfil_izq.jpg" };
  var urlDe = function (ruta) { var k = String(ruta).split("/").pop().replace(/\.jpg$/, ""); return FOTOS[k] ? location.origin + FOTOS[k] : null; };
  var pick = function (row, cols) {
    if (!cols || cols === "*") return row;
    var o = {};
    cols.split(",").forEach(function (c) {
      c = c.trim(); var m = c.match(/^(\w+):(\w+)->(\w+)$/);
      if (m) { o[m[1]] = row[m[2]] && row[m[2]][m[3]]; return; }
      if (c in row) o[c] = row[c];
    });
    return o;
  };
  function q(t) {
    var rows = (DB[t] || []).slice(), cols = "*", one = 0, write = null;
    if (t === "reports" && GRACIAS && Date.now() - T0 < 6000) rows = []; // on the page after paying, the report takes a moment, like the real one
    var b = {
      select: function (c) { if (c) cols = c; return b; }, insert: function (v) { write = v; return b; }, upsert: function (v) { write = v; return b; },
      update: function (v) { write = v; return b; }, delete: function () { write = {}; return b; },
      eq: function (k, v) { rows = rows.filter(function (r) { return r[k] == null || r[k] === v; }); return b; },
      neq: function () { return b; }, in: function (k, vs) { rows = rows.filter(function (r) { return vs.indexOf(r[k]) > -1; }); return b; },
      is: function () { return b; }, gte: function () { return b; }, lte: function () { return b; }, gt: function () { return b; }, lt: function () { return b; }, not: function () { return b; },
      order: function () { return b; }, limit: function () { return b; }, range: function () { return b; },
      single: function () { one = 1; return b; }, maybeSingle: function () { one = 2; return b; },
      then: function (ok, no) {
        var data = write && !cols ? null : rows.map(function (r) { return pick(r, cols); });
        if (one) data = data && data.length ? data[0] : (one === 1 ? {} : null);
        if (write && Array.isArray(write)) data = one ? write[0] : write;
        return Promise.resolve({ data: data, error: null }).then(ok, no);
      }
    };
    return b;
  }
  var mock = {
    auth: {
      getUser: async function () { return { data: { user: USER }, error: null }; },
      getSession: async function () { return { data: { session: SES }, error: null }; },
      onAuthStateChange: function () { return { data: { subscription: { unsubscribe: function () {} } } }; },
      signOut: async function () { try { localStorage.removeItem("rs_demo"); localStorage.removeItem(TK); } catch (e) {} return { error: null }; },
      signInWithPassword: async function () { return { data: { user: USER, session: SES }, error: null }; },
      signInAnonymously: async function () { return { data: { user: USER }, error: null }; },
      signInWithOAuth: async function () { location.href = "/panel"; return { error: null }; },
      signUp: async function () { return { data: { user: USER, session: SES }, error: null }; },
      updateUser: async function () { return { data: { user: USER }, error: null }; },
      linkIdentity: async function () { return { error: null }; },
      resetPasswordForEmail: async function () { return { error: null }; },
      exchangeCodeForSession: async function () { return { error: null }; }
    },
    from: q,
    rpc: function () { return Promise.resolve({ data: false, error: null }); },
    storage: { from: function () { return {
      createSignedUrl: async function (r) { var u = urlDe(r); return u ? { data: { signedUrl: u }, error: null } : { data: null, error: { message: "not found" } }; },
      createSignedUrls: async function (rs) { return { data: rs.map(function (r) { return { path: r, signedUrl: urlDe(r) }; }), error: null }; },
      upload: async function () { return { data: {}, error: null }; }, remove: async function () { return { data: [], error: null }; },
      list: async function () { return { data: [{ name: "frente.jpg" }, { name: "perfil_izq.jpg" }], error: null }; },
      getPublicUrl: function (r) { return { data: { publicUrl: urlDe(r) } }; }
    }; } },
    functions: { invoke: async function () { return { data: { ok: true }, error: null }; } },
    channel: function () { var c = { on: function () { return c; }, subscribe: function () { return c; } }; return c; }, removeChannel: function () {}
  };
  // the pages check this key before loading to decide if someone is signed in
  var TK = "sb-jxluabbugwdonqchbaxm-auth-token";
  try { var cur = localStorage.getItem(TK); if (!cur || cur.indexOf('"demo"') > -1) localStorage.setItem(TK, JSON.stringify({ access_token: "demo", demo: true })); } catch (e) {}
  var real;
  Object.defineProperty(window, "supabase", { configurable: true, get: function () { return real ? Object.assign({}, real, { createClient: function () { return mock; } }) : undefined; }, set: function (v) { real = v; } });
  window.__RS_DEMO = { fn: function (name) {
    if (name === "chat") return { respuesta: "Esto es la cuenta demo de staging. Aquí el chat responde con un texto de ejemplo para revisar el diseño." };
    return { ok: true };
  } };
})();

// Daily: tells every Resalta Plus subscriber about the next charge, at least 5 calendar days before it happens
// (Mexico's consumer law asks for that notice before an automatic renewal). One email per charge.
// Runs from cron once a day. Safe to run again: correos_log keeps which charge each notice was for.
// Secrets: STRIPE_SECRET_KEY, SITE_URL, SENDER_API_KEY, SENDER_FROM
import Stripe from "npm:stripe@16.12.0";
import { createClient } from "npm:@supabase/supabase-js@2.45.4";

const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { "Content-Type": "application/json" } });
const stripe = new Stripe(Deno.env.get("STRIPE_SECRET_KEY")!);
const admin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

// Email design shared with the other functions (copied here because each function deploys as one file).
const EM_SANS = "'Inter','Helvetica Neue',Helvetica,Arial,sans-serif";
const EM_MONO = "'SFMono-Regular',Menlo,Consolas,'Courier New',monospace";
const EM_SUAVE = "rgba(255,255,255,.82)";
const emCaja = (inner: string, pad = "26px 24px") => `<tr><td class="cd" bgcolor="#A0AEB9" style="background:rgba(255,255,255,.13);border:1px solid rgba(255,255,255,.26);border-radius:22px;padding:${pad}">${inner}</td></tr><tr><td style="height:14px;line-height:14px;font-size:0">&nbsp;</td></tr>`;
const emBoton = (texto: string, href: string) => `<tr><td align="center" style="padding:8px 0 22px"><a href="${href}" style="display:inline-block;background:#FFFFFF;color:#16191D;text-decoration:none;padding:17px 34px;border-radius:999px;font-family:${EM_SANS};font-size:16px;font-weight:600">${texto}</a></td></tr>`;
const emTexto = (html: string) => `<tr><td style="padding:0 4px 18px;font-family:${EM_SANS};font-size:17px;line-height:27px;color:#FFFFFF">${html}</td></tr>`;
function emShell(o: { site: string; etiqueta?: string; titulo?: string; filas: string; pie: string; preview?: string }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light"><title>Resalta</title>
<style>@media only screen and (max-width:520px){.pn{border-radius:0!important}.pi{padding:34px 18px 26px!important}.cd{padding:22px 18px!important}.ti{font-size:28px!important;line-height:34px!important}}</style></head>
<body style="margin:0;padding:0;background:#FFFFFF;-webkit-text-size-adjust:100%">
${o.preview ? `<div style="display:none;max-height:0;overflow:hidden;opacity:0">${o.preview}</div>` : ""}
<div style="width:100%;background-color:#FFFFFF;margin:0;padding:0"><center style="width:100%;table-layout:fixed;background-color:#FFFFFF">
<table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0" bgcolor="#FFFFFF" style="width:100%;min-width:100%;background:#FFFFFF"><tr><td align="center" valign="top" style="padding:32px 0;text-align:center">
<table role="presentation" class="pn" align="center" width="600" cellspacing="0" cellpadding="0" border="0" bgcolor="#97A6B2" style="margin:0 auto;width:100%;max-width:600px;background-color:#97A6B2;background-image:linear-gradient(180deg,#8B9BA8 0%,#A9B6C0 100%);border-radius:28px">
<tr><td class="pi" style="padding:44px 36px 26px;text-align:left">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr><td align="center" style="padding:0 0 30px"><a href="${o.site}" style="text-decoration:none"><img src="${o.site}/assets/img/email/logo-blanco.png" width="136" height="38" alt="resalta" style="display:block;border:0;width:136px;height:38px"></a></td></tr>
    ${o.etiqueta ? `<tr><td align="center" style="padding:0 0 16px"><span style="display:inline-block;font-family:${EM_MONO};font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:#FFFFFF;background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.32);border-radius:999px;padding:8px 16px">${o.etiqueta}</span></td></tr>` : ""}
    ${o.titulo ? `<tr><td align="center" class="ti" style="padding:0 0 28px;font-family:${EM_SANS};font-size:34px;line-height:40px;font-weight:300;letter-spacing:-.02em;color:#FFFFFF">${o.titulo}</td></tr>` : ""}
    ${o.filas}
  </table>
</td></tr></table>
<table role="presentation" align="center" width="600" cellspacing="0" cellpadding="0" border="0" style="margin:0 auto;width:100%;max-width:600px"><tr><td align="center" style="padding:20px 24px 8px;font-family:${EM_SANS};font-size:13px;line-height:20px;color:#5B6470">${o.pie}</td></tr></table>
</td></tr></table></center></div></body></html>`;
}


Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("ok");
  const key = Deno.env.get("SENDER_API_KEY"); if (!key) return json({ ok: false, motivo: "sin_sender" });
  const site = Deno.env.get("SITE_URL") ?? "https://resalta.co";
  // From 5 to 8 days ahead: a day the job doesn't run still leaves room to send it on time.
  const { data: filas, error } = await admin.from("suscripciones").select("user_id,stripe_subscription,periodo_fin")
    .in("estado", ["active", "trialing"]).eq("cancela", false)
    .gt("periodo_fin", new Date(Date.now() + 5 * 864e5).toISOString()).lt("periodo_fin", new Date(Date.now() + 8 * 864e5).toISOString());
  if (error) return json({ ok: false, error: "No se pudo leer" }, 500);
  let enviados = 0, fallidos = 0;
  for (const f of filas ?? []) {
    try {
      const sub = await stripe.subscriptions.retrieve(f.stripe_subscription);
      if (sub.cancel_at_period_end || !["active", "trialing"].includes(sub.status)) continue;
      const { data } = await admin.auth.admin.getUserById(f.user_id), email = data?.user?.email?.toLowerCase(); if (!email) continue;
      const dia = String(f.periodo_fin).slice(0, 10), tipo = `aviso_cobro_${dia}`;
      const { data: ya } = await admin.from("correos_log").select("id").eq("email", email).eq("tipo", tipo).eq("ok", true).limit(1);
      if (ya?.length) continue;
      const it = sub.items.data[0].price, cur = it.currency.toUpperCase(), n = (it.unit_amount ?? 0) / (cur === "CLP" ? 1 : 100);
      const cuando = new Date(f.periodo_fin).toLocaleDateString("es-MX", { day: "numeric", month: "long", timeZone: "America/Mexico_City" });
      const monto = `${n.toLocaleString("es-MX")} ${cur}`, asunto = `Tu Resalta Plus se renueva el ${cuando}`;
      const html = emShell({
        site, etiqueta: "Resalta Plus", titulo: `Se renueva el ${cuando}`, preview: `El cobro es de ${monto}. Ese día se libera tu escaneo nuevo.`,
        filas: emTexto(`<div style="text-align:center;color:${EM_SUAVE}">El ${cuando} se cobran ${monto} a tu tarjeta y se libera tu escaneo nuevo, para que veas cuánto cambiaste.</div>`)
          + emBoton("Ir a mi cuenta", `${site}/panel?utm_source=email&utm_medium=suscripcion&utm_campaign=aviso_cobro`)
          + emTexto(`<div style="text-align:center;font-size:14px;line-height:22px;color:${EM_SUAVE}">Si no quieres seguir, cancela antes de ese día en tu cuenta, en Mi plan y pagos. No se te cobra nada más.</div>`),
        pie: "Resalta · resalta.co",
      });
      const r = await fetch("https://api.sender.net/v2/message/send", {
        method: "POST", headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ from: { name: "Resalta", email: Deno.env.get("SENDER_FROM") ?? "contacto@resalta.co" }, to: { email }, subject: asunto, html }),
      });
      await admin.from("correos_log").insert({ email, tipo, asunto, ok: r.ok });
      r.ok ? enviados++ : fallidos++;
    } catch (e) { console.error("aviso cobro", f.user_id, e); fallidos++; }
  }
  return json({ ok: true, enviados, fallidos });
});

// Landmark editor: shows the points the measurements are built from on the customer's photo,
// lets them drag any point that landed in the wrong place, and measures again live.
// Front: the key points of the 478-point face model. Profile: the named points of the silhouette.
import { analizar, medir, resumen } from "/assets/js/medidas.js?v=25";
import { analizarPerfil, medirPuntos, ZONAS_PERFIL } from "/assets/js/perfil.js?v=30";

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const arm = (ms) => ms.length ? 10 * Math.pow(ms.reduce((t, m) => t + m.puntaje, 0) / ms.length / 100, 2.2) : 0;

// front points worth checking by hand, with a name the customer understands
const CLAVE = [
  [468, "Pupila"], [473, "Pupila"], [33, "Esquina externa del ojo"], [133, "Esquina interna del ojo"], [362, "Esquina interna del ojo"], [263, "Esquina externa del ojo"],
  [159, "Párpado superior"], [145, "Párpado inferior"], [386, "Párpado superior"], [374, "Párpado inferior"],
  [70, "Cola de la ceja"], [105, "Arco de la ceja"], [107, "Inicio de la ceja"], [300, "Cola de la ceja"], [334, "Arco de la ceja"], [336, "Inicio de la ceja"],
  [10, "Frente"], [9, "Entrecejo"], [168, "Puente de la nariz"], [193, "Puente de la nariz"], [417, "Puente de la nariz"],
  [129, "Ala de la nariz"], [358, "Ala de la nariz"], [1, "Punta de la nariz"], [2, "Base de la nariz"],
  [0, "Centro del labio superior"], [37, "Pico del labio"], [267, "Pico del labio"], [13, "Borde del labio superior"], [14, "Borde del labio inferior"], [17, "Labio inferior"],
  [61, "Comisura"], [291, "Comisura"], [234, "Pómulo"], [454, "Pómulo"], [116, "Pómulo"], [345, "Pómulo"],
  [172, "Ángulo de la mandíbula"], [397, "Ángulo de la mandíbula"], [58, "Mandíbula"], [288, "Mandíbula"],
  [148, "Mentón"], [377, "Mentón"], [152, "Punta del mentón"]
];
const NOMBRES_PERFIL = {
  Tr: "Inicio del cabello", G: "Frente (glabela)", N: "Entrecejo (nasion)", Prn: "Punta de la nariz", Cm: "Columela", Sn: "Base de la nariz",
  Ls: "Labio superior", Sto: "Unión de los labios", Li: "Labio inferior", B: "Hueco bajo el labio", Pog: "Mentón", Me: "Punta del mentón",
  C: "Ángulo del cuello", Ne: "Cuello"
};


// where each point goes: one line per point and the same point on an example face
const DONDE = {
  468: "Justo en el centro de la pupila, el círculo negro.", 473: "Justo en el centro de la pupila, el círculo negro.",
  33: "En la esquina de afuera del ojo, donde se juntan los párpados.", 263: "En la esquina de afuera del ojo, donde se juntan los párpados.",
  133: "En la esquina de adentro del ojo, junto a la nariz.", 362: "En la esquina de adentro del ojo, junto a la nariz.",
  159: "Sobre el borde del párpado de arriba, encima de la pupila.", 386: "Sobre el borde del párpado de arriba, encima de la pupila.",
  145: "Sobre el borde del párpado de abajo, debajo de la pupila.", 374: "Sobre el borde del párpado de abajo, debajo de la pupila.",
  70: "Donde termina la ceja, del lado de afuera.", 300: "Donde termina la ceja, del lado de afuera.",
  105: "En la parte más alta del arco de la ceja.", 334: "En la parte más alta del arco de la ceja.",
  107: "Donde empieza la ceja, del lado de la nariz.", 336: "Donde empieza la ceja, del lado de la nariz.",
  10: "Al centro de la frente, en la parte de arriba.", 9: "Al centro, justo entre las dos cejas.",
  168: "Al centro del puente de la nariz, a la altura de los ojos.",
  193: "A un costado del puente de la nariz, junto a la esquina interna del ojo.", 417: "A un costado del puente de la nariz, junto a la esquina interna del ojo.",
  129: "En el borde de afuera de la fosa nasal, donde la nariz es más ancha.", 358: "En el borde de afuera de la fosa nasal, donde la nariz es más ancha.",
  1: "En la punta de la nariz.", 2: "Al centro, donde la nariz se junta con el labio de arriba.",
  0: "Al centro del borde de arriba del labio superior.",
  37: "En el pico del arco de Cupido, lo más alto del labio de arriba.", 267: "En el pico del arco de Cupido, lo más alto del labio de arriba.",
  13: "Al centro, en el borde de abajo del labio superior.", 14: "Al centro, en el borde de arriba del labio inferior.",
  17: "Al centro del borde de abajo del labio inferior.",
  61: "En la esquina de la boca, donde se juntan los labios.", 291: "En la esquina de la boca, donde se juntan los labios.",
  234: "En el borde de la cara a la altura de los ojos, junto a la oreja.", 454: "En el borde de la cara a la altura de los ojos, junto a la oreja.",
  116: "Sobre el pómulo, abajo del ojo y hacia afuera.", 345: "Sobre el pómulo, abajo del ojo y hacia afuera.",
  172: "En la esquina de la mandíbula, donde la línea que baja de la oreja gira hacia el mentón.", 397: "En la esquina de la mandíbula, donde la línea que baja de la oreja gira hacia el mentón.",
  58: "Sobre el borde de la mandíbula, entre la esquina y el mentón.", 288: "Sobre el borde de la mandíbula, entre la esquina y el mentón.",
  148: "Sobre el borde del mentón, a un lado de la punta.", 377: "Sobre el borde del mentón, a un lado de la punta.",
  152: "En el punto más bajo del mentón, al centro.",
  Tr: "Donde empieza el cabello en la frente.", G: "En lo que más sobresale de la frente, a la altura de las cejas.",
  N: "En lo más hundido entre la frente y la nariz.", Prn: "En la punta de la nariz, lo que más sobresale.",
  Cm: "Debajo de la punta de la nariz, en la orilla de la piel entre las fosas.", Sn: "Donde la nariz se junta con el labio de arriba.",
  Ls: "En lo que más sobresale del labio de arriba.", Sto: "Donde se juntan los dos labios.", Li: "En lo que más sobresale del labio de abajo.",
  B: "En lo más hundido entre el labio de abajo y el mentón.", Pog: "En lo que más sobresale del mentón.", Me: "En el punto más bajo del mentón.",
  C: "Donde la línea de abajo de la mandíbula se junta con el cuello.", Ne: "Sobre la orilla de enfrente del cuello."
};
const EJ = {"h":{"f":{"0":[303.9,404.8],"1":[303.5,357.2],"2":[303.8,373.9],"9":[301.7,249.2],"10":[300.5,179.8],"13":[303.8,416.8],"14":[303.9,416.8],"17":[303.9,433.3],"33":[217.2,282.8],"37":[289.4,404.7],"58":[187.5,413],"61":[253.3,415.9],"70":[190.3,259.4],"105":[220.2,248.1],"107":[273.6,256.1],"116":[182.9,317.1],"129":[270.9,356.9],"133":[269.1,285.5],"145":[241.3,289.3],"148":[281.2,503.4],"152":[304.8,504.8],"159":[237.6,272.7],"168":[302.1,280.6],"172":[198.5,439],"193":[289.3,281.9],"234":[168.1,318.9],"263":[385.3,280.4],"267":[318.2,401.7],"288":[417.5,409],"291":[355.2,415.2],"300":[410.4,256.7],"334":[381.3,247],"336":[329.3,254.9],"345":[420.5,313.3],"358":[335.3,355.9],"362":[333.7,284.7],"374":[361.5,287.7],"377":[328.6,502.6],"386":[365,270.8],"397":[409.5,436],"417":[314.5,281.7],"454":[434.1,315],"468":[239.8,279.2],"473":[363.3,277.8]},"p":{"G":[164,196],"N":[165,233],"Prn":[131,290],"Cm":[136,300],"Sn":[154,310],"Ls":[151,335],"Sto":[159,344],"Li":[156,356],"B":[168,372],"Pog":[165,388],"Me":[178,411],"C":[236,426],"Ne":[267.8,478.7],"Tr":[194,106]}},"m":{"f":{"0":[304.2,407.4],"1":[303.8,362.6],"2":[304,378.6],"9":[302.8,253.6],"10":[302.3,191],"13":[304.2,419.8],"14":[304.2,420],"17":[304.2,440.6],"33":[221.5,289.5],"37":[290,409.3],"58":[196.5,411],"61":[254.5,415.5],"70":[195.2,262.6],"105":[222.1,254],"107":[273.8,260.5],"116":[188.9,321],"129":[272.6,361.9],"133":[271.6,293.7],"145":[243.9,297.2],"148":[282.6,495.8],"152":[304.5,497.4],"159":[240.9,279.6],"168":[303.1,287.6],"172":[207.5,435],"193":[290.6,289.1],"234":[177.2,321.9],"263":[385.2,288.7],"267":[318.5,404.2],"288":[410.5,410],"291":[353.9,415.4],"300":[410.3,261],"334":[383,252.6],"336":[331.7,258.4],"345":[418,319.4],"358":[335,361.6],"362":[334.8,293.8],"374":[362.9,296.8],"377":[326.7,495.7],"386":[365.4,279.3],"397":[400.5,434],"417":[315.6,288.9],"454":[429.1,320.4],"468":[244.2,287.3],"473":[362.8,287.1]},"p":{"G":[180,172],"N":[181,207],"Prn":[152,256],"Cm":[158,265],"Sn":[172,273],"Ls":[169,293],"Sto":[177,301],"Li":[175,314],"B":[185,324],"Pog":[183,339],"Me":[200,360],"C":[254,366],"Ne":[274.6,412.1],"Tr":[207,104]}}};
// pairs mirror each other: say which side of the photo
const PAR = { 468: 473, 33: 263, 133: 362, 159: 386, 145: 374, 70: 300, 105: 334, 107: 336, 193: 417, 129: 358, 37: 267, 61: 291, 234: 454, 116: 345, 172: 397, 58: 288, 148: 377 };
Object.entries({ ...PAR }).forEach(([a, b]) => { PAR[b] = +a; });
const ejemplo = (vista, k, sexo, espejo) => {
  const sx = sexo === "mujer" ? "m" : "h", f = vista === "perfil";
  const src = `/assets/img/guia/${sx}_${f ? "perfil" : "frente"}.webp`;
  const pt = EJ[sx][f ? "p" : "f"][k]; if (!pt) return "";
  const R = f ? 34 : 38, [x, y] = pt;
  return `<svg class="pe-ej${espejo ? " espejo" : ""}" viewBox="${x - R} ${y - R} ${2 * R} ${2 * R}" aria-hidden="true"><image href="${src}" width="600" height="804"/>
    <circle cx="${x}" cy="${y}" r="${R * 0.16}" class="pe-ej-halo"/><circle cx="${x}" cy="${y}" r="${R * 0.055}" class="pe-ej-dot" stroke-width="${R * 0.025}"/></svg>`;
};

let estado = null;

// opts: { vista: "frente"|"perfil", img: HTMLImageElement, sexo }. Resolves with the new analysis, or null if cancelled.
export function editarPuntos(opts) {
  return new Promise(async (resolver) => {
    const { vista, img, sexo } = opts;
    const d = document.createElement("div");
    d.className = "pe"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = `<div class="pe-box"><div class="pe-top"><div><p class="fq-k">Ajustar puntos · ${vista === "perfil" ? "Perfil" : "Frente"}</p>
      <p class="pe-h">Arrastra cualquier punto que no esté en su lugar</p></div><button type="button" class="fq-x" aria-label="Cerrar"><svg class="ri" aria-hidden="true"><use href="/assets/img/iconos.svg?v=3#cerrar"/></svg></button></div>
      <div class="pe-stage"><div class="pe-load"><div class="rep-spin" aria-hidden="true"></div><span>Buscando los puntos de tu cara…</span></div></div>
      <div class="pe-guia" aria-live="polite"><div class="pe-ej-w"></div><div class="pe-g-t"><p class="pe-sel">Toca un punto para ver dónde va</p><p class="pe-g-d">Te mostramos un ejemplo de dónde debe quedar cada punto.</p></div></div><div class="pe-bar"><div class="pe-now"><span class="pe-score"></span></div>
      <div class="pe-acc"><button type="button" class="btn btn-ghost pe-reset">Restablecer</button><button type="button" class="btn btn-primary pe-ok" disabled>Guardar y recalcular</button></div></div></div>`;
    document.body.appendChild(d); document.documentElement.classList.add("fq-abierto");
    requestAnimationFrame(() => d.classList.add("on"));
    const salir = (v) => { d.classList.remove("on"); document.documentElement.classList.remove("fq-abierto"); setTimeout(() => d.remove(), 200); document.removeEventListener("keydown", tecla); resolver(v); };
    const tecla = (e) => { if (e.key === "Escape") salir(null); };
    document.addEventListener("keydown", tecla);
    d.querySelector(".fq-x").onclick = () => salir(null);

    let r;
    try { r = vista === "perfil" ? await analizarPerfil(img, sexo) : await analizar(img, sexo); }
    catch (e) { d.querySelector(".pe-load").innerHTML = "<span>No pudimos encontrar los puntos en esta foto.</span>"; return; }

    const orig = vista === "perfil" ? JSON.parse(JSON.stringify(r.puntos)) : r.puntos.map(p => ({ ...p }));
    estado = { vista, r, sexo, img, pts: vista === "perfil" ? JSON.parse(JSON.stringify(r.puntos)) : r.puntos.map(p => ({ ...p })), base: arm(r.medidas), cambios: 0 };
    const lista = vista === "perfil" ? Object.keys(estado.pts).filter(k => estado.pts[k]).map(k => [k, NOMBRES_PERFIL[k] || k]) : CLAVE;

    const c = r.caja, w = c.x1 - c.x0, h = c.y1 - c.y0, lado = Math.max(w, h) * 1.3;
    const cx = (c.x0 + c.x1) / 2, cy = (c.y0 + c.y1) / 2, vx = cx - lado / 2, vy = cy - lado / 2, rad = lado / 110;
    const stage = d.querySelector(".pe-stage");
    stage.innerHTML = `<svg class="pe-svg" viewBox="${vx} ${vy} ${lado} ${lado}" role="img" aria-label="Tu foto con los puntos de medición">
      <rect x="${vx}" y="${vy}" width="${lado}" height="${lado}" fill="#0E1114"/><image href="${esc(img.src)}" width="${r.ancho}" height="${r.alto}"/>
      <g class="pe-lin" stroke-width="${rad * 0.35}"></g><g class="pe-pts"></g></svg>`;
    const svg = stage.querySelector("svg"), gp = svg.querySelector(".pe-pts"), gl = svg.querySelector(".pe-lin");
    const get = (k) => estado.pts[k];
    const sel = d.querySelector(".pe-sel"), score = d.querySelector(".pe-score"), ok = d.querySelector(".pe-ok");
    const gw = d.querySelector(".pe-ej-w"), gd = d.querySelector(".pe-g-d"), gbox = d.querySelector(".pe-guia");
    const guia = (k) => {
      const nombre = (lista.find(([kk]) => String(kk) === String(k)) || [, ""])[1];
      let lado = "";
      if (vista !== "perfil" && PAR[k] != null && get(PAR[k])) lado = get(k).x < get(PAR[k]).x ? "Lado izquierdo de la foto" : "Lado derecho de la foto";
      sel.innerHTML = `${esc(nombre)}${lado ? `<span class="pe-lado">${lado}</span>` : ""}`;
      gd.textContent = DONDE[k] || "";
      // show the example the same way round as the customer's photo
      const sx = sexo === "mujer" ? "m" : "h";
      let espejo = false;
      if (vista === "perfil") { const P = estado.pts, mira = P.Prn && P.Tr ? P.Prn.x < P.Tr.x : (P.Prn && P.C ? P.Prn.x < P.C.x : true); espejo = !mira; }
      else if (PAR[k] != null && get(PAR[k])) { const e = EJ[sx].f; espejo = (get(k).x < get(PAR[k]).x) !== (e[k][0] < e[PAR[k]][0]); }
      gw.innerHTML = ejemplo(vista, k, sexo, espejo); gbox.classList.toggle("con", !!gw.innerHTML);
    };

    const dibujar = () => {
      gp.innerHTML = lista.map(([k, n]) => { const p = get(k); return p ? `<g class="pe-p" data-k="${k}" tabindex="0" aria-label="${esc(n)}"><circle class="pe-hit" cx="${p.x}" cy="${p.y}" r="${rad * 3.2}"/><circle class="pe-dot" cx="${p.x}" cy="${p.y}" r="${rad}" stroke-width="${rad * 0.45}"/></g>` : ""; }).join("");
    };
    const medirAhora = () => {
      let ms;
      if (vista === "perfil") ms = medirPuntos(estado.pts, r.d, sexo);
      else ms = medir(estado.pts, sexo);
      estado.medidas = ms;
      const a = arm(ms), dlt = a - estado.base;
      score.innerHTML = `Armonía de ${vista === "perfil" ? "perfil" : "frente"} <b>${a.toFixed(1)}</b>${Math.abs(dlt) >= 0.05 ? ` <em class="${dlt > 0 ? "fq-ok" : "fq-bad"}">${dlt > 0 ? "+" : "−"}${Math.abs(dlt).toFixed(1)}</em>` : ""}`;
    };
    // guide lines through a few points so a misplaced one stands out
    const guias = () => {
      const L = vista === "perfil" ? [["G", "N"], ["N", "Prn"], ["Prn", "Sn"], ["Sn", "Ls"], ["Ls", "Li"], ["Li", "B"], ["B", "Pog"], ["Pog", "Me"], ["Me", "C"]]
        : [[468, 473], [33, 133], [362, 263], [70, 105], [105, 107], [300, 334], [334, 336], [129, 358], [61, 291], [172, 58], [58, 148], [148, 152], [152, 377], [377, 288], [288, 397]];
      gl.innerHTML = L.map(([a, b]) => { const p = get(a), q = get(b); return p && q ? `<line x1="${p.x}" y1="${p.y}" x2="${q.x}" y2="${q.y}"/>` : ""; }).join("");
    };
    dibujar(); guias(); medirAhora();

    // dragging
    const aSvg = (e) => { const pt = svg.createSVGPoint(); pt.x = e.clientX; pt.y = e.clientY; return pt.matrixTransform(svg.getScreenCTM().inverse()); };
    let arrastre = null;
    svg.addEventListener("pointerdown", (e) => {
      const g = e.target.closest(".pe-p"); if (!g) return;
      e.preventDefault(); const k = vista === "perfil" ? g.dataset.k : +g.dataset.k;
      arrastre = { k, id: e.pointerId }; svg.setPointerCapture(e.pointerId);
      gp.querySelectorAll(".pe-p").forEach(x => x.classList.toggle("on", x === g));
      guia(k);
    });
    svg.addEventListener("pointermove", (e) => {
      if (!arrastre || e.pointerId !== arrastre.id) return;
      const p = aSvg(e), q = get(arrastre.k); q.x = p.x; q.y = p.y;
      const g = gp.querySelector(`.pe-p[data-k="${arrastre.k}"]`);
      g.querySelectorAll("circle").forEach(cc => { cc.setAttribute("cx", p.x); cc.setAttribute("cy", p.y); });
      guias(); medirAhora(); estado.cambios++; ok.disabled = false;
    });
    const soltar = () => { arrastre = null; };
    gp.addEventListener("focusin", (e) => { const g = e.target.closest(".pe-p"); if (g) { gp.querySelectorAll(".pe-p").forEach(x => x.classList.toggle("on", x === g)); guia(vista === "perfil" ? g.dataset.k : +g.dataset.k); } });
    svg.addEventListener("pointerup", soltar); svg.addEventListener("pointercancel", soltar);

    d.querySelector(".pe-reset").onclick = () => {
      estado.pts = vista === "perfil" ? JSON.parse(JSON.stringify(orig)) : orig.map(p => ({ ...p }));
      dibujar(); guias(); medirAhora(); ok.disabled = true; sel.textContent = "Toca un punto para ver dónde va"; gd.textContent = "Te mostramos un ejemplo de dónde debe quedar cada punto."; gw.innerHTML = ""; gbox.classList.remove("con");
    };
    ok.onclick = () => {
      const ms = estado.medidas;
      let out;
      if (vista === "perfil") {
        const zonas = ZONAS_PERFIL.map(([id, nombre]) => { const xs = ms.filter(x => x.zona === id); return { id, nombre, puntaje: xs.length ? Math.round(xs.reduce((t, x) => t + x.puntaje, 0) / xs.length) : null }; }).filter(z => z.puntaje !== null);
        out = { ...r, puntos: estado.pts, medidas: ms, resumen: { zonas, general: Math.round(zonas.reduce((t, z) => t + z.puntaje, 0) / zonas.length) } };
      } else {
        out = { ...r, puntos: estado.pts, medidas: ms, resumen: resumen(ms) };
      }
      salir(out);
    };
  });
}

/* =====================================================================
   Diagramas do campus como microrrede (SVG + fragmentos). Mesmas
   primitivas de microrredes.js (copiadas: os dois arquivos são
   independentes); cada g(i) é um fragmento do revealjs.

   Uso (depois do primeiro diagrama do deck):
     ::: {.nova-svg data-nova-diagram="campus-microrrede"}
     :::
     <script src="anims/campus.js"></script>

   Diagramas: campus-microrrede, microrrede-dados, camadas-ems, escalas-tempo,
   curva-demanda (curvas ilustrativas), plataforma-aberta
   ===================================================================== */
(function () {
  "use strict";

  const C = { ink: "#1D1C1A", muted: "#77736A", grey: "#5F6368", rule: "#DDD7CB", navy: "#1B365D",
    rose: "#A63D4A", paper: "#F7F5F0", flow: "#D27A22", dc: "#7B4FD0", green: "#2E9C6B",
    blue: "#3A6EDB", sun: "#E0A21B" };
  const SERIF = '"Source Serif 4", Georgia, serif', SANS = '"Inter", sans-serif';
  const NS = "http://www.w3.org/2000/svg";

  // estilos das animações contínuas (uma vez por página)
  if (!document.getElementById("mg-style")) {
    const st = document.createElement("style");
    st.id = "mg-style";
    st.textContent = `
      .reveal .nova-svg .mg-flow { stroke-dasharray: 14 16; animation: mg-flow 1.3s linear infinite; }
      @keyframes mg-flow { to { stroke-dashoffset: -30; } }
      .reveal .nova-svg .mg-spin { transform-box: view-box; animation: mg-spin 4s linear infinite; }
      @keyframes mg-spin { to { transform: rotate(360deg); } }
      .reveal .nova-svg .mg-blade { transform-box: view-box; animation: mg-blade 8s ease-in-out infinite; }
      @keyframes mg-blade { 0%,42% { transform: rotate(0); } 50%,92% { transform: rotate(-32deg); } 100% { transform: rotate(0); } }
      .reveal .nova-svg .mg-on { animation: mg-on 8s ease-in-out infinite; }
      @keyframes mg-on { 0%,42% { opacity: 1; } 50%,92% { opacity: 0; } 100% { opacity: 1; } }
      .reveal .nova-svg .mg-off { animation: mg-off 8s ease-in-out infinite; }
      @keyframes mg-off { 0%,42% { opacity: 0; } 50%,92% { opacity: 1; } 100% { opacity: 0; } }
      @media (prefers-reduced-motion: reduce) {
        .reveal .nova-svg .mg-flow, .reveal .nova-svg .mg-spin, .reveal .nova-svg .mg-blade { animation: none; }
      }
      html.print-pdf .reveal .nova-svg .mg-flow, html.print-pdf .reveal .nova-svg .mg-spin,
      html.print-pdf .reveal .nova-svg .mg-blade, html.print-pdf .reveal .nova-svg .mg-on { animation: none; }
      html.print-pdf .reveal .nova-svg .mg-off { animation: none; opacity: 0; }`;
    document.head.appendChild(st);
  }

  // ---------------------------------------------------------------
  // Primitivas
  // ---------------------------------------------------------------
  const el = (tag, attrs = {}, parent) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) n.setAttribute(k, v);
    if (parent) parent.appendChild(n);
    return n;
  };
  // Texto; "P_1" e "ω_{MG}" viram subscritos
  function txt(p, s, x, y, o = {}) {
    const t = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || C.ink,
      "font-family": o.family || SANS, "font-size": o.size || 20, "font-style": o.italic ? "italic" : "normal",
      "font-weight": o.weight || 400, class: "fade" + (o.cls ? " " + o.cls : "") }, p);
    let down = false;
    String(s).split(/(_\{[^}]*\}|_[\wα-ωΑ-Ω*]+)/).forEach((part) => {
      if (!part) return;
      const sub = part.match(/^_\{?([^}]*)\}?$/);
      const ts = el("tspan", sub ? { dy: "0.3em", "font-size": "72%" } : down ? { dy: "-0.3em" } : {}, t);
      ts.textContent = sub ? sub[1] : part;
      down = !!sub;
    });
    return t;
  }
  const serif = (p, s, x, y, o = {}) => txt(p, s, x, y, { family: SERIF, size: 28, ...o });
  const math = (p, s, x, y, o = {}) => txt(p, s, x, y, { family: SERIF, italic: true, size: 30, ...o });
  const note = (p, s, x, y, o = {}) => txt(p, s, x, y, { family: SERIF, italic: true, size: 24, color: C.rose, ...o });
  const cap = (p, s, x, y, o = {}) => txt(p, s, x, y, { size: 19, color: C.grey, ...o });
  const title = (p, s, x, y, o = {}) => txt(p, s, x, y, { family: SERIF, size: 30, weight: 600, color: C.navy, ...o });

  // traço que se desenha (dentro de fragmentos)
  const ink = (p, d, color = C.ink, w = 3, extra = {}) => el("path", { d, fill: "none", stroke: color,
    "stroke-width": w, "stroke-linecap": "round", "stroke-linejoin": "round", pathLength: 1, class: "ink", ...extra }, p);
  const poly = (pts) => "M" + pts.map((q) => q.join(",")).join(" L");
  const wire = (p, pts, color = C.ink, w = 3) => ink(p, poly(pts), color, w);
  // traço estático (surge com fade)
  const path = (p, d, o = {}) => el("path", { d, fill: o.fill || "none", stroke: o.color || C.ink,
    "stroke-width": o.w || 2.5, "stroke-linecap": "round", "stroke-linejoin": "round",
    ...(o.dash ? { "stroke-dasharray": o.dash } : {}), class: "fade" + (o.cls ? " " + o.cls : ""),
    ...(o.style ? { style: o.style } : {}), ...(o.opacity != null ? { opacity: o.opacity } : {}) }, p);
  const dashed = (p, pts, color = C.rose, w = 2.2) => path(p, poly(pts), { color, w, dash: "7 7" });
  function head(p, x, y, dir, color = C.ink, L = 15, Wd = 7) {
    const pts = { r: [[x, y], [x - L, y - Wd], [x - L, y + Wd]], l: [[x, y], [x + L, y - Wd], [x + L, y + Wd]],
      u: [[x, y], [x - Wd, y + L], [x + Wd, y + L]], d: [[x, y], [x - Wd, y - L], [x + Wd, y - L]] }[dir];
    el("polygon", { points: pts.map((q) => q.join(",")).join(" "), fill: color, class: "fade" }, p);
  }
  const dirOf = (a, b) => (b[0] > a[0] ? "r" : b[0] < a[0] ? "l" : b[1] < a[1] ? "u" : "d");
  function arrow(p, pts, color = C.ink, w = 2.8) {
    wire(p, pts, color, w);
    const [a, b] = pts.slice(-2);
    head(p, b[0], b[1], dirOf(a, b), color);
  }
  function darrow(p, pts, color = C.rose, w = 2.2) {
    dashed(p, pts, color, w);
    const [a, b] = pts.slice(-2);
    head(p, b[0], b[1], dirOf(a, b), color, 13, 6);
  }
  // fluxo de potência: tracejado que corre no sentido do caminho
  const flow = (p, pts, o = {}) => path(p, poly(pts), { color: o.color || C.flow, w: o.w || 5,
    cls: "mg-flow" + (o.cls ? " " + o.cls : ""), opacity: o.opacity ?? 0.85 });
  const dot = (p, x, y, r = 6, color = C.ink) => el("circle", { cx: x, cy: y, r, fill: color, class: "fade" }, p);

  // barramento (linha grossa)
  function bus(p, x1, x2, y, color = C.navy, label, o = {}) {
    ink(p, `M${x1},${y} L${x2},${y}`, color, 8);
    if (label) cap(p, label, o.lx ?? x2, o.ly ?? y - 16, { anchor: o.anchor || "end", color, weight: 600, size: 18 });
  }
  function vbus(p, x, y1, y2, color = C.navy, label) {
    ink(p, `M${x},${y1} L${x},${y2}`, color, 8);
    if (label) cap(p, label, x, y1 - 14, { color, weight: 600, size: 18 });
  }
  // caixa com uma ou mais linhas (1ª em serifa)
  function box(p, x, y, w, h, lines, o = {}) {
    const col = o.color || C.navy;
    el("rect", { x, y, width: w, height: h, rx: 10, fill: o.fill || "rgba(27,54,93,0.06)", stroke: col,
      "stroke-width": o.sw || 2.5, class: "fade" }, p);
    const L = [].concat(lines), gap = o.gap || 30;
    const y0 = y + h / 2 - ((L.length - 1) * gap) / 2 + 8;
    L.forEach((s, i) => {
      if (i === 0 && !o.sans) txt(p, s, x + w / 2, y0, { family: SERIF, size: o.size || 26, color: col,
        italic: o.italic, weight: o.weight || 400 });
      else txt(p, s, x + w / 2, y0 + i * gap, { size: o.sub || 18, color: i === 0 ? col : C.grey });
    });
  }
  function sum(p, x, y, signs = {}) {
    el("circle", { cx: x, cy: y, r: 22, fill: C.paper, stroke: C.ink, "stroke-width": 2.5, class: "fade" }, p);
    txt(p, "Σ", x, y + 8, { family: SERIF, size: 22 });
    if (signs.left) txt(p, signs.left, x - 34, y - 14, { size: 22 });
    if (signs.bottom) txt(p, signs.bottom, x - 18, y + 46, { size: 26, color: C.rose });
  }

  // ---------------------------------------------------------------
  // Símbolos e ícones
  // ---------------------------------------------------------------
  function sym(p, k, x, y, w, color) {
    if (k === "=") {
      path(p, `M${x - w / 2},${y - 4} H${x + w / 2}`, { color, w: 2.2 });
      path(p, `M${x - w / 2},${y + 4} H${x + w / 2}`, { color, w: 2.2, dash: "4 3" });
    } else path(p, `M${x - w / 2},${y} q${w / 4},${-w / 2.4} ${w / 2},0 t${w / 2},0`, { color, w: 2.2 });
  }
  // conversor: quadrado com diagonal; a (entrada) em cima à esquerda, b embaixo à direita
  function conv(p, x, y, a = "=", b = "~", s = 60, o = {}) {
    const h = s / 2, col = o.color || C.ink;
    el("rect", { x: x - h, y: y - h, width: s, height: s, rx: 6, fill: o.fill || C.paper, stroke: col,
      "stroke-width": o.sw || 2.5, class: "fade" }, p);
    el("line", { x1: x - h, y1: y + h, x2: x + h, y2: y - h, stroke: col, "stroke-width": 1.6, class: "fade" }, p);
    sym(p, a, x - h * 0.45, y - h * 0.42, s * 0.3, col);
    sym(p, b, x + h * 0.45, y + h * 0.48, s * 0.3, col);
    if (o.label) cap(p, o.label, x + h + 10, y + 6, { anchor: "start", size: o.lsize || 17, color: o.lcolor || C.grey,
      weight: o.lweight || 400 });
  }
  // gerador síncrono
  function gen(p, x, y, r = 36, label, o = {}) {
    el("circle", { cx: x, cy: y, r, fill: o.fill || C.paper, stroke: o.color || C.ink, "stroke-width": 2.6, class: "fade" }, p);
    sym(p, "~", x, y + 4, r * 1.1, o.color || C.ink);
    if (label) cap(p, label, x, y + r + 26, { size: 18 });
  }
  function xfmr(p, x, y, r = 22, color = C.ink) {
    el("circle", { cx: x - r * 0.55, cy: y, r, fill: "none", stroke: color, "stroke-width": 2.4, class: "fade" }, p);
    el("circle", { cx: x + r * 0.55, cy: y, r, fill: "none", stroke: color, "stroke-width": 2.4, class: "fade" }, p);
  }
  // torre de transmissão (topo em y, altura h)
  function tower(p, x, y, h, color = C.grey) {
    const w = h * 0.26;
    path(p, `M${x - w},${y + h} L${x},${y} L${x + w},${y + h}`, { color, w: 2.4 });
    path(p, `M${x - w * 0.9},${y + h * 0.12} H${x + w * 0.9} M${x - w * 0.7},${y + h * 0.3} H${x + w * 0.7}`, { color, w: 2.4 });
    path(p, `M${x - w * 0.55},${y + h * 0.55} L${x + w * 0.35},${y + h * 0.75} M${x + w * 0.55},${y + h * 0.55} L${x - w * 0.35},${y + h * 0.75}`, { color, w: 1.6 });
  }
  function house(p, x, yb, s = 70, o = {}) {
    const col = o.color || C.ink;
    path(p, `M${x - s / 2},${yb} V${yb - s * 0.6} L${x},${yb - s * 1.02} L${x + s / 2},${yb - s * 0.6} V${yb} Z`,
      { color: col, w: 2.4, fill: o.fill || "rgba(27,54,93,0.05)" });
    path(p, `M${x - s * 0.1},${yb} V${yb - s * 0.32} H${x + s * 0.1} V${yb}`, { color: col, w: 2 });
    if (o.label) cap(p, o.label, x, yb + 26, { size: 17 });
  }
  function factory(p, x, yb, s = 90, o = {}) {
    const col = o.color || C.ink, L = x - s / 2;
    path(p, `M${L},${yb} V${yb - s * 0.45} L${L + s / 4},${yb - s * 0.65} V${yb - s * 0.45} L${L + s / 2},${yb - s * 0.65} V${yb - s * 0.45} L${L + s * 0.75},${yb - s * 0.65} V${yb - s * 0.9} H${L + s * 0.88} V${yb - s * 0.45} H${L + s} V${yb} Z`,
      { color: col, w: 2.4, fill: "rgba(27,54,93,0.05)" });
    if (o.label) cap(p, o.label, x, yb + 26, { size: 17 });
  }
  function pv(p, x, y, s = 80, o = {}) {
    const a = [x - s / 2, y + s * 0.22], b = [x - s / 4, y - s * 0.22], c = [x + s / 2, y - s * 0.22], d = [x + s / 4, y + s * 0.22];
    path(p, poly([a, b, c, d]) + " Z", { color: C.blue, w: 2.4, fill: "rgba(58,110,219,0.12)" });
    path(p, `M${x - s * 0.375},${y} H${x + s * 0.375} M${x - s / 12},${y - s * 0.22} L${x - s / 3 + s / 12},${y + s * 0.22} M${x + s / 6},${y - s * 0.22} L${x - s / 12 + s / 12},${y + s * 0.22}`,
      { color: C.blue, w: 1.4 });
    if (o.sun !== false) {
      const sx = x + s * 0.5, sy = y - s * 0.55, r = s * 0.11;
      el("circle", { cx: sx, cy: sy, r, fill: "rgba(224,162,27,0.25)", stroke: C.sun, "stroke-width": 2, class: "fade" }, p);
      let d = "";
      for (let k = 0; k < 8; k++) {
        const t = (k * Math.PI) / 4;
        d += `M${sx + Math.cos(t) * r * 1.5},${sy + Math.sin(t) * r * 1.5} L${sx + Math.cos(t) * r * 2.2},${sy + Math.sin(t) * r * 2.2} `;
      }
      path(p, d, { color: C.sun, w: 1.8 });
    }
    if (o.label) cap(p, o.label, x, y + s * 0.22 + 28, { size: 17 });
  }
  // turbina eólica: base em yb, altura s; pás giram
  function wind(p, x, yb, s = 120, o = {}) {
    const hy = yb - s;
    path(p, `M${x - s * 0.04},${yb} L${x - s * 0.015},${hy} M${x + s * 0.04},${yb} L${x + s * 0.015},${hy}`, { color: C.ink, w: 2.4 });
    const g = el("g", { class: "mg-spin", style: `transform-origin: ${x}px ${hy}px` }, p);
    for (let k = 0; k < 3; k++) {
      const t = -Math.PI / 2 + (k * 2 * Math.PI) / 3, L = s * 0.48, c = Math.cos(t), sn = Math.sin(t);
      const tipx = x + c * L, tipy = hy + sn * L, nx = -sn * s * 0.05, ny = c * s * 0.05;
      path(g, `M${x},${hy} Q${x + c * L * 0.35 + nx},${hy + sn * L * 0.35 + ny} ${tipx},${tipy} Q${x + c * L * 0.5},${hy + sn * L * 0.5} ${x},${hy} Z`,
        { color: C.ink, w: 1.8, fill: "rgba(29,28,26,0.08)" });
    }
    dot(p, x, hy, 5);
    if (o.label) cap(p, o.label, x, yb + 26, { size: 17 });
  }
  function battery(p, x, y, s = 70, o = {}) {
    const w = s, h = s * 0.62;
    el("rect", { x: x - w / 2, y: y - h / 2, width: w, height: h, rx: 6, fill: "rgba(46,156,107,0.12)",
      stroke: C.green, "stroke-width": 2.4, class: "fade" }, p);
    el("rect", { x: x - w * 0.12, y: y - h / 2 - 8, width: w * 0.24, height: 8, rx: 2, fill: C.green, class: "fade" }, p);
    txt(p, "+  −", x, y + 8, { size: s * 0.3, color: C.green, weight: 600 });
    if (o.label) cap(p, o.label, x, y + h / 2 + 26, { size: 17 });
  }
  function dcload(p, x, y, s = 70, o = {}) {
    el("rect", { x: x - s / 2, y: y - s * 0.35, width: s, height: s * 0.7, rx: 6, fill: "rgba(123,79,208,0.08)",
      stroke: C.dc, "stroke-width": 2.4, class: "fade" }, p);
    sym(p, "=", x, y, s * 0.4, C.dc);
    if (o.label) cap(p, o.label, x, y + s * 0.35 + 26, { size: 17 });
  }
  // terminal de terra
  const ground = (p, x, y) => path(p, `M${x - 22},${y} H${x + 22} M${x - 14},${y + 8} H${x + 14} M${x - 6},${y + 16} H${x + 6}`, { w: 2.4 });
  // chave: terminais em x±30; "anim" = abre e fecha em ciclo
  function sw(p, x, y, o = {}) {
    const col = o.color || C.ink;
    el("circle", { cx: x - 30, cy: y, r: 5, fill: col, class: "fade" }, p);
    el("circle", { cx: x + 30, cy: y, r: 5, fill: C.paper, stroke: col, "stroke-width": 2.4, class: "fade" }, p);
    const end = o.open ? `${x + 20},${y - 34}` : `${x + 26},${y}`;
    path(p, `M${x - 30},${y} L${end}`, { color: col, w: 3.4, cls: o.anim ? "mg-blade" : "",
      style: o.anim ? `transform-origin: ${x - 30}px ${y}px` : undefined });
  }
  // indutor (bobina) de x1 a x2 na altura y
  function coil(p, x1, x2, y, n = 4, color = C.ink) {
    const step = (x2 - x1) / n;
    let d = `M${x1},${y}`;
    for (let k = 0; k < n; k++) d += ` a${step / 2},${step / 2} 0 0,1 ${step},0`;
    ink(p, d, color, 3);
  }
  // capacitor em derivação: nó (x, y) até o terra
  function shuntCap(p, x, y, h = 40) {
    wire(p, [[x, y], [x, y + h]]);
    path(p, `M${x - 20},${y + h} H${x + 20} M${x - 20},${y + h + 12} H${x + 20}`, { w: 3 });
    wire(p, [[x, y + h + 12], [x, y + h + 40]]);
    ground(p, x, y + h + 40);
  }
  // fonte de corrente (seta) ou de tensão (~)
  function source(p, x, y, r, kind, color = C.ink) {
    el("circle", { cx: x, cy: y, r, fill: C.paper, stroke: color, "stroke-width": 2.6, class: "fade" }, p);
    if (kind === "i") { path(p, `M${x},${y + r * 0.55} V${y - r * 0.5}`, { color, w: 2.6 }); head(p, x, y - r * 0.6, "u", color, 12, 6); }
    else sym(p, "~", x, y + 4, r * 1.1, color);
  }
  // unidade pendurada num barramento: cadeia de conversores (de cima p/ baixo) + ícone
  function unit(p, x, yBus, chain, icon, o = {}) {
    const s = 56, gap = 84;
    let y = yBus;
    chain.forEach(([a, b], i) => {
      const cy = yBus + 70 + i * gap;
      wire(p, [[x, y], [x, cy - s / 2]]);
      conv(p, x, cy, a, b, s, { color: o.color });
      y = cy + s / 2;
    });
    const iy = yBus + 70 + chain.length * gap + 10;
    wire(p, [[x, y], [x, iy - 40]]);
    const L = o.label;
    if (icon === "pv") pv(p, x, iy - 5, 84, { label: L });
    else if (icon === "battery") battery(p, x, iy, 72, { label: L });
    else if (icon === "wind") wind(p, x, iy + 130, 110, { label: L });
    else if (icon === "house") house(p, x, iy + 38, 70, { label: L });
    else if (icon === "dcload") dcload(p, x, iy, 70, { label: L });
    else if (icon === "gen") gen(p, x, iy, 34, L);
    return { n: chain.length, yEnd: iy };
  }
  // número de estágios de conversão
  function badge(p, x, y, n) {
    el("circle", { cx: x, cy: y, r: 17, fill: n ? C.rose : C.green, class: "fade" }, p);
    txt(p, String(n), x, y + 7, { size: 19, color: "#fff", weight: 700 });
  }

  // ---------------------------------------------------------------
  // Diagramas do campus
  // ---------------------------------------------------------------
  // prédio: base em yb, largura w, altura h, janelas em grade
  function predio(p, x, yb, w = 120, h = 100, o = {}) {
    const col = o.color || C.navy, x0 = x - w / 2, y0 = yb - h;
    el("rect", { x: x0, y: y0, width: w, height: h, rx: 4, fill: "rgba(27,54,93,0.05)", stroke: col,
      "stroke-width": 2.4, class: "fade" }, p);
    const nc = Math.max(2, Math.round(w / 34)), nr = Math.max(2, Math.round(h / 34));
    const ww = w / (nc * 1.8), hh = h / (nr * 2.2);
    for (let i = 0; i < nc; i++)
      for (let j = 0; j < nr; j++)
        el("rect", { x: x0 + (i + 0.4) * (w / nc), y: y0 + (j + 0.35) * (h / nr), width: ww, height: hh, rx: 1.5,
          fill: "rgba(58,110,219,0.18)", class: "fade" }, p);
    if (o.label) cap(p, o.label, x, yb + 26, { size: 17 });
    if (o.sub) cap(p, o.sub, x, yb + 48, { size: 15, color: C.muted });
  }
  // eletroposto (VE)
  function ve(p, x, y, s = 64, o = {}) {
    el("rect", { x: x - s * 0.32, y: y - s / 2, width: s * 0.64, height: s, rx: 6, fill: "rgba(210,122,34,0.10)",
      stroke: C.flow, "stroke-width": 2.4, class: "fade" }, p);
    path(p, `M${x + 4},${y - s * 0.3} L${x - 8},${y + 2} H${x + 6} L${x - 4},${y + s * 0.3}`, { color: C.flow, w: 2.6 });
    if (o.label) cap(p, o.label, x, y + s / 2 + 26, { size: 17 });
  }
  // eixo com rótulo (gráficos esquemáticos)
  function axes(p, x0, y0, x1, y1, xl, yl) {
    path(p, `M${x0},${y1} V${y0} H${x1}`, { color: C.grey, w: 2 });
    head(p, x1, y0, "r", C.grey, 12, 6); head(p, x0, y1, "u", C.grey, 12, 6);
    if (xl) cap(p, xl, x1, y0 + 44, { anchor: "end" });
    if (yl) cap(p, yl, x0 + 12, y1 + 6, { anchor: "start" });
  }
  const curve = (f, t0, t1, X, Y, n = 160) => {
    let d = "";
    for (let k = 0; k <= n; k++) { const t = t0 + ((t1 - t0) * k) / n; d += (k ? " L" : "M") + X(t).toFixed(1) + "," + Y(f(t)).toFixed(1); }
    return d;
  };

  const DIAGRAMS = {
    // ---------------- o campus visto como microrrede ----------------
    "campus-microrrede"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 620");
      const Y = 350;
      tower(svg, 80, 230, 210);
      cap(svg, "rede da distribuidora", 80, 470);
      cap(svg, "média tensão", 80, 492, { size: 15, color: C.muted });
      wire(svg, [[105, Y], [250, Y]]);
      xfmr(svg, 280, Y);
      cap(svg, "subestação", 280, Y + 46, { size: 16 });
      wire(svg, [[305, Y], [370, Y]]);
      el("circle", { cx: 340, cy: Y, r: 10, fill: C.paper, stroke: C.navy, "stroke-width": 2.5, class: "fade" }, svg);
      sw(svg, 400, Y);
      txt(svg, "PCC", 400, Y + 46, { size: 20, weight: 700, color: C.rose });
      wire(svg, [[430, Y], [500, Y]]);
      el("rect", { x: 480, y: 120, width: 1000, height: 470, rx: 22, fill: "rgba(27,54,93,0.025)", stroke: C.muted,
        "stroke-width": 2, "stroke-dasharray": "9 8", class: "fade" }, svg);
      txt(svg, "Campus de Tucuruí", 1460, 152, { family: SERIF, italic: true, size: 22, color: C.muted, anchor: "end" });
      bus(svg, 500, 1450, Y, C.navy, "barramento BT", { lx: 1450, ly: Y + 30 });
      flow(svg, [[110, Y - 30], [480, Y - 30]]);
      // cargas
      let G = g(1);
      [[600, 150, 110, "salas de aula"], [800, 150, 130, "laboratórios"], [1000, 130, 100, "biblioteca · adm."]]
        .forEach(([x, w, h, l]) => { wire(G, [[x, Y], [x, 530 - h]]); predio(G, x, 530, w, h, { label: l }); });
      wire(G, [[1190, Y], [1190, 430]]);
      el("rect", { x: 1140, y: 430, width: 100, height: 90, rx: 8, fill: "rgba(58,110,219,0.08)", stroke: C.blue,
        "stroke-width": 2.4, class: "fade" }, G);
      txt(G, "❄", 1190, 490, { size: 40, color: C.blue });
      cap(G, "climatização", 1190, 556, { size: 17 });
      note(G, "a maior carga?", 1290, 480, { anchor: "start", size: 22 });
      // recursos
      G = g(2);
      wire(G, [[640, Y], [640, 298]]); conv(G, 640, 272, "=", "~", 52);
      wire(G, [[640, 246], [640, 232]]); pv(G, 640, 214, 80, { sun: true });
      cap(G, "FV nos telhados", 700, 220, { anchor: "start", size: 17 });
      wire(G, [[880, Y], [880, 298]]); conv(G, 880, 272, "=", "~", 52);
      wire(G, [[880, 246], [880, 236]]); battery(G, 880, 212, 60);
      cap(G, "baterias", 925, 220, { anchor: "start", size: 17 });
      wire(G, [[1080, Y], [1080, 298]]); conv(G, 1080, 272, "~", "=", 52);
      wire(G, [[1080, 246], [1080, 240]]); ve(G, 1080, 210, 56);
      cap(G, "recarga de VE", 1115, 220, { anchor: "start", size: 17 });
      wire(G, [[1300, Y], [1300, 252]]); gen(G, 1300, 220, 30);
      cap(G, "gerador (há?)", 1340, 225, { anchor: "start", size: 17 });
      // gestão
      G = g(3);
      box(G, 640, 18, 420, 70, ["EMS do campus"], { size: 26 });
      [[340, Y - 12], [640, 180], [880, 180], [1080, 180], [1300, 188], [1190, 428]].forEach(([x, y]) => {
        dashed(G, [[850, 88], [x, y]]);
        dot(G, x, y, 5, C.rose);
      });
      note(G, "medição + comando", 1080, 60, { anchor: "start", size: 21 });
    },

    // ---------------- microrrede de dados ----------------
    "microrrede-dados"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 630");
      const Y = 330;
      const meter = (p, x, y) => {
        el("circle", { cx: x, cy: y, r: 17, fill: C.paper, stroke: C.green, "stroke-width": 3, class: "fade" }, p);
        txt(p, "M", x, y + 7, { size: 18, color: C.green, weight: 700 });
      };
      tower(svg, 80, 210, 210);
      cap(svg, "rede da distribuidora", 80, 450);
      wire(svg, [[105, Y], [235, Y]]);
      xfmr(svg, 260, Y);
      wire(svg, [[285, Y], [380, Y]]);
      sw(svg, 410, Y);
      txt(svg, "PCC", 410, Y + 46, { size: 20, weight: 700, color: C.rose });
      wire(svg, [[440, Y], [480, Y]]);
      el("rect", { x: 460, y: 130, width: 1020, height: 460, rx: 22, fill: "rgba(27,54,93,0.025)", stroke: C.muted,
        "stroke-width": 2, "stroke-dasharray": "9 8", class: "fade" }, svg);
      txt(svg, "Campus de Tucuruí", 1460, 162, { family: SERIF, italic: true, size: 22, color: C.muted, anchor: "end" });
      bus(svg, 480, 1450, Y, C.navy);
      const loads = [[620, 150, 110, "salas de aula"], [820, 150, 130, "laboratórios"], [1020, 130, 100, "biblioteca · adm."]];
      loads.forEach(([x, w, h, l]) => { wire(svg, [[x, Y], [x, 540 - h]]); predio(svg, x, 540, w, h, { label: l }); });
      wire(svg, [[1210, Y], [1210, 440]]);
      el("rect", { x: 1160, y: 440, width: 100, height: 90, rx: 8, fill: "rgba(58,110,219,0.08)", stroke: C.blue,
        "stroke-width": 2.4, class: "fade" }, svg);
      txt(svg, "❄", 1210, 500, { size: 40, color: C.blue });
      cap(svg, "climatização", 1210, 566, { size: 17 });
      // medidores
      let G = g(1);
      const nodes = [[330, Y - 40]];
      meter(G, 330, Y - 40); cap(G, "fronteira (qualidade)", 330, Y - 70, { size: 16, color: C.green, weight: 600 });
      [620, 820, 1020, 1210].forEach((x) => { meter(G, x, Y + 50); nodes.push([x, Y + 50]); });
      // sensores e clima
      G = g(2);
      [[590, 470], [650, 470], [790, 450], [850, 450], [1210, 470]].forEach(([x, y]) => {
        el("circle", { cx: x, cy: y, r: 9, fill: C.sun, opacity: 0.9, class: "fade" }, G);
      });
      cap(G, "sensores de temperatura e ocupação", 820, 615, { color: C.sun, weight: 600 });
      path(G, "M1380,540 V400", { color: C.ink, w: 3 });
      el("circle", { cx: 1380, cy: 390, r: 14, fill: "rgba(224,162,27,0.25)", stroke: C.sun, "stroke-width": 2.4, class: "fade" }, G);
      path(G, "M1350,420 H1410", { color: C.ink, w: 2.4 });
      cap(G, "estação meteorológica", 1380, 566, { size: 16 });
      nodes.push([1380, 376]);
      // plataforma de dados
      G = g(3);
      box(G, 540, 14, 380, 80, ["plataforma de dados", "armazenamento · acesso aberto"], { size: 24, gap: 26, color: C.green,
        fill: "rgba(46,156,107,0.06)" });
      nodes.forEach(([x, y]) => dashed(G, [[730, 94], [x, y - 18]], C.green, 2));
      G = g(4);
      box(G, 1000, 14, 200, 80, ["painel"], { size: 24 });
      box(G, 1260, 14, 200, 80, ["modelos · IA"], { size: 24 });
      arrow(G, [[920, 54], [998, 54]], C.green);
      arrow(G, [[1200, 54], [1258, 54]]);
    },

    // ---------------- camadas do sistema ----------------
    "camadas-ems"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 480");
      const rows = [
        ["ativos físicos", "medidores · inversores FV · baterias · climatização · VE", "", C.ink],
        ["controle local", "conversores · climatização · proteção", "µs – s", C.dc],
        ["dados e monitoramento", "aquisição · séries temporais · painel · alarmes", "s – min", C.green],
        ["gerenciamento (EMS)", "previsão · otimização · despacho · resposta da demanda", "15 min – dia", C.navy],
        ["planejamento", "contrato de demanda · tarifa · expansão FV/BESS", "meses", C.rose],
      ];
      rows.forEach(([a, b, t, col], k) => {
        const G = g(k + 1), y = 392 - k * 90;
        box(G, 250, y, 920, 76, [a, b], { color: col, size: 25, gap: 26, sub: 17,
          fill: col === C.ink ? "rgba(29,28,26,0.04)" : undefined });
        if (t) cap(G, t, 230, y + 46, { anchor: "end", size: 18, color: col, weight: 600 });
      });
      const G = g(6);
      arrow(G, [[1230, 440], [1230, 40]], C.green);
      txt(G, "medições", 1250, 240, { anchor: "start", size: 20, color: C.green, weight: 600 });
      arrow(G, [[1380, 40], [1380, 440]], C.rose);
      txt(G, "decisões", 1360, 300, { anchor: "end", size: 20, color: C.rose, weight: 600 });
    },

    // ---------------- escalas de tempo ----------------
    "escalas-tempo"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 440");
      const Y = 220, x0 = 80, W = 1340;
      arrow(svg, [[x0, Y], [x0 + W + 20, Y]], C.grey, 2.4);
      const ticks = ["µs", "ms", "s", "min", "h", "dia", "mês", "ano"];
      ticks.forEach((s, i) => {
        const x = x0 + 30 + (i * (W - 60)) / (ticks.length - 1);
        path(svg, `M${x},${Y - 8} V${Y + 8}`, { color: C.grey, w: 2 });
        cap(svg, s, x, Y + 34, { size: 18 });
      });
      const seg = [
        [0, 1.2, "eletrônica de potência", "controle dos conversores", C.dc],
        [1.2, 2.4, "estabilidade da rede local", "controle local", C.dc],
        [2.4, 3.6, "conforto térmico", "controle baseado em dados", C.green],
        [3.6, 5, "demanda de 15 min · despacho", "otimização", C.navy],
        [5, 6, "previsão de carga e FV", "IA · deep learning", C.navy],
        [6, 7, "contrato e expansão", "planejamento", C.rose],
      ];
      const X = (u) => x0 + 30 + (u * (W - 60)) / 7;
      seg.forEach(([a, b, top, bot, col], i) => {
        const G = g(i + 1), xa = X(a) + 6, xb = X(b) - 6, xm = (xa + xb) / 2, up = i % 2 === 0;
        el("rect", { x: xa, y: Y - 22, width: xb - xa, height: 14, rx: 7, fill: col, opacity: 0.75, class: "fade" }, G);
        serif(G, top, xm, up ? 120 : 160, { size: 23, color: col });
        dashed(G, [[xm, up ? 132 : 172], [xm, Y - 26]], col, 1.6);
        txt(G, bot, xm, up ? 300 : 340, { size: 19, color: C.grey, weight: 600 });
      });
      note(g(7), "cada ferramenta no seu horizonte: um mesmo campus, vários problemas", 750, 410, { size: 23 });
    },

    // ---------------- curva de carga ilustrativa ----------------
    "curva-demanda"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 540");
      const x0 = 120, x1 = 1380, y0 = 460, y1 = 50;
      const X = (t) => x0 + ((x1 - x0) * t) / 24, Y = (v) => y0 - ((y0 - y1) * v) / 230;
      const sg = (z) => 1 / (1 + Math.exp(-z));
      const L = (t) => 55 + sg((t - 7.3) * 2.2) * sg((21.8 - t) * 2.2) * (95 + 50 * Math.exp(-(((t - 14.5) / 3) ** 2)));
      const PV = (t) => (t > 6 && t < 18 ? 125 * Math.pow(Math.sin((Math.PI * (t - 6)) / 12), 1.3) : 0);
      const N = (t) => L(t) - PV(t), D = 150;
      // posto de ponta (ilustrativo)
      el("rect", { x: X(18), y: y1, width: X(21) - X(18), height: y0 - y1, fill: "rgba(166,61,74,0.07)", class: "fade" }, svg);
      cap(svg, "ponta", X(19.5), y1 + 24, { color: C.rose, weight: 600 });
      axes(svg, x0, y0, x1 + 30, y1 - 20, "hora do dia", "potência no PCC");
      [0, 6, 12, 18, 24].forEach((h) => { path(svg, `M${X(h)},${y0} V${y0 + 8}`, { color: C.grey, w: 2 }); cap(svg, h + " h", X(h), y0 + 30, { size: 17 }); });
      let G = g(1);
      ink(G, curve(L, 0, 24, X, Y), C.navy, 4);
      cap(G, "carga do campus", X(13.2), Y(L(13.2)) - 16, { color: C.navy, weight: 600 });
      dashed(G, [[x0, Y(D)], [x1, Y(D)]], C.rose, 2.4);
      cap(G, "demanda contratada", x1, Y(D) - 12, { anchor: "end", color: C.rose, weight: 600 });
      G = g(2);
      ink(G, curve(PV, 6, 18, X, Y), C.sun, 3.5);
      cap(G, "geração FV", X(9), Y(PV(9)) - 14, { color: C.sun, weight: 600 });
      ink(G, curve(N, 0, 24, X, Y), C.ink, 4);
      cap(G, "carga líquida", X(11.5), Y(N(11.5)) + 34, { weight: 600 });
      note(G, "o pico migra para o fim da tarde", X(0.6), Y(205), { anchor: "start", size: 22 });
      G = g(3);
      const S = (t) => (t >= 16.5 && t <= 21.5 ? Math.min(N(t), D - 22) : N(t));
      let area = curve(N, 16.5, 21.5, X, Y, 60);
      area += " L" + curve(S, 21.5, 16.5, X, Y, 60).slice(1) + " Z";
      path(G, area, { color: C.green, w: 1.5, fill: "rgba(46,156,107,0.25)" });
      ink(G, curve(S, 16.5, 21.5, X, Y, 60), C.green, 4);
      cap(G, "baterias descarregam", X(22.6), Y(D - 50), { color: C.green, weight: 600 });
      G = g(4);
      note(G, "curvas ilustrativas: os dados reais vêm da Fase 1 (medição)", 750, 525, { size: 21, color: C.muted });
    },

    // ---------------- plataforma experimental aberta ----------------
    "plataforma-aberta"(svg, g) {
      svg.setAttribute("viewBox", "0 0 1500 560");
      let G = g(1);
      box(G, 40, 60, 340, 170, ["campus real", "medidores · FV · baterias", "climatização · VE"], { size: 28 });
      box(G, 580, 60, 340, 170, ["gêmeo digital", "modelos identificados", "histórico + simulação"], { size: 28, color: C.green,
        fill: "rgba(46,156,107,0.06)" });
      arrow(G, [[380, 145], [578, 145]], C.green);
      cap(G, "dados", 480, 132, { color: C.green, weight: 600 });
      G = g(2);
      box(G, 1120, 60, 340, 170, ["sandbox de algoritmos", "interface aberta", "otimização · IA · controle"], { size: 26, color: C.dc,
        fill: "rgba(123,79,208,0.06)" });
      arrow(G, [[920, 125], [1118, 125]], C.dc);
      arrow(G, [[1120, 170], [922, 170]], C.dc);
      cap(G, "teste offline", 1020, 112, { color: C.dc, weight: 600 });
      note(G, "IC · TCC · mestrado · disciplinas", 1290, 36, { size: 22 });
      G = g(3);
      box(G, 580, 330, 340, 120, ["bancada de ensaios", "tempo real"], { size: 26 });
      arrow(G, [[730, 232], [730, 328]]);
      arrow(G, [[770, 328], [770, 232]]);
      cap(G, "tempo real", 790, 285, { anchor: "start" });
      G = g(4);
      box(G, 1120, 330, 340, 120, ["supervisor", "limites · fallback · registro"], { size: 26, color: C.rose,
        fill: "rgba(166,61,74,0.06)" });
      arrow(G, [[1290, 232], [1290, 328]], C.rose);
      arrow(G, [[1290, 452], [1290, 500], [210, 500], [210, 234]], C.rose);
      note(G, "malha fechada no campus só depois de validar no gêmeo e na bancada", 760, 538, { size: 22 });
    },
  };
  const buildAll = () => {
    let n = 0;
    document.querySelectorAll("[data-nova-diagram]:not(.built)").forEach((host) => {
      const make = DIAGRAMS[host.dataset.novaDiagram];
      if (!make) return;
      host.classList.add("built");
      const svg = el("svg", { role: "img", "aria-label": host.dataset.novaDiagram }, host);
      const g = (i) => el("g", { class: "fragment draw", "data-fragment-index": i }, svg);
      make(svg, g);
      n++;
    });
    return n;
  };
  buildAll();
  window.addEventListener("load", () => {
    if (buildAll() && window.Reveal && Reveal.isReady && Reveal.isReady()) Reveal.sync();
  });
})();

/* =====================================================================
   Animações da apresentação da bancada experimental (SVG + requestAnimationFrame).
   Uso no .qmd:
     ::: {.nova-svg data-bancada="alimentacao"}
     :::
     <script src="anims/bancada.js"></script>   (uma vez, no fim do deck)
   Grupos com class="fragment" entram passo a passo (revealjs).
   Rigor: 60 Hz mostrados em câmera lenta (1 ciclo = 4 s); tensões de fase com
   pico de 180 V (127 V eficazes, 220 V de linha); o variac (autotransformador)
   muda só a amplitude: fase e frequência ficam iguais às da rede.
   ===================================================================== */
(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const C = { ink: "#1D1C1A", grey: "#5F6368", rule: "#DDD7CB", navy: "#1B365D", paper: "#F7F5F0",
    a: "#1B365D", b: "#A63D4A", c: "#2E9C6B", red: "#C8102E", amber: "#D27A22", green: "#2E9C6B" };
  const SERIF = '"Source Serif 4", Georgia, serif', SANS = '"Inter", sans-serif';
  const FASES = [{ n: "a", cor: C.a, phi: 0 }, { n: "b", cor: C.b, phi: (2 * Math.PI) / 3 },
    { n: "c", cor: C.c, phi: (4 * Math.PI) / 3 }];
  const VP = 180;           // pico da tensão de fase (V)
  const TCIC = 4;           // segundos por ciclo de 60 Hz (câmera lenta)

  const el = (tag, at = {}, p) => {
    const n = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(at)) n.setAttribute(k, v);
    if (p) p.appendChild(n);
    return n;
  };
  function txt(p, s, x, y, o = {}) {
    const t = el("text", { x, y, "text-anchor": o.anchor || "middle", fill: o.color || C.ink,
      "font-family": o.family || SANS, "font-size": o.size || 18, "font-weight": o.weight || 400,
      "font-style": o.italic ? "italic" : "normal",
      ...(o.halo ? { stroke: C.paper, "stroke-width": 6, "paint-order": "stroke", "stroke-linejoin": "round" } : {}) }, p);
    // "V_a" → V com subscrito a
    String(s).split(/(_\{[^}]*\}|_\w)/).forEach((part) => {
      if (!part) return;
      const m = part.match(/^_\{?([^}]*)\}?$/);
      const ts = el("tspan", m ? { "baseline-shift": "sub", "font-size": "72%" } : {}, t);
      ts.textContent = m ? m[1] : part;
    });
    return t;
  }
  // reescreve um <text> já criado, com subscritos ("S_2", "V_{cc}")
  function rich(t, s) {
    while (t.firstChild) t.removeChild(t.firstChild);
    String(s).split(/(_\{[^}]*\}|_\w)/).forEach((part) => {
      if (!part) return;
      const m = part.match(/^_\{?([^}]*)\}?$/);
      const ts = el("tspan", m ? { "baseline-shift": "sub", "font-size": "72%" } : {}, t);
      ts.textContent = m ? m[1] : part;
    });
  }
  const line = (p, x1, y1, x2, y2, o = {}) => el("line", { x1, y1, x2, y2, stroke: o.color || C.ink,
    "stroke-width": o.w || 2.5, "stroke-linecap": "round", ...(o.dash ? { "stroke-dasharray": o.dash } : {}) }, p);
  const pth = (p, d, o = {}) => el("path", { d, fill: o.fill || "none", stroke: o.color || C.ink,
    "stroke-width": o.w || 2.5, "stroke-linecap": "round", "stroke-linejoin": "round",
    ...(o.dash ? { "stroke-dasharray": o.dash } : {}), ...(o.op != null ? { opacity: o.op } : {}) }, p);
  const box = (p, x, y, w, h, o = {}) => el("rect", { x, y, width: w, height: h, rx: 12,
    fill: o.fill || "rgba(27,54,93,0.05)", stroke: o.color || C.navy, "stroke-width": o.w || 2.5 }, p);

  // --------------------------------------------------------------- símbolos
  function chaveSimb(p, x, y, o = {}) {           // contato aberto entre x-22 e x+22 (interrompe o fio)
    line(p, x - 22, y, x - 22, y); el("circle", { cx: x - 22, cy: y, r: 3.5, fill: C.ink }, p);
    line(p, x - 22, y, x + 20, y - 18, { w: 2.8 });
    el("circle", { cx: x + 22, cy: y, r: 3.5, fill: C.ink }, p);
    if (o.disj) { line(p, x - 29, y - 7, x - 15, y + 7, { w: 2.4 }); line(p, x - 29, y + 7, x - 15, y - 7, { w: 2.4 }); }
  }
  function terra(p, x, y) {
    line(p, x - 16, y, x + 16, y, { w: 2.6 }); line(p, x - 10, y + 7, x + 10, y + 7, { w: 2.4 });
    line(p, x - 4, y + 14, x + 4, y + 14, { w: 2.2 });
  }
  function eixos(p, x0, cy, w, r, o = {}) {
    line(p, x0, cy, x0 + w + 14, cy, { color: C.grey, w: 1.5 });
    pth(p, `M${x0 + w + 14},${cy} l-10,-5 v10 z`, { color: C.grey, fill: C.grey, w: 1 });
    line(p, x0, cy - r - 16, x0, cy + r + 8, { color: C.grey, w: 1.5 });
    for (const v of [1, -1]) {
      line(p, x0 - 5, cy - v * r, x0 + w, cy - v * r, { color: C.rule, w: 1.2, dash: "4 5" });
      txt(p, (v > 0 ? "+" : "−") + "180 V", x0 - 10, cy - v * r + 6, { anchor: "end", size: 15, color: C.grey, halo: true });
    }
    txt(p, "0", x0 - 10, cy + 5, { anchor: "end", size: 15, color: C.grey });
    ["0", "8,3", "16,7", "25", "33,3"].forEach((s, i) => {
      const x = x0 + (i * w) / 4;
      line(p, x, cy - 4, x, cy + 4, { color: C.grey, w: 1.5 });
      txt(p, s, x, cy + r + 30, { size: 15, color: C.grey });
    });
    txt(p, "t (ms)", x0 + w + 22, cy + r + 30, { anchor: "start", size: 15, color: C.grey, italic: true });
  }
  const curva = (x0, cy, w, amp, phi) => {
    let d = "";
    for (let i = 0; i <= 240; i++) {
      const s = i / 240, y = cy - amp * Math.sin(4 * Math.PI * s - phi);
      d += (i ? "L" : "M") + (x0 + s * w).toFixed(1) + "," + y.toFixed(1);
    }
    return d;
  };

  // --------------------------------------------------------------- diagramas
  // =====================================================================
  // Modelo da estrutura física (cm): x da esquerda para a direita, y para cima,
  // z da frente (0, borda do tampo) para o fundo (80, painel). Caixas alinhadas aos eixos.
  // =====================================================================
  const EST = {
    madeira: ["#DCC29A", "#8A6A3E"], chapa: ["#CFD3D8", "#7E858C"], canal: ["#A7ADB3", "#6B7178"],
    pot: ["#F4DEE0", "#9E2A35"], inv: ["#F6E0C4", "#B5651D"], sin: ["#D9EEE3", "#2E7D57"],
    banc: ["#E2E6EC", "#1B365D"], emerg: ["#E0533F", "#8E1B10"], var: ["#F4DEE0", "#9E2A35"],
    fant: [null, "#8C8579"], metal: ["#C3C9CF", "#5F6368"], carga: ["#EFE3D1", "#8A6A3E"] };
  const bx = (x0, x1, y0, y1, z0, z1, t, o = {}) => Object.assign({ x: [x0, x1], y: [y0, y1], z: [z0, z1], t }, o);
  const MODELO = [
    // móvel (madeira, 18 mm; tampo 25 mm)
    ...[[4, 4], [176, 4], [4, 76], [176, 76]].map(([x, z]) => bx(x - 4, x + 4, 0, 10, z - 4, z + 4, "metal")),
    bx(0, 180, 10, 11.8, 0, 80, "madeira"),
    bx(0, 1.8, 11.8, 87.5, 0, 78.2, "madeira"), bx(178.2, 180, 11.8, 87.5, 0, 78.2, "madeira"),
    bx(0, 180, 11.8, 87.5, 78.2, 80, "madeira"),
    bx(89.1, 90.9, 11.8, 87.5, 6, 78.2, "madeira"),
    bx(0, 180, 87.5, 90, 0, 80, "madeira"),
    bx(0, 180, 90, 190, 78.2, 80, "madeira"),
    // painel: chapa aterrada, canaletas, divisória entre zonas
    bx(3, 127, 100, 177, 77.7, 78.2, "chapa"),
    bx(3, 127, 180, 186, 72, 78.2, "canal"), bx(134, 177, 180, 186, 72, 78.2, "canal"),
    bx(3, 127, 92, 98, 72, 78.2, "canal"), bx(134, 177, 92, 98, 72, 78.2, "canal"),
    bx(129.6, 131.4, 90, 188, 68, 78.2, "madeira"),
    // potência
    bx(6, 42, 112, 164, 62, 77.7, "pot", { n: 1 }),
    bx(50, 70.6, 120, 161.2, 63.5, 77.7, "inv", { n: 2 }),
    bx(80, 96, 146, 160, 69.7, 77.7, "pot", { n: 3 }),
    bx(80, 96, 124, 138, 70, 77.7, "pot", { n: 4 }),
    bx(80, 93, 104, 116, 66, 77.7, "pot", { n: 5 }),
    bx(100, 124, 104, 117, 66, 77.7, "pot", { n: 6 }),
    bx(102, 124, 134, 160, 72, 77.7, "pot", { n: 7 }),
    // sinal
    bx(137, 173, 146, 170, 72, 78.2, "sin", { n: 8 }),
    bx(137, 173, 128, 140, 73.5, 78.2, "sin", { n: 9 }),
    bx(137, 173, 110, 118, 74, 78.2, "sin", { n: 10 }),
    // tampo
    bx(138, 170, 90, 106, 52, 68, "banc", { n: 11 }),
    bx(96, 130, 90, 92, 18, 42, "banc", { n: 12 }), bx(96, 130, 92, 113, 42, 44, "banc"),
    bx(8, 15, 90, 96, 4, 11, "emerg", { n: 13 }),
    // embaixo
    bx(22, 62, 11.8, 56.8, 26, 61, "var", { n: 14 }),
    bx(108, 158, 11.8, 51.8, 20, 65, "fant", { n: 15 }),
    // carrinho de cargas, separado
    ...[[203, 13], [263, 13], [203, 67], [263, 67]].map(([x, z]) => bx(x - 3, x + 3, 0, 8, z - 3, z + 3, "metal", { car: true })),
    bx(200, 266, 8, 10, 10, 70, "metal", { car: true }),
    ...[[201, 11], [263, 11], [201, 66], [263, 66]].map(([x, z]) => bx(x, x + 2, 10, 92, z, z + 3, "metal", { car: true })),
    bx(203, 263, 12, 40, 16, 64, "carga", { n: 17, car: true }),
    bx(200, 266, 44, 46, 10, 70, "metal", { car: true }),
    bx(203, 263, 46, 78, 16, 64, "carga", { n: 16, car: true }),
    bx(200, 266, 90, 92, 10, 70, "metal", { car: true }),
  ];
  const ITENS = [
    ["Potência (painel, sobre chapa aterrada)", "pot", [[1, "Quadro Q1: disjuntor, DR, DPS, K0/K2/K3, fonte aux."], [2, "Inversor de 4 braços (≈ 21 × 41 × 14 cm), vertical"],
      [3, "Retificador a diodos + C_1"], [4, "Capacitor de filme + descarga"], [5, "Indutor do boost L_b"], [6, "Indutores de filtro L_f (3 fases)"], [7, "Sensores isolados de tensão e corrente"]]],
    ["Sinal (à direita da divisória)", "sin", [[8, "Placa de controle e condicionamento"], [9, "Interface de PWM e de erros"], [10, "Réguas de bornes de sinal"]]],
    ["Tampo e embaixo", "banc", [[11, "Osciloscópio"], [12, "Computador (já existe)"], [13, "Botão de emergência"], [14, "Variac trifásico (≈ 25 kg)"], [15, "Reserva: transformador da etapa 2"]]],
    ["Carrinho metálico, fora do móvel", "carga", [[16, "Carga RL (resistores em degraus)"], [17, "Carga CC do boost"]]]];
  function legendaEstrutura(g, x, y, compacta) {
    const dy = compacta ? 19 : 24, fs = compacta ? 13 : 15;
    ITENS.forEach(([tit, t, ls]) => {
      if (compacta && t === "carga") return;
      txt(g, tit, x, y, { anchor: "start", size: fs, weight: 700, color: EST[t][1] }); y += dy;
      ls.forEach(([n, s2]) => { el("circle", { cx: x + 10, cy: y - 5, r: 10, fill: EST[t][0] || "#fff", stroke: EST[t][1], "stroke-width": 1.6 }, g);
        txt(g, String(n), x + 10, y, { size: 12, weight: 700, color: EST[t][1] });
        txt(g, s2, x + 28, y, { anchor: "start", size: fs }); y += dy; });
      y += compacta ? 4 : 8; });
    if (!compacta) {
      const notas = ["chapa e invólucros no terra do quadro: a madeira não aterra",
        "canaletas separadas para potência e sinal", "tampas de policarbonato sobre os 400 V"];
      notas.forEach((s2) => { txt(g, "· " + s2, x, y, { anchor: "start", size: 13, color: C.grey }); y += 19; });
    }
  }
  const mistura = (hex, f) => { const v = parseInt(hex.slice(1), 16), c = [v >> 16, (v >> 8) & 255, v & 255];
    return "rgb(" + c.map((u) => Math.round(f > 0 ? u + (255 - u) * f : u * (1 + f))).join(",") + ")"; };
  // casca convexa (cadeia monótona) e teste de sobreposição por eixo separador
  function casca(P0) {
    const p = P0.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
    const lo = [], hi = [];
    for (const q of p) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], q) <= 0) lo.pop(); lo.push(q); }
    for (const q of p.slice().reverse()) { while (hi.length >= 2 && cr(hi[hi.length - 2], hi[hi.length - 1], q) <= 0) hi.pop(); hi.push(q); }
    return lo.slice(0, -1).concat(hi.slice(0, -1));
  }
  function cruzam(A, B) {
    for (const Pg of [A, B]) for (let i = 0; i < Pg.length; i++) {
      const p1 = Pg[i], p2 = Pg[(i + 1) % Pg.length], nx = p2[1] - p1[1], ny = p1[0] - p2[0], L = Math.hypot(nx, ny) || 1;
      const pr = (Q) => { let mn = Infinity, mx = -Infinity; for (const q of Q) { const v = (q[0] * nx + q[1] * ny) / L; if (v < mn) mn = v; if (v > mx) mx = v; } return [mn, mx]; };
      const a = pr(A), b = pr(B); if (a[1] <= b[0] + 0.5 || b[1] <= a[0] + 0.5) return false; }
    return true;
  }
  // Projeção axonométrica: psi gira em torno do eixo vertical, phi inclina de cima.
  function renderer(g, caixas, filtro) {
    const cx = caixas.filter(filtro);
    const camada = el("g", {}, g), selos = el("g", {}, g);
    const nos = cx.map((b) => { const gg = el("g", {}, camada);
      const faces = Array.from({ length: 6 }, () => el("polygon", { "stroke-linejoin": "round" }, gg));
      let sel = null; if (b.n) { sel = el("g", {}, selos);
        el("circle", { r: 11, fill: EST[b.t][0] || "#fff", stroke: EST[b.t][1], "stroke-width": 1.8 }, sel);
        txt(sel, String(b.n), 0, 4.5, { size: 13, weight: 700, color: EST[b.t][1] }); }
      return { b, gg, faces, sel }; });
    return (cam) => {
      const { psi, phi, S, O, CEN } = cam, sp = Math.sin(psi), cp = Math.cos(psi), sf = Math.sin(phi), cf = Math.cos(phi);
      const d = [sp * cf, sf, -cp * cf], r = [cp, 0, sp], u = [-sp * sf, cf, cp * sf];
      const P = (q) => { const v = [q[0] - CEN[0], q[1] - CEN[1], q[2] - CEN[2]];
        return [O[0] + S * (v[0] * r[0] + v[2] * r[2]), O[1] - S * (v[0] * u[0] + v[1] * u[1] + v[2] * u[2])]; };
      const info = nos.map((no) => { const b = no.b, pts = [];
        for (const X of b.x) for (const Y of b.y) for (const Z of b.z) pts.push(P([X, Y, Z]));
        const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]);
        return { no, hull: casca(pts), bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] }; });
      // ordem de pintura: caixas separadas num eixo; a do lado da câmera vai por cima
      const atras = (A, B) => { for (let i = 0; i < 3; i++) { const k = "xyz"[i], di = d[i];
          if (Math.abs(di) < 1e-6) continue;
          if (A[k][1] <= B[k][0] + 1e-6) return di > 0; if (B[k][1] <= A[k][0] + 1e-6) return di < 0; }
        return null; };
      const n = info.length, adj = Array.from({ length: n }, () => []), grau = new Array(n).fill(0);
      for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
        const a = info[i].bb, b = info[j].bb;
        if (a[2] <= b[0] + 0.5 || b[2] <= a[0] + 0.5 || a[3] <= b[1] + 0.5 || b[3] <= a[1] + 0.5) continue;
        if (!cruzam(info[i].hull, info[j].hull)) continue;
        const r1 = atras(info[i].no.b, info[j].no.b); if (r1 === null) continue;
        if (r1) { adj[i].push(j); grau[j]++; } else { adj[j].push(i); grau[i]++; } }
      const prof = info.map((q) => { const b = q.no.b; const c = [(b.x[0] + b.x[1]) / 2, (b.y[0] + b.y[1]) / 2, (b.z[0] + b.z[1]) / 2];
        return c[0] * d[0] + c[1] * d[1] + c[2] * d[2]; });
      const ordem = [], feito = new Array(n).fill(false);
      while (ordem.length < n) {
        let k = -1; for (let i = 0; i < n; i++) if (!feito[i] && grau[i] === 0 && (k < 0 || prof[i] < prof[k])) k = i;
        if (k < 0) for (let i = 0; i < n; i++) if (!feito[i] && (k < 0 || grau[i] < grau[k] || (grau[i] === grau[k] && prof[i] < prof[k]))) k = i;
        feito[k] = true; ordem.push(k); adj[k].forEach((j) => grau[j]--); }
      const desenhados = [];
      ordem.forEach((i) => { const { no } = info[i], b = no.b, [cor, borda] = EST[b.t];
        camada.appendChild(no.gg);
        let melhor = null, mv = 0;
        for (let ax = 0; ax < 3; ax++) for (let sd = 0; sd < 2; sd++) {
          const f = no.faces[ax * 2 + sd], nrm = [0, 0, 0]; nrm[ax] = sd ? 1 : -1;
          const vis = nrm[0] * d[0] + nrm[1] * d[1] + nrm[2] * d[2];
          if (vis <= 1e-6) { f.setAttribute("display", "none"); continue; }
          f.setAttribute("display", "inline");
          const k = "xyz"[ax], o = [0, 1, 2].filter((m) => m !== ax), ko = o.map((m) => "xyz"[m]), c4 = [];
          for (const [p1, p2] of [[0, 0], [1, 0], [1, 1], [0, 1]]) { const q = [0, 0, 0];
            q[ax] = b[k][sd]; q[o[0]] = b[ko[0]][p1]; q[o[1]] = b[ko[1]][p2]; c4.push(P(q)); }
          f.setAttribute("points", c4.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" "));
          const tom = ax === 1 ? 0.28 : ax === 0 ? -0.1 : 0.06;
          f.setAttribute("fill", cor ? mistura(cor, tom) : "none");
          f.setAttribute("stroke", borda); f.setAttribute("stroke-width", b.t === "fant" ? 1.6 : 1.1);
          if (b.t === "fant") f.setAttribute("stroke-dasharray", "6 5");
          if (vis > mv) { mv = vis; const cc = c4.reduce((a, q) => [a[0] + q[0] / 4, a[1] + q[1] / 4], [0, 0]); melhor = cc; } }
        if (no.sel && melhor) no.sel.setAttribute("transform", `translate(${melhor[0].toFixed(1)},${melhor[1].toFixed(1)})`);
        if (no.sel) no.sel.setAttribute("display", cam.badges ? "inline" : "none");
        if (cam.oculto && b.t !== "fant") desenhados.push({ i, bb: info[i].bb });
        no.c = melhor; });
      // vistas ortogonais: esconde o número de itens encobertos por outra caixa
      const dentro = (H, x, y) => H.every((p1, k) => { const p2 = H[(k + 1) % H.length];
        return (p2[0] - p1[0]) * (y - p1[1]) - (p2[1] - p1[1]) * (x - p1[0]) > 2; });
      ordem.forEach((i, pos) => { const no = info[i].no; if (!no.sel || !no.c) return;
        const [px, py] = no.c, tapa = ordem.slice(pos + 1).some((j) => { const q = info[j]; if (q.no.b.t === "fant") return false;
          return dentro(q.hull, px, py) || dentro(q.hull.slice().reverse(), px, py); });
        if (tapa) no.sel.setAttribute("display", "none"); });
      return P;
    };
  }
  // linha de cota entre dois pontos de tela, deslocada por off = [dx, dy]
  function cota(g, a, b, off, rot) {
    const A = [a[0] + off[0], a[1] + off[1]], B = [b[0] + off[0], b[1] + off[1]];
    const cc = { color: C.grey, w: 1.1 };
    if (off[0] || off[1]) { line(g, a[0], a[1], A[0] + Math.sign(off[0]) * 6, A[1] + Math.sign(off[1]) * 6, { color: C.grey, w: 0.8, dash: "3 3" });
      line(g, b[0], b[1], B[0] + Math.sign(off[0]) * 6, B[1] + Math.sign(off[1]) * 6, { color: C.grey, w: 0.8, dash: "3 3" }); }
    line(g, A[0], A[1], B[0], B[1], cc);
    const ang = Math.atan2(B[1] - A[1], B[0] - A[0]);
    for (const [P0, s0] of [[A, 1], [B, -1]]) { const c1 = Math.cos(ang) * s0, s1 = Math.sin(ang) * s0;
      pth(g, `M${P0[0]},${P0[1]} l${10 * c1 - 4 * s1},${10 * s1 + 4 * c1} l${8 * s1},${-8 * c1} z`, { fill: C.grey, color: C.grey, w: 0.8 }); }
    if (rot) { const vert = Math.abs(B[0] - A[0]) < 1;
      const t = txt(g, rot, (A[0] + B[0]) / 2 + (vert ? (off[0] < 0 ? -8 : 8) : 0), (A[1] + B[1]) / 2 + (vert ? 5 : off[1] > 0 ? 20 : -8),
        { size: 14, color: C.ink, anchor: vert ? (off[0] < 0 ? "end" : "start") : "middle", halo: true }); }
  }

  const DIAGRAMAS = {
    alimentacao(svg) {
      svg.setAttribute("viewBox", "0 48 1600 760");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const G2 = el("g", { class: "fragment fade-in", "data-fragment-index": 2 }, svg);

      // ---------- rede ----------
      el("circle", { cx: 150, cy: 175, r: 62, fill: "rgba(27,54,93,0.05)", stroke: C.navy, "stroke-width": 2.8 }, G0);
      pth(G0, "M112,175 q19,-34 38,0 t38,0", { color: C.navy, w: 3 });
      txt(G0, "Rede do laboratório", 150, 272, { family: SERIF, size: 24, color: C.navy, weight: 600 });
      txt(G0, "3φ · 220 V de linha · 60 Hz", 150, 298, { size: 16, color: C.grey });
      FASES.forEach((f, i) => {
        const y = 155 + 20 * i;
        line(G0, 212, y, 470, y, { color: f.cor, w: 3 });
        txt(G0, f.n, 232, y - 4, { size: 15, color: f.cor, italic: true, family: SERIF });
      });

      // ---------- quadro Q1 ----------
      box(G1, 470, 60, 560, 260);
      txt(G1, "Quadro Q1", 492, 96, { anchor: "start", family: SERIF, size: 26, color: C.navy, weight: 600 });
      txt(G1, "unifilar (as três fases)", 492, 120, { anchor: "start", size: 14, color: C.grey, italic: true });
      const yq = 175;
      // fio com interrupções nos contatos
      [[470, 548], [592, 688], [732, 808], [852, 1030]].forEach(([a, b]) => line(G1, a, yq, b, yq, { w: 3 }));
      for (const xs of [500, 1000]) for (let k = -1; k <= 1; k++) line(G1, xs + 7 * k - 6, yq + 9, xs + 7 * k + 6, yq - 9, { w: 2 });
      chaveSimb(G1, 570, yq, { disj: true });
      txt(G1, "disjuntor", 570, yq + 58, { size: 16 });
      // DR: contato + toroide sensor
      el("ellipse", { cx: 650, cy: yq, rx: 9, ry: 20, fill: "none", stroke: C.ink, "stroke-width": 2.4 }, G1);
      chaveSimb(G1, 710, yq);
      line(G1, 650, yq - 20, 650, yq - 38, { w: 1.8, dash: "5 4" }); line(G1, 650, yq - 38, 710, yq - 38, { w: 1.8, dash: "5 4" });
      line(G1, 710, yq - 38, 710, yq - 14, { w: 1.8, dash: "5 4" });
      txt(G1, "DR (tipo B)", 682, yq + 58, { size: 16 });
      // K0: contator com bobina
      chaveSimb(G1, 830, yq);
      line(G1, 830, yq - 8, 830, yq + 22, { w: 1.8, dash: "5 4" });
      el("rect", { x: 814, y: yq + 22, width: 32, height: 20, fill: C.paper, stroke: C.ink, "stroke-width": 2.2 }, G1);
      txt(G1, "K0", 830, yq + 72, { size: 16 });
      // DPS para a terra
      line(G1, 945, yq, 945, yq + 22, { w: 2.6 });
      el("rect", { x: 932, y: yq + 22, width: 26, height: 40, fill: C.paper, stroke: C.ink, "stroke-width": 2.2 }, G1);
      line(G1, 945, yq + 30, 945, yq + 54, { w: 2, color: C.ink });
      pth(G1, `M939,${yq + 46} l6,8 l6,-8`, { w: 2 });
      line(G1, 945, yq + 62, 945, yq + 72, { w: 2.6 }); terra(G1, 945, yq + 72);
      txt(G1, "DPS", 970, yq + 48, { anchor: "start", size: 16 });
      // emergência: abre K0
      el("circle", { cx: 970, cy: 104, r: 20, fill: C.red, stroke: "#7a0a1c", "stroke-width": 2.4 }, G1);
      el("circle", { cx: 970, cy: 104, r: 9, fill: "#e8505f" }, G1);
      txt(G1, "emergência", 970, 146, { size: 14, color: C.red });
      pth(G1, `M948,104 H880 V${yq + 32} H846`, { color: C.red, w: 1.8, dash: "5 4" });
      txt(G1, "abre K0", 882, 96, { anchor: "start", size: 13, color: C.red, italic: true });

      // ---------- variac ----------
      FASES.forEach((f, i) => line(G2, 1030, 155 + 20 * i, 1090, 155 + 20 * i, { color: f.cor, w: 3 }));
      box(G2, 1090, 60, 330, 260);
      txt(G2, "Variac trifásico", 1255, 96, { family: SERIF, size: 26, color: C.navy, weight: 600 });
      const cx = [1165, 1255, 1345], yTop = 125, yBot = 265;
      cx.forEach((x, i) => {
        let d = `M${x},${yTop}`;
        for (let k = 0; k < 7; k++) d += ` a10,10 0 0 1 0,20`;
        pth(G2, d, { color: FASES[i].cor, w: 3 });
        txt(G2, FASES[i].n, x - 22, yTop + 14, { size: 15, color: FASES[i].cor, italic: true, family: SERIF });
      });
      const cursores = cx.map((x) => {
        const g = el("g", {}, G2);
        pth(g, `M${x + 42},0 H${x + 14}`, { w: 2.6 });
        pth(g, `M${x + 12},0 l11,-6 v12 z`, { fill: C.ink, w: 1 });
        return g;
      });
      const eixo = line(G2, cx[0] + 42, 0, cx[2] + 42, 0, { color: C.amber, w: 2.2, dash: "6 5" });
      txt(G2, "cursores no mesmo eixo", 1255, 304, { size: 14, color: C.amber, italic: true });
      line(G2, 1420, 175, 1560, 175, { w: 3 });
      pth(G2, "M1562,175 l-14,-7 v14 z", { fill: C.ink, w: 1 });
      txt(G2, "ao retificador", 1490, 160, { size: 15, color: C.grey });

      // ---------- painel esquerdo: fasores e tensões da rede ----------
      const R = 110, cyP = 570, fx = 190, x0 = 360, W = 400;
      txt(G0, "Tensões de fase da rede", 60, 395, { anchor: "start", family: SERIF, size: 24, color: C.navy, weight: 600 });
      txt(G0, "127 V eficazes (180 V de pico), defasadas de 120°; 60 Hz em câmera lenta", 60, 421,
        { anchor: "start", size: 15, color: C.grey });
      el("circle", { cx: fx, cy: cyP, r: R, fill: "none", stroke: C.rule, "stroke-width": 1.5 }, G0);
      line(G0, fx - R - 12, cyP, fx + R + 12, cyP, { color: C.rule, w: 1.2 });
      line(G0, fx, cyP - R - 12, fx, cyP + R + 12, { color: C.rule, w: 1.2 });
      const fundo = el("g", {}, G0);
      eixos(G0, x0, cyP, W, R);
      FASES.forEach((f) => pth(G0, curva(x0, cyP, W, R, f.phi), { color: f.cor, w: 2.6, op: 0.9 }));
      const cursorE = line(G0, 0, cyP - R - 10, 0, cyP + R + 4, { color: C.grey, w: 1.4, dash: "3 4" });
      const fas = FASES.map((f) => {
        const vet = line(G0, fx, cyP, fx, cyP, { color: f.cor, w: 3.4 });
        const ponta = el("circle", { r: 5, fill: f.cor }, G0);
        const proj = line(fundo, 0, 0, 0, 0, { color: f.cor, w: 1.2, dash: "3 5" });
        const ponto = el("circle", { r: 6, fill: f.cor, stroke: C.paper, "stroke-width": 2 }, G0);
        const rot = txt(G0, "V_" + f.n, 0, 0, { size: 17, color: f.cor, family: SERIF, italic: true });
        return { vet, ponta, proj, ponto, rot, phi: f.phi };
      });

      // ---------- painel direito: saída do variac ----------
      const x1 = 900;
      txt(G2, "Saída do variac", 860, 395, { anchor: "start", family: SERIF, size: 24, color: C.navy, weight: 600 });
      txt(G2, "mesma fase e frequência da rede; só a amplitude muda", 860, 421,
        { anchor: "start", size: 15, color: C.grey });
      eixos(G2, x1, cyP, W, R);
      FASES.forEach((f) => pth(G2, curva(x1, cyP, W, R, f.phi), { color: f.cor, w: 1.4, op: 0.22, dash: "5 5" }));
      const ondas = FASES.map((f) => pth(G2, "", { color: f.cor, w: 2.8 }));
      const cursorD = line(G2, 0, cyP - R - 10, 0, cyP + R + 4, { color: C.grey, w: 1.4, dash: "3 4" });
      // mostrador
      box(G2, 1370, 470, 190, 200, { fill: "rgba(210,122,34,0.07)", color: C.amber });
      txt(G2, "cursor", 1465, 500, { size: 15, color: C.grey });
      const tPct = txt(G2, "", 1465, 548, { family: SERIF, size: 38, color: C.amber, weight: 600 });
      const leitura = (rotulo, y, o) => { const t = txt(G2, rotulo + " ≈ ", 1465, y, o);
        const n = el("tspan", {}, t); n.textContent = ""; return n; };
      const tLin = leitura("V_{linha}", 594, { size: 18 });
      const tFas = leitura("V_{fase}", 624, { size: 16, color: C.grey });
      txt(G2, "(0 a 220 V de linha)", 1465, 652, { size: 13, color: C.grey });

      // ---------- laço ----------
      const t0 = performance.now();
      const quadro = (agora) => {
        const t = (agora - t0) / 1000;
        const th = (2 * Math.PI * t) / TCIC;                      // ângulo elétrico
        const s = (th / (4 * Math.PI)) % 1;                        // posição na janela de 2 ciclos
        const k = 0.55 - 0.45 * Math.cos((2 * Math.PI * t) / 12);  // posição do cursor (10 % a 100 %)
        const xe = x0 + s * W, xd = x1 + s * W;
        cursorE.setAttribute("x1", xe); cursorE.setAttribute("x2", xe);
        cursorD.setAttribute("x1", xd); cursorD.setAttribute("x2", xd);
        fas.forEach((f) => {
          const a = th - f.phi, px = fx + R * Math.cos(a), py = cyP - R * Math.sin(a);
          f.vet.setAttribute("x2", px); f.vet.setAttribute("y2", py);
          f.ponta.setAttribute("cx", px); f.ponta.setAttribute("cy", py);
          f.proj.setAttribute("x1", px); f.proj.setAttribute("y1", py);
          f.proj.setAttribute("x2", xe); f.proj.setAttribute("y2", py);
          f.ponto.setAttribute("cx", xe); f.ponto.setAttribute("cy", py);
          f.rot.setAttribute("x", fx + (R + 26) * Math.cos(a)); f.rot.setAttribute("y", cyP - (R + 26) * Math.sin(a) + 6);
        });
        FASES.forEach((f, i) => ondas[i].setAttribute("d", curva(x1, cyP, W, k * R, f.phi)));
        const yc = yBot - k * (yBot - yTop);
        cursores.forEach((g) => g.setAttribute("transform", `translate(0,${yc.toFixed(1)})`));
        eixo.setAttribute("y1", yc); eixo.setAttribute("y2", yc);
        tPct.textContent = Math.round(k * 100) + " %";
        tLin.textContent = Math.round(220 * k) + " V";
        tFas.textContent = Math.round(127 * k) + " V";
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Retificador, boost (braço 1) e barramento CC
    // =================================================================
    retificador(svg) {
      svg.setAttribute("viewBox", "0 48 1600 760");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const G2 = el("g", { class: "fragment fade-in", "data-fragment-index": 2 }, svg);
      const ON = C.amber;
      const dot = (p, x, y) => el("circle", { cx: x, cy: y, r: 4.5, fill: C.ink }, p);
      // diodo apontando para cima (anodo embaixo), centro (x, y), meia altura h
      function diodo(p, x, y, h = 16) {
        const g = el("g", {}, p);
        const tri = pth(g, `M${x - 12},${y + h / 2} H${x + 12} L${x},${y - h / 2} Z`, { fill: C.paper, w: 2.4 });
        const bar = line(g, x - 12, y - h / 2, x + 12, y - h / 2, { w: 2.8 });
        return { liga(on) { tri.setAttribute("fill", on ? ON : C.paper); tri.setAttribute("stroke", on ? "#8a4a0f" : C.ink);
          bar.setAttribute("stroke", on ? "#8a4a0f" : C.ink); } };
      }
      // IGBT com diodo antiparalelo, no ramo vertical x, centro yc
      function igbt(p, x, yc, nome) {
        const g = el("g", {}, p);
        line(g, x, yc - 34, x, yc - 14, { w: 2.6 }); line(g, x, yc - 14, x - 14, yc - 6, { w: 2.4 });
        const canal = line(g, x - 14, yc - 14, x - 14, yc + 14, { w: 3.6 });
        line(g, x - 14, yc + 6, x, yc + 14, { w: 2.4 }); pth(g, `M${x},${yc + 14} l-9,-1 l4,-7 z`, { fill: C.ink, w: 1 });
        line(g, x, yc + 14, x, yc + 34, { w: 2.6 });
        line(g, x - 34, yc, x - 20, yc, { w: 2.4 }); line(g, x - 20, yc - 11, x - 20, yc + 11, { w: 2.4 });
        txt(g, nome, x - 44, yc + 6, { anchor: "end", size: 16, family: SERIF, italic: true });
        line(g, x, yc - 26, x + 32, yc - 26, { w: 2 }); line(g, x, yc + 26, x + 32, yc + 26, { w: 2 });
        line(g, x + 32, yc - 26, x + 32, yc - 8, { w: 2 }); line(g, x + 32, yc + 8, x + 32, yc + 26, { w: 2 });
        const d = diodo(g, x + 32, yc, 16);
        return { d, liga(on) { canal.setAttribute("stroke", on ? ON : C.ink); canal.setAttribute("stroke-width", on ? 6 : 3.6); } };
      }
      function capac(p, x, yc, w = 30, cor = C.ink) {
        line(p, x - w / 2, yc - 6, x + w / 2, yc - 6, { w: 3.2, color: cor });
        line(p, x - w / 2, yc + 6, x + w / 2, yc + 6, { w: 3.2, color: cor });
      }

      // ---------- passo 0: entrada e ponte ----------
      const xl = [200, 260, 320], ytap = [180, 195, 210];
      txt(G0, "do variac", 70, 160, { size: 15, color: C.grey });
      FASES.forEach((f, i) => {
        line(G0, 40, ytap[i], xl[i], ytap[i], { color: f.cor, w: 3 });
        txt(G0, f.n, 52, ytap[i] - 3, { size: 14, color: f.cor, italic: true, family: SERIF, anchor: "start" });
        dot(G0, xl[i], ytap[i]);
      });
      line(G0, xl[0], 110, 450, 110, { w: 3 }); line(G0, xl[0], 280, 450, 280, { w: 3 });
      const dSup = [], dInf = [];
      xl.forEach((x) => {
        line(G0, x, 110, x, 134, { w: 2.6 }); line(G0, x, 166, x, 224, { w: 2.6 }); line(G0, x, 256, x, 280, { w: 2.6 });
        dSup.push(diodo(G0, x, 150)); dInf.push(diodo(G0, x, 240));
      });
      txt(G0, "ponte de diodos", 260, 318, { size: 16, color: C.grey });
      line(G0, 400, 110, 400, 189, { w: 2.4 }); line(G0, 400, 201, 400, 280, { w: 2.4 }); capac(G0, 400, 195, 28);
      txt(G0, "C_1", 420, 200, { anchor: "start", size: 16, family: SERIF, italic: true });
      dot(G0, 400, 110); dot(G0, 400, 280);

      // ---------- passo 1: boost (L_b + braço 1) ----------
      const xb = 650;
      line(G1, 450, 110, 470, 110, { w: 3 }); line(G1, 470, 110, 470, 195, { w: 3 });
      let dL = "M470,195 H490"; for (let k = 0; k < 4; k++) dL += " a12,12 0 0 1 24,0"; dL += " H" + xb;
      pth(G1, dL, { w: 3 });
      txt(G1, "L_b", 538, 172, { size: 18, family: SERIF, italic: true });
      line(G1, 450, 280, 470, 280, { w: 3 }); line(G1, 470, 280, 470, 310, { w: 3 });
      line(G1, 470, 310, 1000, 310, { w: 3.4 }); line(G1, xb, 80, 1000, 80, { w: 3.4 });
      line(G1, xb, 80, xb, 103, { w: 2.6 }); line(G1, xb, 171, xb, 219, { w: 2.6 }); line(G1, xb, 287, xb, 310, { w: 2.6 });
      const S1 = igbt(G1, xb, 137, "S_1"), S2 = igbt(G1, xb, 253, "S_2");
      dot(G1, xb, 195); dot(G1, xb, 80); dot(G1, xb, 310);
      el("rect", { x: 585, y: 58, width: 300, height: 278, rx: 12, fill: "none", stroke: C.navy,
        "stroke-width": 1.8, "stroke-dasharray": "7 6" }, G1);
      txt(G1, "dentro do inversor de 4 braços", 735, 356, { size: 15, color: C.navy, italic: true });
      txt(G1, "braço 1", 715, 52 + 48, { size: 15, color: C.navy, weight: 600 });

      // ---------- passo 2: barramento ----------
      const xc = 790;
      line(G2, xc, 80, xc, 131, { w: 2.4 }); capac(G2, xc, 137, 30, C.red);
      line(G2, xc, 143, xc, 247, { w: 2.4 }); capac(G2, xc, 253, 30, C.red); line(G2, xc, 259, xc, 310, { w: 2.4 });
      dot(G2, xc, 80); dot(G2, xc, 310); dot(G2, xc, 195);
      line(G2, xc, 195, xc + 18, 195, { w: 2 }); txt(G2, "centro", xc + 22, 200, { anchor: "start", size: 13, color: C.grey });
      txt(G2, "2 × 680 µF", xc + 22, 142, { anchor: "start", size: 13, color: C.grey });
      const xf = 930;
      line(G2, xf, 80, xf, 189, { w: 2.4 }); capac(G2, xf, 195, 30, C.red); line(G2, xf, 201, xf, 310, { w: 2.4 });
      dot(G2, xf, 80); dot(G2, xf, 310);
      txt(G2, "filme", xf + 22, 192, { anchor: "start", size: 13, color: C.grey });
      txt(G2, "≈ 40 µF", xf + 22, 210, { anchor: "start", size: 13, color: C.grey });
      txt(G2, "+", 1030, 104, { size: 22, color: C.red, weight: 600 }); txt(G2, "−", 1030, 300, { size: 22, color: C.red, weight: 600 });
      txt(G2, "V_{cc}", 1030, 202, { size: 22, color: C.red, family: SERIF, italic: true });
      pth(G2, "M1000,80 H1060 M1000,310 H1060", { w: 3.4 });
      txt(G2, "ao inversor", 1060, 334, { anchor: "end", size: 13, color: C.grey });
      
      // ---------- quadro de estado ----------
      box(G0, 1130, 70, 430, 266, { fill: "rgba(27,54,93,0.04)" });
      txt(G0, "Estado", 1150, 104, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      const linha = (p, rot, y) => { txt(p, rot, 1150, y, { anchor: "start", size: 16, color: C.grey });
        return txt(p, "", 1540, y, { anchor: "end", size: 17, weight: 600 }); };
      const eDiodo = linha(G0, "diodos em condução", 146);
      const eBraco = linha(G1, "braço 1", 190);
      const eVcc = linha(G2, "barramento", 234);
      const eFase = txt(G2, "", 1150, 284, { anchor: "start", size: 15, color: C.amber, italic: true });
      const eFase2 = txt(G2, "", 1150, 308, { anchor: "start", size: 15, color: C.amber, italic: true });

      // ---------- painel 1: tensão retificada ----------
      const yB = 710, kV = 230 / 350;
      const P1 = { x: 110, w: 360 };
      txt(G0, "Tensão retificada", 60, 405, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G0, "seis pulsos: a maior tensão de linha", 60, 429, { anchor: "start", size: 14, color: C.grey });
      const fundo1 = el("g", {}, G0);
      line(G0, P1.x, yB, P1.x + P1.w + 12, yB, { color: C.grey, w: 1.5 });
      line(G0, P1.x, yB, P1.x, yB - 245, { color: C.grey, w: 1.5 });
      for (const [v, r] of [[311, "311"], [0, "0"]]) txt(G0, r + (v ? " V" : ""), P1.x - 8, yB - v * kV + 5, { anchor: "end", size: 14, color: C.grey, halo: true });
      ["0", "16,7", "33,3 ms"].forEach((s2, i) => txt(G0, s2, P1.x + (i * P1.w) / 2, yB + 24, { size: 14, color: C.grey }));
      const vf = (th, phi) => VP * Math.sin(th - phi);
      const env = (th) => { const v = FASES.map((f) => vf(th, f.phi)); return Math.max(...v) - Math.min(...v); };
      const lin = [[0, 1], [1, 2], [2, 0]];
      for (const [i, j] of lin) for (const sg of [1, -1]) {
        let d = ""; for (let n = 0; n <= 240; n++) { const s2 = n / 240, th = 4 * Math.PI * s2;
          const v = sg * (vf(th, FASES[i].phi) - vf(th, FASES[j].phi));
          d += (n ? "L" : "M") + (P1.x + s2 * P1.w).toFixed(1) + "," + (yB - Math.max(v, 0) * kV).toFixed(1); }
        pth(fundo1, d, { color: FASES[i].cor, w: 1.4, op: 0.35 });
      }
      let dE = ""; for (let n = 0; n <= 480; n++) { const s2 = n / 480; dE += (n ? "L" : "M") + (P1.x + s2 * P1.w).toFixed(1) + "," + (yB - env(4 * Math.PI * s2) * kV).toFixed(1); }
      pth(G0, dE, { color: C.amber, w: 3.2 });
      line(G0, P1.x, yB - 297 * kV, P1.x + P1.w, yB - 297 * kV, { color: C.ink, w: 1.4, dash: "6 5" });
      txt(G0, "média", P1.x + P1.w + 8, yB - 297 * kV + 2, { anchor: "start", size: 13 });
      txt(G0, "297 V", P1.x + P1.w + 8, yB - 297 * kV + 18, { anchor: "start", size: 13 });
      const cur1 = line(G0, 0, yB, 0, yB - 240, { color: C.grey, w: 1.3, dash: "3 4" });
      const pt1 = el("circle", { r: 6, fill: C.amber, stroke: C.paper, "stroke-width": 2 }, G0);

      // ---------- painel 2: comando e corrente no indutor ----------
      const P2 = { x: 650, w: 390 }, D = 0.26, Imin = 7.1, Imax = 9.7;
      txt(G1, "Corrente no indutor", 610, 405, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G1, "20 kHz, 2,5 kW: Δi_L ≈ V_{ret} D / (L_b f_s) ≈ 2,6 A", 610, 429, { anchor: "start", size: 14, color: C.grey });
      const g2 = el("g", {}, G1);
      const yG0 = 500, yG1 = 466, yI = (i) => 700 - (i - 6) * 36;
      let dg = "", di = "";
      for (let n = 0; n < 3; n++) { const x0 = P2.x + (n * P2.w) / 3, xD = x0 + (D * P2.w) / 3, x1 = x0 + P2.w / 3;
        dg += `M${x0},${yG0} V${yG1} H${xD} V${yG0} H${x1} `;
        di += (n ? "L" : "M") + `${x0},${yI(Imin)} L${xD},${yI(Imax)} L${x1},${yI(Imin)} `; }
      pth(g2, dg, { color: C.navy, w: 2.4 });
      txt(g2, "comando de S_2", P2.x - 8, 488, { anchor: "end", size: 13, color: C.navy });
      line(g2, P2.x, yI(6), P2.x + P2.w + 10, yI(6), { color: C.grey, w: 1.5 });
      line(g2, P2.x, yI(6), P2.x, yI(11), { color: C.grey, w: 1.5 });
      line(g2, P2.x, yI(8.4), P2.x + P2.w, yI(8.4), { color: C.ink, w: 1.3, dash: "6 5" });
      pth(g2, di, { color: C.amber, w: 3 });
      for (const [v, r] of [[9.7, "9,7 A"], [8.4, "8,4"], [7.1, "7,1"]]) txt(g2, r, P2.x - 8, yI(v) + 5, { anchor: "end", size: 13, color: C.grey, halo: true });
      ["0", "50", "100", "150 µs"].forEach((s2, i) => txt(g2, s2, P2.x + (i * P2.w) / 3, yI(6) + 24, { size: 14, color: C.grey }));
      txt(g2, "sobe: V_{ret}/L_b", P2.x + 4, yI(10.6), { anchor: "start", size: 13, color: C.grey });
      txt(g2, "desce: (V_{cc}−V_{ret})/L_b", P2.x + P2.w, yI(10.6), { anchor: "end", size: 13, color: C.grey });
      const cur2 = line(G1, 0, 460, 0, yI(6), { color: C.grey, w: 1.3, dash: "3 4" });
      const pt2 = el("circle", { r: 6, fill: C.amber, stroke: C.paper, "stroke-width": 2 }, G1);
      const bloq = txt(G1, "braço 1 bloqueado: sem chaveamento", P2.x + P2.w / 2, 600, { size: 17, color: C.grey, italic: true, halo: true });

      // ---------- painel 3: partida do barramento ----------
      const P3 = { x: 1190, w: 350 }, kB = 230 / 450, TL = 14;
      txt(G2, "Partida do barramento", 1140, 405, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G2, "após a pré-carga pelo variac; tempo ilustrativo", 1140, 429, { anchor: "start", size: 14, color: C.grey });
      line(G2, P3.x, yB, P3.x + P3.w + 12, yB, { color: C.grey, w: 1.5 });
      line(G2, P3.x, yB, P3.x, yB - 245, { color: C.grey, w: 1.5 });
      for (const v of [400, 300, 0]) {
        if (v) line(G2, P3.x, yB - v * kB, P3.x + P3.w, yB - v * kB, { color: C.rule, w: 1.2, dash: "4 5" });
        txt(G2, v + (v ? " V" : ""), P3.x - 8, yB - v * kB + 5, { anchor: "end", size: 14, color: C.grey });
      }
      const xT = (t) => P3.x + (t / TL) * P3.w;
      pth(G2, `M${xT(4)},${yB + 6} V${yB - 240} M${xT(7)},${yB + 6} V${yB - 240}`, { color: C.rule, w: 1.4, dash: "3 4" });
      txt(G2, "bloqueado", xT(2), yB + 24, { size: 13, color: C.grey });
      txt(G2, "rampa", xT(5.5), yB + 24, { size: 13, color: C.grey });
      txt(G2, "regulado", xT(10.5), yB + 24, { size: 13, color: C.grey });
      const vcc = (t) => t < 4 ? 300 : t < 7 ? 300 + 100 * (1 - Math.cos((Math.PI * (t - 4)) / 3)) / 2 : 400;
      const tr3 = pth(G2, "", { color: C.red, w: 3.2 });
      const pt3 = el("circle", { r: 6, fill: C.red, stroke: C.paper, "stroke-width": 2 }, G2);

      // ---------- laço ----------
      const t0 = performance.now();
      const quadro = (agora) => {
        const t = (agora - t0) / 1000;
        // ponte
        const th = (2 * Math.PI * t) / TCIC, s1 = (th / (4 * Math.PI)) % 1;
        const v = FASES.map((f) => vf(th, f.phi));
        const iMax = v.indexOf(Math.max(...v)), iMin = v.indexOf(Math.min(...v));
        dSup.forEach((d, i) => d.liga(i === iMax)); dInf.forEach((d, i) => d.liga(i === iMin));
        eDiodo.textContent = "";
        const a1 = el("tspan", { fill: FASES[iMax].cor }, eDiodo); a1.textContent = FASES[iMax].n + " (sup.)";
        const a2 = el("tspan", {}, eDiodo); a2.textContent = " e ";
        const a3 = el("tspan", { fill: FASES[iMin].cor }, eDiodo); a3.textContent = FASES[iMin].n + " (inf.)";
        const x1 = P1.x + s1 * P1.w;
        cur1.setAttribute("x1", x1); cur1.setAttribute("x2", x1);
        pt1.setAttribute("cx", x1); pt1.setAttribute("cy", yB - env(th) * kV);
        // partida e braço 1
        const tl = t % TL, liga = tl >= 4, V = vcc(tl);
        let dd = ""; for (let n = 0; n <= 120; n++) { const tt = (n / 120) * tl; dd += (n ? "L" : "M") + xT(tt).toFixed(1) + "," + (yB - vcc(tt) * kB).toFixed(1); }
        tr3.setAttribute("d", dd); pt3.setAttribute("cx", xT(tl)); pt3.setAttribute("cy", yB - V * kB);
        rich(eVcc, "V_{cc} ≈ " + Math.round(V) + " V");
        rich(eFase, tl < 4 ? "S_2 bloqueado: a corrente passa por L_b e pelo" : tl < 7 ? "a referência sobe devagar (sem pico de corrente)" : "malha de tensão mantém 400 V;");
        rich(eFase2, tl < 4 ? "diodo de S_1; V_{cc} fica perto do pico retificado" : "a malha interna controla i_L" + (tl < 7 ? "" : " (corrente)"));
        g2.setAttribute("opacity", liga ? 1 : 0.18); bloq.setAttribute("opacity", liga ? 0 : 1);
        const sw = ((t / 2) % 3), fr = sw % 1, on = liga && fr < D;
        S2.liga(on); S1.liga(false); S1.d.liga(!on); S2.d.liga(false);
        rich(eBraco, liga ? (on ? "S_2 conduz (i_L sobe)" : "diodo de S_1 conduz (i_L desce)") : "bloqueado");
        const x2 = P2.x + (sw / 3) * P2.w, iL = fr < D ? Imin + (Imax - Imin) * fr / D : Imax - (Imax - Imin) * (fr - D) / (1 - D);
        cur2.setAttribute("x1", x2); cur2.setAttribute("x2", x2); cur2.setAttribute("opacity", liga ? 1 : 0);
        pt2.setAttribute("cx", x2); pt2.setAttribute("cy", yI(iL)); pt2.setAttribute("opacity", liga ? 1 : 0);
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Inversor de 4 braços: equipamento, uso dos braços e comando
    // =================================================================
    bracos(svg) {
      svg.setAttribute("viewBox", "0 30 1600 770");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const G2 = el("g", { class: "fragment fade-in", "data-fragment-index": 2 }, svg);
      const ON = C.amber;
      const dot = (p, x, y) => el("circle", { cx: x, cy: y, r: 5, fill: C.ink }, p);
      function diodo(p, x, y, h = 16) {
        pth(p, `M${x - 12},${y + h / 2} H${x + 12} L${x},${y - h / 2} Z`, { fill: C.paper, w: 2.4 });
        line(p, x - 12, y - h / 2, x + 12, y - h / 2, { w: 2.8 });
      }
      function igbt(p, x, yc) {
        line(p, x, yc - 34, x, yc - 14, { w: 2.6 }); line(p, x, yc - 14, x - 14, yc - 6, { w: 2.4 });
        const canal = line(p, x - 14, yc - 14, x - 14, yc + 14, { w: 3.6 });
        line(p, x - 14, yc + 6, x, yc + 14, { w: 2.4 }); pth(p, `M${x},${yc + 14} l-9,-1 l4,-7 z`, { fill: C.ink, w: 1 });
        line(p, x, yc + 14, x, yc + 34, { w: 2.6 });
        const gate = line(p, x - 60, yc, x - 20, yc, { w: 2.2 }); line(p, x - 20, yc - 11, x - 20, yc + 11, { w: 2.4 });
        line(p, x, yc - 26, x + 32, yc - 26, { w: 2 }); line(p, x, yc + 26, x + 32, yc + 26, { w: 2 });
        line(p, x + 32, yc - 26, x + 32, yc - 8, { w: 2 }); line(p, x + 32, yc + 8, x + 32, yc + 26, { w: 2 });
        diodo(p, x + 32, yc, 16);
        return (on) => { canal.setAttribute("stroke", on ? ON : C.ink); canal.setAttribute("stroke-width", on ? 6.5 : 3.6);
          gate.setAttribute("stroke", on ? ON : C.ink); gate.setAttribute("stroke-width", on ? 3.4 : 2.2); };
      }
      const yP = 150, yN = 550, yU = 255, yL = 445, yM = 350;
      // braço 1 (A no catálogo) = boost; braços 2, 3, 4 (B, C, D) = fases a, b, c
      const pernas = [{ x: 640, r: "1", uso: "boost", cor: C.amber }, { x: 850, r: "2", uso: "a", cor: C.a },
        { x: 1060, r: "3", uso: "b", cor: C.b }, { x: 1270, r: "4", uso: "c", cor: C.c }];

      // ---------- passo 0: o equipamento ----------
      el("rect", { x: 455, y: 48, width: 1135, height: 532, rx: 14, fill: "rgba(27,54,93,0.03)", stroke: C.navy,
        "stroke-width": 2, "stroke-dasharray": "8 6" }, G0);
      txt(G0, "inversor de 4 braços (um equipamento)", 475, 76, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      line(G0, 500, yP, 1480, yP, { w: 3.6 }); line(G0, 500, yN, 1480, yN, { w: 3.6 });
      txt(G0, "+", 488, yP + 8, { anchor: "end", size: 22, color: C.red, weight: 600 });
      txt(G0, "−", 488, yN + 8, { anchor: "end", size: 22, color: C.red, weight: 600 });
      // snubber
      el("rect", { x: 560, y: 92, width: 790, height: 34, rx: 8, fill: C.paper, stroke: C.grey, "stroke-width": 2 }, G0);
      txt(G0, "snubber regenerativo com conversor auxiliar (comum aos quatro braços)", 955, 115, { size: 15, color: C.grey });
      const chaves = pernas.map((q) => {
        const x = q.x;
        line(G0, x, 126, x, yP, { w: 1.6, color: C.grey, dash: "4 4" });
        line(G0, x, yP, x, yU - 34, { w: 2.6 }); line(G0, x, yU + 34, x, yL - 34, { w: 2.6 }); line(G0, x, yL + 34, x, yN, { w: 2.6 });
        dot(G0, x, yP); dot(G0, x, yN); dot(G0, x, yM);
        const sup = igbt(G0, x, yU), inf = igbt(G0, x, yL);
        // driver
        el("rect", { x: x - 104, y: 222, width: 44, height: 256, rx: 8, fill: "rgba(27,54,93,0.08)", stroke: C.navy, "stroke-width": 2 }, G0);
        const tD = txt(G0, "driver isolado", 0, 0, { size: 14, color: C.navy, weight: 600 });
        tD.setAttribute("transform", `translate(${x - 77},350) rotate(-90)`);
        // terminal
        line(G0, x, yM, x + 55, yM, { w: 2.6 });
        el("circle", { cx: x + 55, cy: yM, r: 7, fill: C.paper, stroke: C.ink, "stroke-width": 2.6 }, G0);
        txt(G0, q.r, x + 72, yM - 10, { anchor: "start", size: 18, weight: 600 });
        return { sup, inf };
      });
      // capacitores e resistores de equalização
      const xc = 1410, xr = 1455;
      for (const yc of [yU, yL]) {
        line(G0, xc - 16, yc - 6, xc + 16, yc - 6, { w: 3.2, color: C.red }); line(G0, xc - 16, yc + 6, xc + 16, yc + 6, { w: 3.2, color: C.red });
        let z = `M${xr},${yc - 30} l0,6`; for (let k = 0; k < 6; k++) z += ` l${k % 2 ? -9 : 9},8`; z += " l0,6";
        pth(G0, z, { w: 2 });
      }
      line(G0, xc, yP, xc, yU - 6, { w: 2.4 }); line(G0, xc, yU + 6, xc, yL - 6, { w: 2.4 }); line(G0, xc, yL + 6, xc, yN, { w: 2.4 });
      line(G0, xr, yP, xr, yU - 30, { w: 2 }); line(G0, xr, yU + 30, xr, yL - 30, { w: 2 }); line(G0, xr, yL + 30, xr, yN, { w: 2 });
      line(G0, xc, yM, xr, yM, { w: 2 }); dot(G0, xc, yP); dot(G0, xc, yN); dot(G0, xc, yM); dot(G0, xr, yP); dot(G0, xr, yN);
      line(G0, xr, yM, xr + 40, yM, { w: 2 });
      el("circle", { cx: xr + 40, cy: yM, r: 6, fill: C.paper, stroke: C.ink, "stroke-width": 2.4 }, G0);
      txt(G0, "centro", xr + 52, yM + 5, { anchor: "start", size: 14, color: C.grey });
      txt(G0, "2 × 680 µF", xr + 18, yU - 4, { anchor: "start", size: 14, color: C.grey });
      txt(G0, "/ 400 V", xr + 18, yU + 14, { anchor: "start", size: 14, color: C.grey });
      // ficha técnica
      const ficha = ["braços 1 a 4 (A a D no catálogo)", "até 600 V no barramento", "12 A por braço (127 V)", "12 A a 30 kHz · 8 A a 50 kHz (cotação)",
        "driver com proteção de curto", "ventilação forçada"];
      txt(G0, "O equipamento", 40, 140, { anchor: "start", family: SERIF, size: 24, color: C.navy, weight: 600 });
      ficha.forEach((f, i) => txt(G0, "· " + f, 40, 178 + i * 28, { anchor: "start", size: 16 }));

      // ---------- passo 1: como usamos ----------
      const hop = (p, x, y, cor) => pth(p, `M${x},${y - 10} a10,10 0 0 1 0,20`, { color: cor, w: 3 });
      pernas.forEach((q) => {
        el("rect", { x: q.x - 112, y: 206, width: 200, height: 326, rx: 10, fill: q.uso === "boost" ? "rgba(210,122,34,0.10)" : "rgba(27,54,93,0.06)",
          stroke: q.cor, "stroke-width": 2.4 }, G1).setAttribute("opacity", 1);
        const xo = q.x + 55;
        line(G1, xo, yM + 7, xo, yN - 10, { color: q.cor, w: 3 }); hop(G1, xo, yN, q.cor); line(G1, xo, yN + 10, xo, 625, { color: q.cor, w: 3 });
        txt(G1, q.uso === "boost" ? "boost" : "fase " + q.uso, q.x - 10, 522, { anchor: "end", size: 16, color: q.cor, weight: 600, halo: true });
      });
      el("rect", { x: 520, y: 625, width: 290, height: 62, rx: 10, fill: "rgba(210,122,34,0.10)", stroke: C.amber, "stroke-width": 2.4 }, G1);
      txt(G1, "L_b ← retificador (+)", 665, 663, { family: SERIF, size: 20, color: "#8a4a0f" });
      line(G1, 540, 625, 540, yN, { w: 2.6 }); dot(G1, 540, yN);
      txt(G1, "− do retificador", 530, 604, { anchor: "end", size: 13, color: C.grey, halo: true });
      el("rect", { x: 860, y: 625, width: 520, height: 62, rx: 10, fill: "rgba(27,54,93,0.06)", stroke: C.navy, "stroke-width": 2.4 }, G1);
      txt(G1, "filtro L_f → carga RL (três fios)", 1120, 663, { family: SERIF, size: 20, color: C.navy });
      txt(G1, "Como usamos", 40, 360, { anchor: "start", family: SERIF, size: 24, color: C.navy, weight: 600 });
      ["braço 1: boost do retificador", "braços 2, 3, 4: inversor trifásico", "um barramento para os dois"]
        .forEach((f, i) => txt(G1, "· " + f, 40, 398 + i * 28, { anchor: "start", size: 16 }));

      // ---------- passo 2: comando ----------
      box(G2, 40, 520, 300, 120, { fill: "rgba(46,156,107,0.10)", color: C.green });
      txt(G2, "Placa de controle", 190, 568, { family: SERIF, size: 22, color: "#1f6e4b", weight: 600 });
      txt(G2, "PWM, medições, proteção", 190, 598, { size: 15, color: C.grey });
      pth(G2, "M340,580 H420 V190 H1240", { color: C.green, w: 2.4, dash: "7 5" });
      pernas.forEach((q) => pth(G2, `M${q.x - 82},190 V222`, { color: C.green, w: 2.4 }));
      pernas.forEach((q) => pth(G2, `M${q.x - 82},222 l-6,-10 h12 z`, { color: C.green, fill: C.green, w: 1 }));
      txt(G2, "fibra ótica: 8 PWM,", 40, 672, { anchor: "start", size: 15, color: "#1f6e4b" });
      txt(G2, "4 sinais de erro e reset dos drivers", 40, 694, { anchor: "start", size: 15, color: "#1f6e4b" });

      // ---------- laço: PWM em câmera lenta ----------
      const t0 = performance.now();
      const quadro = (agora) => {
        const t = (agora - t0) / 1000, th = (2 * Math.PI * t) / 8, port = (t / 0.9) % 1;
        const tri = port < 0.5 ? 2 * port : 2 - 2 * port;
        pernas.forEach((q, i) => {
          const d = i > 0 ? 0.5 + 0.42 * Math.sin(th - FASES[i - 1].phi) : 1 - 0.26;  // razão do interruptor superior
          const sup = tri < d;
          chaves[i].sup(sup); chaves[i].inf(!sup);
        });
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Inversor (braços 2, 3, 4), filtro, carga RL e controle de corrente em dq
    // Carga: R = 20 Ω, L + L_f = 21,3 mH → |Z| = 21,5 Ω, 21,9° a 60 Hz; V_cc = 400 V.
    // =================================================================
    inversor(svg) {
      svg.setAttribute("viewBox", "0 40 1600 760");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const G2 = el("g", { class: "fragment fade-in", "data-fragment-index": 2 }, svg);
      const ON = C.amber, NAVY = C.navy;
      const dot = (p, x, y) => el("circle", { cx: x, cy: y, r: 4.5, fill: C.ink }, p);
      function diodo(p, x, y, h = 14) {
        pth(p, `M${x - 10},${y + h / 2} H${x + 10} L${x},${y - h / 2} Z`, { fill: C.paper, w: 2.2 });
        line(p, x - 10, y - h / 2, x + 10, y - h / 2, { w: 2.6 });
      }
      function igbt(p, x, yc) {
        line(p, x, yc - 30, x, yc - 12, { w: 2.4 }); line(p, x, yc - 12, x - 12, yc - 5, { w: 2.2 });
        const canal = line(p, x - 12, yc - 12, x - 12, yc + 12, { w: 3.4 });
        line(p, x - 12, yc + 5, x, yc + 12, { w: 2.2 }); pth(p, `M${x},${yc + 12} l-8,-1 l4,-6 z`, { fill: C.ink, w: 1 });
        line(p, x, yc + 12, x, yc + 30, { w: 2.4 });
        line(p, x - 34, yc, x - 18, yc, { w: 2 }); line(p, x - 18, yc - 9, x - 18, yc + 9, { w: 2.2 });
        line(p, x, yc - 22, x + 26, yc - 22, { w: 1.8 }); line(p, x, yc + 22, x + 26, yc + 22, { w: 1.8 });
        line(p, x + 26, yc - 22, x + 26, yc - 7, { w: 1.8 }); line(p, x + 26, yc + 7, x + 26, yc + 22, { w: 1.8 });
        diodo(p, x + 26, yc);
        return (on) => { canal.setAttribute("stroke", on ? ON : C.ink); canal.setAttribute("stroke-width", on ? 6 : 3.4); };
      }
      const R = 20, LT = 0.0213, W0 = 2 * Math.PI * 60, ZM = Math.hypot(R, W0 * LT), FIZ = Math.atan2(W0 * LT, R);
      const TAU = 0.25, TL = 16, I1 = 5, I2 = 9.1;          // degrau de 5 A para 9,1 A de pico (6,5 A eficazes, 2,5 kW em 20 Ω)
      const iRef = (t) => (t < 8 ? I1 : ((t % TL) < 8 ? I1 : I2));
      const iD = (t) => {
        if (t < 8) return I1;
        const tl = t % TL;
        return tl >= 8 ? I2 + (I1 - I2) * Math.exp(-(tl - 8) / TAU) : I1 + (I2 - I1) * Math.exp(-tl / TAU);
      };
      const iQ = (t) => {
        if (t < 8) return 0;
        const tl = t % TL, d = tl >= 8 ? tl - 8 : tl, sg = tl >= 8 ? 1 : -1;
        return sg * 0.9 * (Math.exp(-d / TAU) - Math.exp(-d / (TAU / 3)));
      };
      const thAt = (t) => (2 * Math.PI * t) / TCIC;
      const mAt = (t) => (iD(t) * ZM) / 200;                  // índice em relação a V_cc/2

      // ---------- circuito ----------
      const yP = 92, yN = 300, xs = [210, 320, 430];
      line(G0, 60, yP, 470, yP, { w: 3.4 }); line(G0, 60, yN, 470, yN, { w: 3.4 });
      txt(G0, "+", 50, yP + 7, { anchor: "end", size: 22, color: C.red, weight: 600 });
      txt(G0, "−", 50, yN + 7, { anchor: "end", size: 22, color: C.red, weight: 600 });
      line(G0, 95, yP, 95, 190, { w: 2.2 }); line(G0, 80, 190, 110, 190, { w: 3, color: C.red });
      line(G0, 80, 202, 110, 202, { w: 3, color: C.red }); line(G0, 95, 202, 95, yN, { w: 2.2 });
      dot(G0, 95, yP); dot(G0, 95, yN);
      txt(G0, "V_{cc}", 128, 202, { anchor: "start", size: 20, color: C.red, family: SERIF, italic: true });
      txt(G0, "400 V", 128, 224, { anchor: "start", size: 14, color: C.grey });
      const chaves = xs.map((x, i) => {
        line(G0, x, yP, x, 115, { w: 2.4 }); line(G0, x, 175, x, 217, { w: 2.4 }); line(G0, x, 277, x, yN, { w: 2.4 });
        dot(G0, x, yP); dot(G0, x, yN); dot(G0, x, 196);
        const sup = igbt(G0, x, 145), inf = igbt(G0, x, 247);
        txt(G0, "braço " + (i + 2), x + 4, 76, { size: 14, color: FASES[i].cor, weight: 600 });
        return { sup, inf };
      });
      // saídas: descem sob o barramento (salto) e sobem à direita do inversor, sem se cruzar
      const yo = [372, 356, 340], xr = [540, 520, 500], yh = [242, 196, 150];
      const hop = (p, x, y, cor) => pth(p, `M${x},${y - 9} a9,9 0 0 1 0,18`, { color: cor, w: 2.8 });
      xs.forEach((x, i) => {
        const c = FASES[i].cor, xv = x + 46;
        line(G0, x, 196, xv, 196, { w: 2.8, color: c }); line(G0, xv, 196, xv, yN - 9, { w: 2.8, color: c });
        hop(G0, xv, yN, c);
        pth(G0, `M${xv},${yN + 9} V${yo[i]} H${xr[i]} V${yh[i]} H590`, { color: c, w: 2.8 });
      });
      // filtro, K3 e carga em estrela
      FASES.forEach((f, i) => {
        const y = yh[i];
        let d = `M590,${y} H612`; for (let k = 0; k < 4; k++) d += " a9,9 0 0 1 18,0"; d += " H710";
        pth(G0, d, { color: f.cor, w: 2.8 });
        line(G0, 710, y, 740, y, { w: 2.8, color: f.cor });
        el("rect", { x: 740, y: y - 5, width: 10, height: 10, fill: C.paper, stroke: C.ink, "stroke-width": 1.8 }, G0);
        let z = `M750,${y} H770`; for (let k = 0; k < 6; k++) z += ` l6,${k % 2 ? 8 : -8}`; z += ` l6,0 H812`;
        pth(G0, z, { color: f.cor, w: 2.4 });
        let l = `M812,${y}`; for (let k = 0; k < 3; k++) l += " a8,8 0 0 1 16,0"; l += " H900";
        pth(G0, l, { color: f.cor, w: 2.4 });
      });
      line(G0, 900, yh[2], 900, yh[0], { w: 2.4 }); dot(G0, 900, yh[1]);
      el("rect", { x: 598, y: 104, width: 124, height: 166, rx: 10, fill: "none", stroke: C.grey, "stroke-width": 1.6, "stroke-dasharray": "5 5" }, G0);
      txt(G0, "filtro L_f", 660, 96, { size: 15, weight: 600 });
      txt(G0, "≈ 1,3 mH por fase", 660, 290, { size: 13, color: C.grey });
      txt(G0, "vira LCL na etapa 2", 660, 308, { size: 13, color: C.amber, italic: true });
      txt(G0, "K3", 745, 96, { size: 15, weight: 600 });
      el("rect", { x: 758, y: 104, width: 160, height: 166, rx: 10, fill: "none", stroke: C.grey, "stroke-width": 1.6, "stroke-dasharray": "5 5" }, G0);
      txt(G0, "carga RL", 838, 96, { size: 15, weight: 600 });
      txt(G0, "R ≈ 20 Ω, L ≈ 20 mH", 838, 290, { size: 13, color: C.grey });
      txt(G0, "estrela, neutro isolado", 838, 308, { size: 13, color: C.grey });

      // ---------- passo 1: sensores ----------
      FASES.forEach((f, i) => el("ellipse", { cx: 570, cy: yh[i], rx: 7, ry: 7.5, fill: "none", stroke: "#1f6e4b", "stroke-width": 3.2 }, G1));
      txt(G1, "sensores", 584, 394, { size: 13, color: "#1f6e4b" });
      txt(G1, "isolados", 584, 412, { size: 13, color: "#1f6e4b" });
      pth(G1, "M570,378 V252", { color: "#1f6e4b", w: 1.4, dash: "3 4" });

      // ---------- passo 2: malha em dq ----------
      const bx = (p, x, y, w, h, s2, o = {}) => { el("rect", { x, y, width: w, height: h, rx: 8, fill: o.fill || "rgba(46,156,107,0.10)",
        stroke: o.cor || C.green, "stroke-width": 2.2 }, p); txt(p, s2, x + w / 2, y + h / 2 + 6, { size: o.size || 16, family: o.serif ? SERIF : SANS }); };
      const soma = (p, x, y) => { el("circle", { cx: x, cy: y, r: 13, fill: C.paper, stroke: C.ink, "stroke-width": 2 }, p);
        line(p, x - 6, y, x + 6, y, { w: 1.8 }); line(p, x, y - 6, x, y + 6, { w: 1.8 }); };
      const seta = (p, pts, cor = C.ink) => { pth(p, "M" + pts.map((q) => q.join(",")).join(" L"), { color: cor, w: 2 });
        const [a, b] = pts.slice(-2), dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
        pth(p, `M${b[0]},${b[1]} l${-dx * 10 - dy * 5},${-dy * 10 - dx * 5} l${dy * 10},${dx * 10} z`, { fill: cor, color: cor, w: 1 }); };
      box(G2, 1030, 60, 540, 360, { fill: "rgba(46,156,107,0.05)", color: C.green });
      txt(G2, "Malha de corrente em dq (na placa)", 1050, 92, { anchor: "start", family: SERIF, size: 21, color: "#1f6e4b", weight: 600 });
      const tRefD = txt(G2, "", 1050, 158, { anchor: "start", size: 15 });
      txt(G2, "i_q* = 0", 1050, 258, { anchor: "start", size: 15 });
      for (const y of [152, 252]) { soma(G2, 1170, y); seta(G2, [[1125, y], [1155, y]]); bx(G2, 1210, y - 22, 70, 44, "PI", { serif: true });
        seta(G2, [[1183, y], [1208, y]]); seta(G2, [[1280, y], [1340, y]]); }
      bx(G2, 1340, 125, 110, 155, "", {});
      txt(G2, "dq → abc", 1395, 190, { size: 15 }); txt(G2, "+ PWM", 1395, 212, { size: 15 });
      txt(G2, "(+ ωL desacopl.)", 1395, 236, { size: 12, color: C.grey });
      seta(G2, [[1450, 202], [1550, 202]]);
      txt(G2, "braços", 1500, 190, { size: 13, color: C.grey }); txt(G2, "2, 3, 4", 1500, 226, { size: 13, color: C.grey });
      bx(G2, 1210, 320, 140, 46, "abc → dq", {});
      txt(G2, "i_a, i_b, i_c", 1440, 338, { anchor: "start", size: 14 }); seta(G2, [[1436, 343], [1352, 343]]);
      txt(G2, "θ (gerado na placa)", 1365, 376, { anchor: "start", size: 13, color: C.grey });
      seta(G2, [[1210, 334], [1170, 334], [1170, 266]]); seta(G2, [[1210, 352], [1100, 352], [1100, 190], [1170, 190], [1170, 166]]);
      txt(G2, "−", 1158, 290, { size: 18 }); txt(G2, "−", 1158, 190 - 4, { size: 18 });
      const tMed = txt(G2, "", 1050, 400, { anchor: "start", size: 14, color: C.grey });

      // ---------- painéis ----------
      const painel = (p, x, t1, t2) => { txt(p, t1, x, 470, { anchor: "start", family: SERIF, size: 21, color: NAVY, weight: 600 });
        txt(p, t2, x, 493, { anchor: "start", size: 13, color: C.grey }); };
      // P1: modulação do braço 2
      const P1 = { x: 90, w: 400, yc: 580, a: 58, yp: 690 };
      painel(G0, 60, "Modulação do braço 2 (fase a)", "senoide + 3º harmônico (≈ vetorial); portadora lenta, só para ver");
      line(G0, P1.x, P1.yc, P1.x + P1.w, P1.yc, { color: C.rule, w: 1.2 });
      txt(G0, "+1", P1.x - 8, P1.yc - P1.a + 5, { anchor: "end", size: 13, color: C.grey }); txt(G0, "−1", P1.x - 8, P1.yc + P1.a + 5, { anchor: "end", size: 13, color: C.grey });
      txt(G0, "V_{cc}", P1.x - 8, P1.yp - 30 + 5, { anchor: "end", size: 13, color: C.grey }); txt(G0, "0", P1.x - 8, P1.yp + 5, { anchor: "end", size: 13, color: C.grey });
      txt(G0, "1 ciclo (16,7 ms)", P1.x + P1.w, P1.yp + 26, { anchor: "end", size: 13, color: C.grey });
      const pPort = pth(G0, "", { color: C.grey, w: 1.2, op: 0.7 }), pRef = pth(G0, "", { color: C.a, w: 2.8 }), pPul = pth(G0, "", { color: ON, w: 2 });
      // P2: correntes
      const P2 = { x: 620, w: 400, yc: 612, k: 9 };
      painel(G1, 590, "Correntes de fase", "seguem a referência (tracejado); degrau de 5 A para 9,1 A de pico");
      line(G1, P2.x, P2.yc, P2.x + P2.w, P2.yc, { color: C.grey, w: 1.3 });
      for (const v of [10, -10]) { line(G1, P2.x, P2.yc - v * P2.k, P2.x + P2.w, P2.yc - v * P2.k, { color: C.rule, w: 1.1, dash: "4 5" });
        txt(G1, (v > 0 ? "+" : "−") + "10 A", P2.x - 8, P2.yc - v * P2.k + 5, { anchor: "end", size: 13, color: C.grey }); }
      txt(G1, "últimos 2 ciclos (33 ms) →", P2.x + P2.w, 730, { anchor: "end", size: 13, color: C.grey });
      txt(G1, "ondulação de chaveamento ≈ 0,1 A (L_f + 20 mH da carga): invisível nesta escala", P2.x, 752, { anchor: "start", size: 12, color: C.grey });
      const pRefA = pth(G1, "", { color: C.a, w: 1.6, dash: "6 5", op: 0.8 });
      const pI = FASES.map((f) => pth(G1, "", { color: f.cor, w: 2.6 }));
      // P3: dq
      const P3 = { x: 1150, w: 400, y0: 700, k: 20 };
      painel(G2, 1120, "Correntes em dq", "constantes em regime: o PI zera o erro; i_q volta a 0");
      line(G2, P3.x, P3.y0, P3.x + P3.w, P3.y0, { color: C.grey, w: 1.3 });
      for (const v of [5, 9.1]) { line(G2, P3.x, P3.y0 - v * P3.k, P3.x + P3.w, P3.y0 - v * P3.k, { color: C.rule, w: 1.1, dash: "4 5" });
        txt(G2, String(v).replace(".", ",") + " A", P3.x - 8, P3.y0 - v * P3.k + 5, { anchor: "end", size: 13, color: C.grey }); }
      txt(G2, "0", P3.x - 8, P3.y0 + 5, { anchor: "end", size: 13, color: C.grey });
      txt(G2, "últimos 67 ms →", P3.x + P3.w, 730, { anchor: "end", size: 13, color: C.grey });
      const pDr = pth(G2, "", { color: C.ink, w: 1.6, dash: "6 5" }), pD = pth(G2, "", { color: C.a, w: 3 }), pQ = pth(G2, "", { color: C.b, w: 2.6 });
      txt(G2, "i_d", P3.x + P3.w + 8, P3.y0 - 9.1 * P3.k + 5, { anchor: "start", size: 15, color: C.a, family: SERIF, italic: true });
      txt(G2, "i_q", P3.x + P3.w + 8, P3.y0 - 4, { anchor: "start", size: 15, color: C.b, family: SERIF, italic: true });

      // ---------- laço ----------
      const t0 = performance.now(), NP = 600;
      const quadro = (agora) => {
        const t = (agora - t0) / 1000;
        // P1: janela de 1 ciclo (4 s)
        let dPo = "", dRe = "", dPu = "";
        for (let n = 0; n <= NP; n++) {
          const tt = t - TCIC + (n / NP) * TCIC, x = (P1.x + (n / NP) * P1.w).toFixed(1);
          const th = thAt(tt) + FIZ, m = mAt(tt);
          const ref = m * (Math.sin(th) + Math.sin(3 * th) / 6);
          const fc = (tt * 15) / TCIC, ph = fc - Math.floor(fc), por = ph < 0.5 ? 4 * ph - 1 : 3 - 4 * ph;
          dPo += (n ? "L" : "M") + x + "," + (P1.yc - por * P1.a).toFixed(1);
          dRe += (n ? "L" : "M") + x + "," + (P1.yc - ref * P1.a).toFixed(1);
          dPu += (n ? "L" : "M") + x + "," + (ref > por ? P1.yp - 30 : P1.yp);
        }
        pPort.setAttribute("d", dPo); pRef.setAttribute("d", dRe); pPul.setAttribute("d", dPu);
        // chaves: estado atual de cada braço
        const thN = thAt(t) + FIZ, mN = mAt(t), fcN = (t * 15) / TCIC, phN = fcN - Math.floor(fcN), porN = phN < 0.5 ? 4 * phN - 1 : 3 - 4 * phN;
        chaves.forEach((c, i) => { const a = thN - FASES[i].phi, ref = mN * (Math.sin(a) + Math.sin(3 * a) / 6), on = ref > porN; c.sup(on); c.inf(!on); });
        // P2: 2 ciclos
        const dI = ["", "", ""]; let dR = "";
        for (let n = 0; n <= 300; n++) {
          const tt = t - 2 * TCIC + (n / 300) * 2 * TCIC, x = (P2.x + (n / 300) * P2.w).toFixed(1), th = thAt(tt);
          const id = iD(tt), iq = iQ(tt);
          FASES.forEach((f, i) => { const a = th - f.phi; const v = id * Math.sin(a) + iq * Math.cos(a);
            dI[i] += (n ? "L" : "M") + x + "," + (P2.yc - v * P2.k).toFixed(1); });
          dR += (n ? "L" : "M") + x + "," + (P2.yc - iRef(tt) * Math.sin(th) * P2.k).toFixed(1);
        }
        pI.forEach((q, i) => q.setAttribute("d", dI[i])); pRefA.setAttribute("d", dR);
        // P3: janela de 16 s (67 ms)
        let a1 = "", a2 = "", a3 = "";
        for (let n = 0; n <= 300; n++) {
          const tt = t - TL + (n / 300) * TL, x = (P3.x + (n / 300) * P3.w).toFixed(1);
          a1 += (n ? "L" : "M") + x + "," + (P3.y0 - iRef(tt) * P3.k).toFixed(1);
          a2 += (n ? "L" : "M") + x + "," + (P3.y0 - iD(tt) * P3.k).toFixed(1);
          a3 += (n ? "L" : "M") + x + "," + (P3.y0 - iQ(tt) * P3.k).toFixed(1);
        }
        pDr.setAttribute("d", a1); pD.setAttribute("d", a2); pQ.setAttribute("d", a3);
        rich(tRefD, "i_d* = " + iRef(t).toFixed(1).replace(".", ",") + " A");
        rich(tMed, "medido: i_d = " + iD(t).toFixed(1).replace(".", ",") + " A, i_q = " + iQ(t).toFixed(1).replace(".", ",").replace("-0,0", "0,0") + " A; m = " + mN.toFixed(2).replace(".", ","));
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Como se liga a bancada: sequência, modos e intertravamentos.
    // Cada clique (fragmento) muda o estado; a transição dentro do estado é animada.
    // =================================================================
    sequencia(svg, host) {
      svg.setAttribute("viewBox", "0 60 1600 740");
      for (let i = 1; i <= 4; i++) el("g", { class: "fragment", "data-fragment-index": i }, svg);
      const G = el("g", {}, svg);
      const OFF = "#C9C3B8", CA = C.amber, CC = C.red;
      const dot = (x, y) => el("circle", { cx: x, cy: y, r: 4.5, fill: C.ink }, G);
      const yl = 210;
      const caixa = (x, w, l1, l2) => { el("rect", { x, y: yl - 42, width: w, height: 84, rx: 10, fill: "rgba(27,54,93,0.05)", stroke: C.navy, "stroke-width": 2.4 }, G);
        txt(G, l1, x + w / 2, yl - (l2 ? 4 : -6), { family: SERIF, size: 19, color: C.navy, weight: 600 });
        return l2 ? txt(G, l2, x + w / 2, yl + 20, { size: 13, color: C.grey }) : null; };
      // trechos: traço base (cor = energizado) + traço de fluxo (tracejado que corre)
      const trechos = [];
      const tr = (d) => { const b = pth(G, d, { color: OFF, w: 4 }); const f = pth(G, d, { color: "#fff", w: 2, dash: "6 12", op: 0 });
        const o = { b, f }; trechos.push(o); return o; };
      function chave(x, nome) {
        const b = line(G, x - 15, yl, x + 15, yl - 16, { w: 3 }); el("circle", { cx: x - 15, cy: yl, r: 3.5, fill: C.ink }, G);
        el("circle", { cx: x + 15, cy: yl, r: 3.5, fill: C.ink }, G); txt(G, nome, x, yl - 28, { size: 15, weight: 600 });
        return (fechada) => { b.setAttribute("y2", fechada ? yl : yl - 16); b.setAttribute("x2", fechada ? x + 15 : x + 11); };
      }
      // ---------- circuito ----------
      el("circle", { cx: 80, cy: yl, r: 38, fill: "rgba(27,54,93,0.05)", stroke: C.navy, "stroke-width": 2.6 }, G);
      pth(G, `M56,${yl} q12,-22 24,0 t24,0`, { color: C.navy, w: 2.6 });
      txt(G, "rede", 80, yl + 62, { size: 15, color: C.grey });
      el("rect", { x: 175, y: yl - 60, width: 150, height: 120, rx: 10, fill: "none", stroke: C.navy, "stroke-width": 2, "stroke-dasharray": "6 5" }, G);
      txt(G, "Q1", 190, yl - 38, { anchor: "start", family: SERIF, size: 18, color: C.navy, weight: 600 });
      const tRede = tr(`M118,${yl} H235`), tAux = tr(`M150,${yl} V340`);
      dot(150, yl);
      const K0 = chave(250, "K0");
      const t1 = tr(`M265,${yl} H380`);
      const tVar = caixa(380, 130, "Variac", "0 %");
      const t2 = tr(`M510,${yl} H530`);
      const K2 = chave(545, "K2");
      const t3 = tr(`M560,${yl} H590 M710,${yl} H740`);
      caixa(590, 120, "Retificador");
      const tBst = caixa(740, 120, "Boost", "braço 1");
      const t5 = tr(`M860,${yl} H900`);
      const bar = line(G, 900, yl - 70, 900, yl + 80, { color: OFF, w: 9 });
      txt(G, "V_{cc}", 900, yl - 80, { size: 18, color: CC, family: SERIF, italic: true });
      const t6 = tr(`M900,${yl} H950`);
      const tInv = caixa(950, 130, "Inversor", "braços 2–4");
      const t7 = tr(`M1080,${yl} H1100`);
      const K3 = chave(1115, "K3");
      const t8 = tr(`M1130,${yl} H1160`);
      caixa(1160, 120, "Carga RL");
      // ramos do barramento
      const tCC = tr(`M900,${yl + 70} H830 V${yl + 100}`);
      el("rect", { x: 780, y: yl + 100, width: 100, height: 40, rx: 8, fill: "rgba(166,61,74,0.06)", stroke: C.red, "stroke-width": 2 }, G);
      txt(G, "carga CC", 830, yl + 126, { size: 14 });
      const tDes = tr(`M900,${yl + 80} V${yl + 100} M900,${yl + 140} V${yl + 152} M900,${yl + 176} V${yl + 190}`);
      let z = `M900,${yl + 100}`; for (let k = 0; k < 6; k++) z += ` l${k % 2 ? -8 : 8},6.7`; pth(G, z, { w: 2.4 });
      const bDes = line(G, 900, yl + 152, 912, yl + 176, { w: 3 });
      el("circle", { cx: 900, cy: yl + 152, r: 3, fill: C.ink }, G); el("circle", { cx: 900, cy: yl + 176, r: 3, fill: C.ink }, G);
      line(G, 888, yl + 190, 912, yl + 190, { w: 2.6 });
      txt(G, "descarga (NF)", 918, yl + 130, { anchor: "start", size: 14 });
      // fonte auxiliar
      el("rect", { x: 60, y: 340, width: 240, height: 54, rx: 8, fill: "rgba(46,156,107,0.08)", stroke: C.green, "stroke-width": 2 }, G);
      txt(G, "fonte auxiliar (antes de K0)", 180, 362, { size: 14, color: "#1f6e4b", weight: 600 });
      txt(G, "placa, drivers, ventilador", 180, 382, { size: 13, color: C.grey });
      // PWM
      const pwmB = txt(G, "", 800, yl + 64, { size: 13, weight: 600 }), pwmI = txt(G, "", 1015, yl + 64, { size: 13, weight: 600 });
      // emergência
      const botao = el("circle", { cx: 1430, cy: yl, r: 38, fill: C.red, stroke: "#7a0a1c", "stroke-width": 3 }, G);
      el("circle", { cx: 1430, cy: yl, r: 18, fill: "#e8505f" }, G);
      txt(G, "emergência", 1430, yl + 64, { size: 15, color: C.red, weight: 600 });
      const lEm = pth(G, `M1430,${yl - 38} V96 H250 V${yl - 40}`, { color: C.red, w: 2, dash: "6 5", op: 0.25 });
      txt(G, "abre K0 e bloqueia o PWM", 840, 88, { size: 13, color: C.red, italic: true });

      // ---------- painéis de baixo ----------
      const PASSOS = [["Desligado", "variac em zero; K0, K2, K3 abertos; PWM bloqueado"],
        ["Pré-carga", "K0 (variac em zero), K2; o variac sobe: V_{cc} ≈ 300 V"],
        ["M1: boost", "braço 1 liga; V_{cc} sobe a 400 V; carga CC"],
        ["M3: inversor", "K3 com PWM bloqueado; depois o PWM dos braços 2–4"],
        ["Emergência", "K0 abre, PWM bloqueado, descarga fecha"]];
      txt(G, "Sequência", 40, 470, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      const linhasP = PASSOS.map((q, i) => {
        const y = 510 + i * 52;
        const c = el("circle", { cx: 56, cy: y - 6, r: 14, fill: C.paper, stroke: C.grey, "stroke-width": 2 }, G);
        const n = txt(G, String(i + 1), 56, y - 1, { size: 14, weight: 600, color: C.grey });
        const a = txt(G, q[0], 82, y - 6, { anchor: "start", size: 17, weight: 600, color: C.grey });
        const b = txt(G, q[1], 82, y + 14, { anchor: "start", size: 13, color: C.grey });
        return { c, n, a, b };
      });
      // grandezas
      txt(G, "Grandezas", 620, 470, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      const medidor = (y, rot, max, marcas, cor) => {
        txt(G, rot, 620, y - 14, { anchor: "start", size: 15, color: C.grey });
        el("rect", { x: 620, y, width: 420, height: 18, rx: 9, fill: "#ECE7DC" }, G);
        const f = el("rect", { x: 620, y, width: 0, height: 18, rx: 9, fill: cor }, G);
        marcas.forEach(([v, r]) => { const x = 620 + (420 * v) / max; line(G, x, y - 4, x, y + 22, { color: C.ink, w: 1.4 });
          txt(G, r, x, y + 38, { size: 12, color: C.grey }); });
        const val = txt(G, "", 1040, y - 14, { anchor: "end", size: 17, weight: 600 });
        return { f, val, max };
      };
      const mV = medidor(520, "tensão do barramento", 450, [[300, "300"], [400, "400 V"]], CC);
      const mK = medidor(610, "variac (tensão de linha)", 220, [[220, "220 V"]], CA);
      const sIL = txt(G, "", 620, 700, { anchor: "start", size: 15 }), sIF = txt(G, "", 620, 726, { anchor: "start", size: 15 });
      // intertravamentos
      txt(G, "Intertravamentos", 1110, 470, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      const INT = ["K0 só fecha com o variac em zero", "K3 só fecha com o PWM bloqueado", "emergência abre K0 e bloqueia o PWM",
        "descarga NF: fecha sem energia", "sobretensão ou DR tipo B abrem K0"];
      const linhasI = INT.map((s2, i) => { const y = 510 + i * 46;
        const r = el("rect", { x: 1100, y: y - 24, width: 460, height: 36, rx: 8, fill: "rgba(46,156,107,0)", stroke: "none" }, G);
        const tx = txt(G, s2, 1114, y, { anchor: "start", size: 15, color: C.grey }); return { r, tx }; });

      // ---------- estado em função do passo e do tempo no passo ----------
      const sm = (a, b, x) => { const u = Math.min(1, Math.max(0, (x - a) / (b - a))); return u * u * (3 - 2 * u); };
      function estado(p, t) {
        const e = { k0: false, k2: false, k3: false, des: true, k: 0, v: 0, bst: false, inv: false, em: false, ativo: -1 };
        if (p === 0) return e;
        if (p === 1) { e.des = t < 0.4; e.k0 = t > 1.0; e.k2 = t > 1.8; e.k = sm(2.4, 6.4, t); e.v = 300 * sm(2.6, 7.2, t);
          e.ativo = t > 0.8 && t < 2.2 ? 0 : -1; return e; }
        Object.assign(e, { k0: true, k2: true, des: false, k: 1 });
        if (p === 2) { e.bst = t > 0.6; e.v = 300 + 100 * sm(0.8, 3.0, t); return e; }
        if (p === 3) { e.bst = true; e.v = 400; e.k3 = t > 1.0; e.inv = t > 2.4; e.ativo = t > 0.6 && t < 2.2 ? 1 : -1; return e; }
        // emergência
        Object.assign(e, { k0: false, bst: false, inv: false, em: true, k3: true, des: t > 0.5, v: 400 * Math.exp(-Math.max(0, t - 0.5) / 1.3),
          k: 1 - sm(4.5, 6.5, t), ativo: t < 2.5 ? 2 : t < 4.5 ? 3 : 0 });
        return e;
      }
      let passo = -1, tIni = 0;
      const t0 = performance.now();
      const quadro = (agora) => {
        const tg = (agora - t0) / 1000;
        const forc = /[?&]passo=(\d)/.exec(location.search);   // só para teste: ?passo=N
        const vis = forc ? +forc[1] : svg.querySelectorAll(".fragment.visible").length;
        if (vis !== passo) { passo = vis; tIni = tg; }
        const e = estado(passo, tg - tIni);
        K0(e.k0); K2(e.k2); K3(e.k3);
        bDes.setAttribute("x2", e.des ? 900 : 912);
        // energização
        const vOn = e.v > 15, caIn = true, caVar = e.k0, caOut = e.k0 && e.k > 0.02, caRet = caOut && e.k2;
        const carregando = passo === 1 && e.v > 1 && e.v < 299;
        const fluxo = { rede: (carregando || (passo >= 2 && passo <= 3)) && e.k0, cc: e.bst && vOn, inv: e.inv && e.k3, des: e.des && vOn };
        const pinta = (o, on, cor, flui) => { o.b.setAttribute("stroke", on ? cor : OFF); o.f.setAttribute("opacity", flui ? 0.9 : 0);
          o.f.setAttribute("stroke-dashoffset", String(-tg * 40)); };
        pinta(tRede, caIn, CA, fluxo.rede); pinta(tAux, true, CA, true);
        pinta(t1, caVar, CA, fluxo.rede); pinta(t2, caOut, CA, fluxo.rede); pinta(t3, caRet, CA, fluxo.rede);
        pinta(t5, vOn, CC, fluxo.rede || carregando); pinta(t6, vOn, CC, fluxo.inv);
        pinta(t7, vOn && e.inv, CC, fluxo.inv); pinta(t8, e.inv && e.k3, CA, fluxo.inv);
        pinta(tCC, vOn && (passo === 2 || passo === 3), CC, e.bst && (passo === 2 || passo === 3));
        pinta(tDes, vOn && e.des, CC, fluxo.des);
        bar.setAttribute("stroke", vOn ? CC : OFF); bar.setAttribute("opacity", 0.35 + 0.65 * Math.min(1, e.v / 400));
        rich(tVar, Math.round(100 * e.k) + " %");
        rich(pwmB, e.bst ? "PWM ligado" : "PWM bloqueado"); pwmB.setAttribute("fill", e.bst ? C.green : C.grey);
        rich(pwmI, e.inv ? "PWM ligado" : "PWM bloqueado"); pwmI.setAttribute("fill", e.inv ? C.green : C.grey);
        botao.setAttribute("stroke-width", e.em ? 9 : 3); botao.setAttribute("stroke", e.em ? "#f3b2ba" : "#7a0a1c");
        lEm.setAttribute("opacity", e.em ? 1 : 0.25);
        // painéis
        linhasP.forEach((l, i) => { const at = i === Math.min(passo, 4), feito = i < passo && passo !== 4;
          l.c.setAttribute("fill", at ? (i === 4 ? C.red : C.amber) : feito ? "#d9eadf" : C.paper);
          l.c.setAttribute("stroke", at ? (i === 4 ? C.red : C.amber) : feito ? C.green : C.grey);
          l.n.setAttribute("fill", at ? "#fff" : feito ? C.green : C.grey);
          l.a.setAttribute("fill", at ? C.ink : C.grey); l.b.setAttribute("fill", at ? C.ink : C.grey); });
        mV.f.setAttribute("width", (420 * e.v) / mV.max); rich(mV.val, "V_{cc} ≈ " + Math.round(e.v) + " V");
        mK.f.setAttribute("width", (420 * 220 * e.k) / mK.max); rich(mK.val, Math.round(220 * e.k) + " V");
        rich(sIL, "boost: " + (e.bst ? "malha de tensão e de corrente i_L ativas" : "parado"));
        rich(sIF, "inversor: " + (e.inv ? "correntes de fase controladas (dq)" : e.k3 ? "K3 fechado, PWM bloqueado" : "parado"));
        linhasI.forEach((l, i) => { const on = i === e.ativo;
          l.r.setAttribute("fill", on ? (i === 2 ? "rgba(200,16,46,0.10)" : "rgba(46,156,107,0.14)") : "rgba(0,0,0,0)");
          l.tx.setAttribute("fill", on ? C.ink : C.grey); l.tx.setAttribute("font-weight", on ? 600 : 400); });
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Malhas do boost: corrente (interna) e tensão em V² (externa)
    // =================================================================
    malhaBoost(svg) {
      svg.setAttribute("viewBox", "0 60 1600 740");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const G2 = el("g", { class: "fragment fade-in", "data-fragment-index": 2 }, svg);
      const blk = (p, x, y, w, h, l1, l2, o = {}) => { el("rect", { x, y, width: w, height: h, rx: 10, fill: o.fill || "rgba(46,156,107,0.10)",
          stroke: o.cor || C.green, "stroke-width": 2.4 }, p);
        txt(p, l1, x + w / 2, y + h / 2 + (l2 ? -4 : 6), { family: SERIF, size: 18, weight: 600, color: o.tc || "#1f6e4b" });
        if (l2) txt(p, l2, x + w / 2, y + h / 2 + 18, { size: 13, color: C.grey }); };
      const soma = (p, x, y, sinais) => { el("circle", { cx: x, cy: y, r: 14, fill: C.paper, stroke: C.ink, "stroke-width": 2 }, p);
        line(p, x - 6, y, x + 6, y, { w: 1.8 }); line(p, x, y - 6, x, y + 6, { w: 1.8 });
        if (sinais) txt(p, "−", x - 14, y + 30, { size: 18 }); };
      const seta = (p, pts, cor = C.ink) => { pth(p, "M" + pts.map((q) => q.join(",")).join(" L"), { color: cor, w: 2.2 });
        const [a, b] = pts.slice(-2), dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
        pth(p, `M${b[0]},${b[1]} l${-dx * 11 - dy * 5},${-dy * 11 - dx * 5} l${dy * 10},${dx * 10} z`, { fill: cor, color: cor, w: 1 }); };
      const y = 210;
      // ---------- passo 0: malha interna ----------
      el("rect", { x: 430, y: 112, width: 760, height: 210, rx: 14, fill: "none", stroke: C.green, "stroke-width": 1.8, "stroke-dasharray": "7 6" }, G0);
      txt(G0, "malha interna: corrente i_L (rápida, ≈ 1 kHz)", 445, 312, { anchor: "start", size: 15, color: "#1f6e4b", weight: 600 });
      txt(G0, "i_L*", 440, y - 10, { anchor: "start", size: 17, family: SERIF, italic: true });
      soma(G0, 500, y, true); seta(G0, [[465, y], [486, y]]);
      blk(G0, 535, y - 32, 130, 64, "PI", "de corrente"); seta(G0, [[514, y], [533, y]]);
      soma(G0, 710, y); seta(G0, [[665, y], [696, y]]);
      blk(G0, 650, 128, 120, 46, "1 − v_{ret}/V_{cc}", "", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G0, [[710, 174], [710, 196]]);
      txt(G0, "feedforward", 780, 156, { anchor: "start", size: 13, color: C.grey, italic: true });
      txt(G0, "d", 752, y - 8, { size: 17, family: SERIF, italic: true }); seta(G0, [[724, y], [790, y]]);
      blk(G0, 790, y - 32, 120, 64, "PWM", "braço 1", { fill: "rgba(210,122,34,0.10)", cor: C.amber, tc: "#8a4a0f" });
      seta(G0, [[910, y], [950, y]]);
      blk(G0, 950, y - 40, 190, 80, "Boost", "L_b, C, carga CC", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G0, [[1140, y - 14], [1260, y - 14]]); txt(G0, "i_L", 1170, y - 22, { size: 17, family: SERIF, italic: true });
      pth(G0, `M1160,${y - 14} V290 H500 V${y + 16}`, { color: C.ink, w: 2.2 }); seta(G0, [[500, 290], [500, y + 16]]);
      // equações
      txt(G0, "A planta", 40, 420, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G0, "L_b di_L/dt = v_{ret} − (1 − d) V_{cc}", 40, 462, { anchor: "start", size: 19, family: SERIF });
      txt(G0, "com o feedforward, o PI só corrige o erro de i_L:", 40, 496, { anchor: "start", size: 15, color: C.grey });
      txt(G0, "a planta vista é ≈ 1/(s L_b)", 40, 518, { anchor: "start", size: 15, color: C.grey });
      // ---------- passo 1: malha externa ----------
      el("rect", { x: 30, y: 92, width: 1240, height: 248, rx: 16, fill: "none", stroke: C.navy, "stroke-width": 1.8, "stroke-dasharray": "7 6" }, G1);
      txt(G1, "malha externa: tensão do barramento (lenta, ≈ 10–20 Hz)", 45, 84, { anchor: "start", size: 15, color: C.navy, weight: 600 });
      txt(G1, "V_{cc}*", 45, y - 10, { anchor: "start", size: 17, family: SERIF, italic: true });
      soma(G1, 110, y, true); seta(G1, [[78, y], [96, y]]);
      blk(G1, 145, y - 32, 130, 64, "PI", "de tensão (em V²)", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G1, [[124, y], [143, y]]); seta(G1, [[275, y], [310, y]]);
      txt(G1, "P*", 292, y - 10, { size: 16, family: SERIF, italic: true });
      blk(G1, 310, y - 26, 90, 52, "÷ v_{ret}", "", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G1, [[400, y], [432, y]]);
      seta(G1, [[1140, y + 14], [1230, y + 14]]); txt(G1, "V_{cc}", 1200, y + 38, { size: 17, family: SERIF, italic: true });
      pth(G1, `M1215,${y + 14} V328 H110 V${y + 16}`, { color: C.navy, w: 2.2 }); seta(G1, [[110, 328], [110, y + 16]], C.navy);
      txt(G1, "Por que V²", 40, 580, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G1, "d(½ C V_{cc}²)/dt ≈ v_{ret} i_L − p_{carga}", 40, 622, { anchor: "start", size: 19, family: SERIF });
      txt(G1, "em energia, a planta é um integrador linear;", 40, 656, { anchor: "start", size: 15, color: C.grey });
      txt(G1, "a banda fica bem abaixo da malha interna e dos 360 Hz", 40, 678, { anchor: "start", size: 15, color: C.grey });
      txt(G1, "do retificador (que a malha não deve tentar corrigir)", 40, 700, { anchor: "start", size: 15, color: C.grey });
      // ---------- passo 2: degrau de carga ----------
      const P = { x: 820, w: 700 }, yV = 540, kV = 7, yI = 760, kI = 15, TL = 10;
      txt(G2, "Degrau de carga CC: 1 kW → 2,5 kW → 1 kW", 780, 420, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G2, "ilustrativo; escala ≈ 0,2 s na janela", 780, 444, { anchor: "start", size: 13, color: C.grey });
      line(G2, P.x, yV, P.x + P.w, yV, { color: C.rule, w: 1.2, dash: "4 5" });
      txt(G2, "400 V", P.x - 8, yV + 5, { anchor: "end", size: 13, color: C.grey });
      for (const [v, r] of [[3.4, "3,4 A"], [8.4, "8,4 A"]]) { line(G2, P.x, yI - v * kI, P.x + P.w, yI - v * kI, { color: C.rule, w: 1.2, dash: "4 5" });
        txt(G2, r, P.x - 8, yI - v * kI + 5, { anchor: "end", size: 13, color: C.grey }); }
      line(G2, P.x, yI, P.x + P.w, yI, { color: C.grey, w: 1.3 });
      txt(G2, "V_{cc}", P.x + P.w + 8, yV - 20, { anchor: "start", size: 16, color: C.red, family: SERIF, italic: true });
      txt(G2, "i_L", P.x + P.w + 8, yI - 8.4 * kI + 5, { anchor: "start", size: 16, color: C.amber, family: SERIF, italic: true });
      const pV = pth(G2, "", { color: C.red, w: 3 }), pI = pth(G2, "", { color: C.amber, w: 3 });
      const z = 0.7, wn = 7, wd = wn * Math.sqrt(1 - z * z);
      const resp = (t) => t <= 0 ? 0 : 1 - Math.exp(-z * wn * t) * (Math.cos(wd * t) + (z / Math.sqrt(1 - z * z)) * Math.sin(wd * t));
      const imp = (t) => t <= 0 ? 0 : Math.exp(-z * wn * t) * Math.sin(wd * t);
      const sinal = (t) => { const tl = ((t % TL) + TL) % TL;
        const a = tl - 2, b = tl - 7;
        return { v: 400 - 14 * imp(a) + 14 * imp(b), i: 3.4 + 5 * resp(a) - 5 * resp(b) }; };
      const t0 = performance.now();
      const quadro = (agora) => {
        const t = (agora - t0) / 1000; let dv = "", di = "";
        for (let n = 0; n <= 300; n++) { const tt = t - TL + (n / 300) * TL, sg = sinal(tt), x = (P.x + (n / 300) * P.w).toFixed(1);
          dv += (n ? "L" : "M") + x + "," + (yV - (sg.v - 400) * kV).toFixed(1);
          di += (n ? "L" : "M") + x + "," + (yI - sg.i * kI).toFixed(1); }
        pV.setAttribute("d", dv); pI.setAttribute("d", di);
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Malha de corrente do inversor: PI em dq e preditivo (FCS-MPC no plano αβ)
    // =================================================================
    malhaInversor(svg) {
      svg.setAttribute("viewBox", "0 60 1600 740");
      const G0 = el("g", {}, svg);
      const G1 = el("g", { class: "fragment fade-in", "data-fragment-index": 1 }, svg);
      const blk = (p, x, y, w, h, l1, l2, o = {}) => { el("rect", { x, y, width: w, height: h, rx: 10, fill: o.fill || "rgba(46,156,107,0.10)",
          stroke: o.cor || C.green, "stroke-width": 2.4 }, p);
        txt(p, l1, x + w / 2, y + h / 2 + (l2 ? -4 : 6), { family: SERIF, size: 17, weight: 600, color: o.tc || "#1f6e4b" });
        if (l2) txt(p, l2, x + w / 2, y + h / 2 + 18, { size: 13, color: C.grey }); };
      const soma = (p, x, y) => { el("circle", { cx: x, cy: y, r: 14, fill: C.paper, stroke: C.ink, "stroke-width": 2 }, p);
        line(p, x - 6, y, x + 6, y, { w: 1.8 }); line(p, x, y - 6, x, y + 6, { w: 1.8 }); };
      const seta = (p, pts, cor = C.ink) => { pth(p, "M" + pts.map((q) => q.join(",")).join(" L"), { color: cor, w: 2.2 });
        const [a, b] = pts.slice(-2), dx = Math.sign(b[0] - a[0]), dy = Math.sign(b[1] - a[1]);
        pth(p, `M${b[0]},${b[1]} l${-dx * 11 - dy * 5},${-dy * 11 - dx * 5} l${dy * 10},${dx * 10} z`, { fill: cor, color: cor, w: 1 }); };
      // ---------- passo 0: PI em dq ----------
      const yd = 150, yq = 270;
      txt(G0, "i_d*", 40, yd + 6, { anchor: "start", size: 17, family: SERIF, italic: true });
      txt(G0, "i_q* = 0", 40, yq + 6, { anchor: "start", size: 17, family: SERIF, italic: true });
      for (const yy of [yd, yq]) { soma(G0, 150, yy); seta(G0, [[112, yy], [136, yy]]); blk(G0, 190, yy - 30, 120, 60, "PI", "");
        seta(G0, [[164, yy], [188, yy]]); soma(G0, 380, yy); seta(G0, [[310, yy], [366, yy]]); seta(G0, [[394, yy], [460, yy]]); }
      txt(G0, "−", 136, yd + 32, { size: 18 }); txt(G0, "−", 136, yq + 32, { size: 18 });
      blk(G0, 330, 192, 100, 36, "ωL", "", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      txt(G0, "desacoplamento", 322, 215, { anchor: "end", size: 12, color: C.grey });
      seta(G0, [[380, 192], [380, yd + 14]], C.navy); seta(G0, [[380, 228], [380, yq - 14]], C.navy);
      txt(G0, "v_d*", 430, yd - 8, { size: 15, family: SERIF, italic: true }); txt(G0, "v_q*", 430, yq - 8, { size: 15, family: SERIF, italic: true });
      blk(G0, 460, yd - 30, 130, yq - yd + 60, "dq → abc", "θ", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G0, [[590, 210], [630, 210]]);
      blk(G0, 630, 170, 130, 80, "SVPWM", "modulador", { fill: "rgba(210,122,34,0.10)", cor: C.amber, tc: "#8a4a0f" });
      seta(G0, [[760, 210], [800, 210]]);
      blk(G0, 800, 160, 200, 100, "Inversor", "braços 2–4 + L_f + RL", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      seta(G0, [[1000, 210], [1060, 210]]); txt(G0, "i_{abc}", 1030, 200, { size: 16, family: SERIF, italic: true });
      blk(G0, 1060, 300, 130, 54, "abc → dq", "θ", { fill: "rgba(27,54,93,0.06)", cor: C.navy, tc: C.navy });
      pth(G0, "M1060,210 H1125 V300", { w: 2.2 }); seta(G0, [[1125, 280], [1125, 300]]);
      pth(G0, `M1060,327 H150 V${yq + 14}`, { w: 2.2 }); seta(G0, [[150, 327], [150, yq + 14]]);
      pth(G0, `M1060,340 H100 V${yd + 40} H150 V${yd + 14}`, { w: 2.2 }); seta(G0, [[150, yd + 40], [150, yd + 14]]);
      txt(G0, "θ = ωt gerado na placa (sem rede, sem PLL)", 1210, 333, { anchor: "start", size: 13, color: C.grey });
      txt(G0, "Sintonia do PI", 40, 420, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G0, "planta por eixo: L di/dt = v − R i (após desacoplar)", 40, 456, { anchor: "start", size: 15, color: C.grey });
      txt(G0, "K_p = L ω_c,  K_i = R ω_c", 40, 494, { anchor: "start", size: 21, family: SERIF });
      txt(G0, "o zero do PI cancela o polo R/L: malha fechada", 40, 528, { anchor: "start", size: 15, color: C.grey });
      txt(G0, "de 1ª ordem, com banda ω_c", 40, 550, { anchor: "start", size: 15, color: C.grey });
      txt(G0, "ω_c ≈ 1000 rad/s (τ ≈ 1 ms): K_p ≈ 21 V/A,", 40, 584, { anchor: "start", size: 15 });
      txt(G0, "K_i ≈ 2·10⁴ V/(A·s), com L = 21,3 mH e R = 20 Ω", 40, 606, { anchor: "start", size: 15 });
      txt(G0, "frequência fixa (20 kHz); limite: atraso do PWM", 40, 640, { anchor: "start", size: 15, color: C.grey });

      // ---------- passo 1: preditivo ----------
      el("rect", { x: 175, y: 105, width: 600, height: 290, rx: 14, fill: "rgba(210,122,34,0.05)", stroke: C.amber, "stroke-width": 2.2, "stroke-dasharray": "8 6" }, G1);
      txt(G1, "preditivo: o FCS-MPC substitui PI + modulador", 190, 385, { anchor: "start", size: 14, color: "#8a4a0f", weight: 600 });
      txt(G1, "Alternativa preditiva (FCS-MPC)", 560, 455, { anchor: "start", family: SERIF, size: 22, color: C.navy, weight: 600 });
      txt(G1, "o mesmo laço, sem PI e sem modulador: o controlador escolhe o vetor de tensão", 560, 480, { anchor: "start", size: 14, color: C.grey });
      const passos = ["mede i(k) e prevê i(k+1) com o vetor já aplicado",
        "prevê i(k+2) para cada um dos 7 vetores distintos do inversor",
        "aplica o vetor de menor custo J; repete a cada amostra T_s"];
      passos.forEach((s2, n) => { const y = 528 + n * 44;
        el("circle", { cx: 576, cy: y - 6, r: 14, fill: C.amber }, G1);
        txt(G1, String(n + 1), 576, y, { size: 15, color: "#fff", weight: 700 });
        txt(G1, s2, 600, y, { anchor: "start", size: 16 }); });
      el("rect", { x: 1110, y: 500, width: 450, height: 100, rx: 10, fill: "rgba(27,54,93,0.05)", stroke: C.navy, "stroke-width": 1.6 }, G1);
      txt(G1, "i(k+1) = (1 − R T_s/L) i(k) + (T_s/L) v_j", 1335, 538, { size: 18, family: SERIF });
      txt(G1, "J_j = |i*(k+2) − i_j(k+2)|²", 1335, 576, { size: 18, family: SERIF });
      const cmp = [["PI + modulador", C.green, ["frequência fixa, espectro conhecido", "sintonia simples, robusto a erro de modelo"]],
        ["FCS-MPC", C.amber, ["resposta mais rápida; restrições no custo", "frequência variável; depende do modelo"]]];
      cmp.forEach(([tt, cor, ls], n) => { const x = 560 + n * 500;
        txt(G1, tt, x, 670, { anchor: "start", size: 17, weight: 700, color: cor === C.green ? "#1f6e4b" : "#8a4a0f" });
        ls.forEach((l, m) => txt(G1, "· " + l, x, 698 + m * 24, { anchor: "start", size: 15, color: C.grey })); });
      txt(G1, "variante com modulador (MPC contínuo): frequência fixa, custo de cálculo maior", 560, 765, { anchor: "start", size: 13, color: C.grey, italic: true });
    },

    // =================================================================
    // Estrutura física: perspectiva 3D (gira sozinha; arraste para girar)
    // =================================================================
    estrutura3d(svg) {
      svg.setAttribute("viewBox", "0 40 1600 780");
      const cena = el("g", {}, svg), rot = el("g", {}, svg);
      const leg = el("g", {}, svg);
      legendaEstrutura(leg, 1185, 92, false);
      if (!/[?&]psi=/.test(location.search)) txt(svg, "arraste a figura para girar", 1160, 800, { anchor: "start", size: 13, color: C.grey, italic: true });
      const S = 3.15, O = [585, 425], CEN = [132, 95, 40];
      let psi = -0.45, auto = true, ultimo = 0, xIni = 0, psiIni = 0;
      svg.addEventListener("pointerdown", (ev) => { auto = false; xIni = ev.clientX; psiIni = psi; svg.setPointerCapture(ev.pointerId); ultimo = performance.now(); });
      svg.addEventListener("pointermove", (ev) => { if (!svg.hasPointerCapture(ev.pointerId)) return;
        psi = Math.max(-1.3, Math.min(1.3, psiIni + (ev.clientX - xIni) / 300)); ultimo = performance.now(); });
      svg.addEventListener("pointerup", (ev) => { svg.releasePointerCapture(ev.pointerId); });
      const t0 = performance.now(); let tAuto = 0;
      const R = renderer(cena, MODELO, (b) => true);
      const quadro = (agora) => {
        if (!auto && agora - ultimo > 6000) { auto = true; tAuto = Math.asin(Math.max(-1, Math.min(1, (psi + 0.1) / 0.6))) * 30 / (2 * Math.PI) - (agora - t0) / 1000; }
        if (auto) psi = -0.1 + 0.6 * Math.sin((2 * Math.PI * ((agora - t0) / 1000 + tAuto)) / 30);
        const fz = /[?&]psi=(-?[\d.]+)/.exec(location.search);   // só para teste: ?psi=ângulo
        if (fz) psi = +fz[1];
        R({ psi, phi: 0.4, S, O, CEN, badges: true });
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },

    // =================================================================
    // Estrutura física: vistas frontal, lateral e superior, cotadas
    // =================================================================
    estruturaVistas(svg) {
      svg.setAttribute("viewBox", "0 40 1600 780");
      const S = 2.85, movel = (b) => !b.car;
      const vista = (nome, cam, O, CEN) => { const g = el("g", {}, svg);
        const R = renderer(g, MODELO, movel); const P = R(Object.assign({ S, O, CEN, badges: true, oculto: true }, cam));
        return { g, P }; };
      // frontal: origem (x=0, y=0) em (90, 748)
      const F = vista("frontal", { psi: 0, phi: 0 }, [90, 748], [0, 0, 0]);
      const L = vista("lateral", { psi: Math.PI / 2, phi: 0 }, [700, 748], [0, 0, 0]);
      const T = vista("superior", { psi: 0, phi: Math.PI / 2 }, [1010, 335], [0, 0, 0]);
      const tit = (s2, x, y) => txt(svg, s2, x, y, { anchor: "start", family: SERIF, size: 20, color: C.navy, weight: 600 });
      tit("Vista frontal", 90, 150); tit("Vista lateral (direita)", 700, 150); tit("Vista superior", 1010, 84);
      // zonas na vista frontal
      const zf = (x0, x1, s2) => { const a = F.P([x0, 192, 80]), b = F.P([x1, 192, 80]);
        txt(svg, s2, (a[0] + b[0]) / 2, a[1] - 26, { size: 14, color: C.grey, weight: 600 }); };
      zf(0, 130, "zona de potência"); zf(130, 180, "zona de sinal");
      // folga de ventilação do inversor
      for (const [y0, y1] of [[110, 120], [161.2, 171.2]]) { const a = F.P([50, y1, 60]), b = F.P([70.6, y0, 60]);
        el("rect", { x: a[0], y: a[1], width: b[0] - a[0], height: b[1] - a[1], fill: "rgba(210,122,34,0.12)", stroke: C.amber, "stroke-width": 1, "stroke-dasharray": "3 3" }, svg); }
      { const a = F.P([60.3, 173, 60]); txt(svg, "folga ≥ 10 cm", a[0], a[1] - 4, { size: 11, color: "#8a4a0f", halo: true }); }
      // cotas
      cota(svg, F.P([0, 0, 0]), F.P([180, 0, 0]), [0, 34], "1,80 m");
      cota(svg, F.P([0, 0, 0]), F.P([0, 90, 0]), [-40, 0], "0,90 m");
      cota(svg, F.P([0, 90, 0]), F.P([0, 190, 0]), [-40, 0], "1,00 m");
      cota(svg, F.P([0, 190, 0]), F.P([130, 190, 0]), [0, -10], "");
      cota(svg, L.P([0, 0, 0]), L.P([0, 0, 80]), [0, 34], "0,80 m");
      cota(svg, L.P([0, 180, 62]), L.P([0, 180, 80]), [0, -26], "≈ 18 cm");
      cota(svg, L.P([0, 90, 0]), L.P([0, 90, 55]), [0, -140], "área livre ≈ 0,55 m");
      cota(svg, T.P([0, 0, 0]), T.P([180, 0, 0]), [0, 30], "1,80 m");
      cota(svg, T.P([180, 0, 0]), T.P([180, 0, 80]), [36, 0], "0,80 m");
      { const a = T.P([90, 0, 0]); txt(svg, "frente (operador)", a[0], a[1] + 74, { size: 13, color: C.grey, italic: true }); }
      legendaEstrutura(svg, 1010, 470, true);
    },

    // =================================================================
    // Comissionamento incremental: cronograma + blocos por etapa
    // =================================================================
    comissionamento(svg) {
      svg.setAttribute("viewBox", "0 60 1600 740");
      for (let i = 1; i <= 5; i++) el("g", { class: "fragment", "data-fragment-index": i }, svg);
      const G = el("g", {}, svg);
      // ---------- cronograma ----------
      const X0 = 330, DX = 205, Y0 = 118, DY = 33;
      for (let m = 1; m <= 6; m++) { txt(G, "mês " + m, X0 + (m - 0.5) * DX, Y0 - 12, { size: 14, color: C.grey });
        line(G, X0 + (m - 1) * DX, Y0 - 4, X0 + (m - 1) * DX, Y0 + 8 * DY, { color: C.rule, w: 1 }); }
      line(G, X0 + 6 * DX, Y0 - 4, X0 + 6 * DX, Y0 + 8 * DY, { color: C.rule, w: 1 });
      const LIN = [["Aquisição e cotação", 1, 3, -1], ["Simulação da etapa 1", 1, 3, -1], ["E0 · estrutura, quadro, aterramento", 2, 3, 0],
        ["E1 · variac, retificador, descarga", 3, 3, 1], ["E2 · boost com carga CC", 4, 4, 2], ["E3 · inversor em malha aberta", 4, 5, 3],
        ["E4 · controle de corrente", 5, 6, 4], ["E5 · dados e roteiros", 6, 6, 5]];
      const barras = LIN.map(([nome, a, b, e], n) => { const y = Y0 + n * DY;
        const tx = txt(G, nome, X0 - 14, y + 21, { anchor: "end", size: 15, color: C.grey });
        const r = el("rect", { x: X0 + (a - 1) * DX + 6, y: y + 6, width: (b - a + 1) * DX - 12, height: DY - 12, rx: 6, fill: "#D8D2C6" }, G);
        return { e, r, tx }; });
      // ---------- blocos ----------
      const yb = 470, BL = {};
      const bloco = (k, x, y, w, h, l1, l2) => { const r = el("rect", { x, y, width: w, height: h, rx: 10, "stroke-width": 2.4 }, G);
        const t1 = txt(G, l1, x + w / 2, y + h / 2 + (l2 ? -3 : 6), { family: SERIF, size: 18, weight: 600 });
        const t2 = l2 ? txt(G, l2, x + w / 2, y + h / 2 + 18, { size: 13 }) : null; BL[k] = { r, t1, t2 }; };
      const est = el("rect", { x: 20, y: 400, width: 1560, height: 262, rx: 16, fill: "none", "stroke-width": 2, "stroke-dasharray": "8 6" }, G);
      const estT = txt(G, "estrutura, aterramento e emergência", 36, 422, { anchor: "start", size: 14, weight: 600 });
      const cad = [["q1", "Quadro Q1", "K0, DR, DPS"], ["var", "Variac", "0–220 V"], ["ret", "Retificador", "+ descarga"], ["bst", "Boost", "braço 1 + L_b"],
        ["bar", "Barramento", "até 400 V"], ["inv", "Inversor", "braços 2, 3, 4"], ["rl", "Carga RL", "+ L_f"]];
      const W = 170, GAP = 47;
      cad.forEach(([k, a, b], n) => bloco(k, 40 + n * (W + GAP), yb - 40, W, 80, a, b));
      const lig = []; for (let n = 0; n < cad.length - 1; n++) { const x = 40 + n * (W + GAP) + W;
        lig.push([cad[n][0], cad[n + 1][0], line(G, x, yb, x + GAP, yb, { w: 3 })]); }
      bloco("cc", 40 + 4 * (W + GAP), 580, W, 60, "Carga CC", "");
      lig.push(["bar", "cc", line(G, 40 + 4 * (W + GAP) + W / 2, yb + 40, 40 + 4 * (W + GAP) + W / 2, 580, { w: 3 })]);
      bloco("pl", 40 + 3 * (W + GAP) - 170, 580, 340, 60, "Placa de controle", "PWM e medidas do boost e do inversor");
      // ---------- quadro de texto ----------
      const yt = 690;
      const tE = txt(G, "", 40, yt, { anchor: "start", family: SERIF, size: 26, weight: 600, color: C.navy });
      const tC = txt(G, "", 40, yt + 36, { anchor: "start", size: 18 });
      const tR = txt(G, "", 40, yt + 68, { anchor: "start", size: 15, color: C.grey, italic: true });
      const ETAPAS = [
        { at: ["q1"], tit: "E0 · estrutura, quadro, aterramento, intertravamentos", cr: "Critério: emergência e intertravamentos testados sem potência", est: 1 },
        { at: ["var", "ret", "bar"], tit: "E1 · variac, retificador e descarga", cr: "Critério: barramento passivo (≈ 300 V) energizado e descarregado conforme o roteiro" },
        { at: ["bst", "bar", "cc", "pl"], tit: "E2 · boost com carga CC", cr: "Critério: malhas de corrente e de tensão; barramento em 400 V com degraus de carga" },
        { at: ["inv", "rl", "pl", "bar"], tit: "E3 · inversor em malha aberta, carga RL, barramento passivo", cr: "Critério: formas de onda, tempo morto e proteções conferidos" },
        { at: ["inv", "rl", "pl", "bst", "bar"], tit: "E4 · controle de corrente do inversor", cr: "Critério: seguimento de referência e resposta a degraus, em tensão reduzida e nominal" },
        { at: ["q1", "var", "ret", "bst", "bar", "inv", "rl", "cc", "pl"], tit: "E5 · registro de dados e roteiros", cr: "Critério: ensaios reproduzíveis com dados registrados; roteiros de laboratório", est: 1 }];
      const ATV = "#2E9C6B", OK = C.navy, NAO = "#B9B2A6";
      let passo = -1;
      const pinta = (p) => {
        const e = ETAPAS[p], feitos = new Set(); ETAPAS.slice(0, p).forEach((q) => q.at.forEach((k) => feitos.add(k)));
        for (const [k, B] of Object.entries(BL)) { const a = e.at.includes(k), f = feitos.has(k);
          B.r.setAttribute("fill", a ? "rgba(46,156,107,0.16)" : f ? "rgba(27,54,93,0.07)" : "rgba(0,0,0,0.02)");
          B.r.setAttribute("stroke", a ? ATV : f ? OK : NAO); B.r.setAttribute("stroke-dasharray", a || f ? "" : "6 5");
          B.t1.setAttribute("fill", a ? "#1f6e4b" : f ? OK : NAO); if (B.t2) B.t2.setAttribute("fill", a || f ? C.grey : NAO); }
        lig.forEach(([a, b, l]) => { const on = e.at.includes(a) && e.at.includes(b);
          l.setAttribute("stroke", on ? ATV : NAO); });
        const eA = p === 0 || p === 5; est.setAttribute("stroke", eA ? ATV : OK); estT.setAttribute("fill", eA ? "#1f6e4b" : OK);
        barras.forEach((b) => { const a = b.e === p, f = b.e >= 0 && b.e < p;
          b.r.setAttribute("fill", a ? ATV : f ? "#8FA3BF" : b.e < 0 ? "#C9B79C" : "#D8D2C6");
          b.tx.setAttribute("fill", a ? "#1f6e4b" : C.grey); b.tx.setAttribute("font-weight", a ? 700 : 400); });
        rich(tE, e.tit); rich(tC, e.cr);
        rich(tR, "Cada etapa vira roteiro de laboratório e tema de IC, TCC ou dissertação; a tensão sobe pelo variac antes do valor nominal.");
      };
      const quadro = () => {
        const forc = /[?&]passo=(\d)/.exec(location.search);
        const vis = forc ? +forc[1] : svg.querySelectorAll(".fragment.visible").length;
        if (vis !== passo) { passo = Math.min(5, vis); pinta(passo); }
        requestAnimationFrame(quadro);
      };
      requestAnimationFrame(quadro);
    },
  };

  const construir = () => {
    let n = 0;
    document.querySelectorAll("[data-bancada]:not(.built)").forEach((host) => {
      const f = DIAGRAMAS[host.dataset.bancada];
      if (!f) return;
      host.classList.add("built");
      f(el("svg", { role: "img", "aria-label": host.dataset.bancada }, host), host);
      n++;
    });
    return n;
  };
  construir();
  window.addEventListener("load", () => {
    if (construir() && window.Reveal && Reveal.isReady && Reveal.isReady()) Reveal.sync();
  });
})();

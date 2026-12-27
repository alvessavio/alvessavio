const tema = () => { const q = document.documentElement.dataset.theme; if (q) document.body.dataset.theme = q; };
tema(); new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
const calmo = matchMedia("(prefers-reduced-motion: reduce)");
const TAU = Math.PI * 2, RAD = Math.PI / 180;
const virg = (v, n) => v.toFixed(n).replace(".", ",");
const semente = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const misto = (a, b, t) => a + (b - a) * t;
const segue = (a, b, dt, tau) => (calmo.matches ? b : a + (b - a) * (1 - Math.exp(-dt / tau)));

// Laço que só roda com a figura na tela; um quadro parado com movimento reduzido.
function palco(el, W, H, quadro) {
  const cv = el.querySelector("canvas"), g = cv.getContext("2d");
  let vis = false, id = 0, ant = 0, cores = {};
  const lerCores = () => { const s = getComputedStyle(el); for (const c of ["agua", "agua-forte", "po", "grao", "grao-topo", "grao-linha", "umido", "umido-topo"]) cores[c] = s.getPropertyValue("--" + c).trim(); };
  const mede = () => { const r = Math.min(2, devicePixelRatio || 1) * (cv.clientWidth || W) / W; cv.width = Math.round(W * r); cv.height = Math.round(H * r); g.setTransform(cv.width / W, 0, 0, cv.height / H, 0, 0); lerCores(); };
  const pinta = (dt) => { g.clearRect(0, 0, W, H); g.globalAlpha = 1; quadro(g, dt, cores); };
  const passo = (t) => { id = 0; const dt = ant ? Math.min((t - ant) / 1000, 1 / 30) : 1 / 60; ant = t; pinta(dt); if (vis && !calmo.matches) id = requestAnimationFrame(passo); };
  const acorda = () => { if (!id && vis) { ant = 0; id = requestAnimationFrame(passo); } };
  new ResizeObserver(() => { mede(); pinta(0); }).observe(cv);
  new IntersectionObserver((e) => { vis = e[e.length - 1].isIntersecting; acorda(); }, { rootMargin: "80px" }).observe(el);
  calmo.addEventListener("change", acorda);
  // acompanha o tema escolhido no visualizador
  new MutationObserver(() => { lerCores(); pinta(0); }).observe(document.body, { attributes: true, attributeFilter: ["data-theme"] });
  mede();
  return acorda;
}

// ------------------------------------------------------------------ Fig. 1
{
  const { P, W, H, N, TIP, E, MAN, BOTAO, TINA, NUCLEO, TELA } = FIG1;
  const el = document.querySelector("#fig-bico"), svg = (q) => el.querySelector(q), leitura = el.closest(".iso-plate").querySelector("[data-readout]");
  const cam = cameraOf(P), proj = (x, y, z) => [P.origin[0] + (x * cam.sinA - y * cam.cosA) * cam.k, P.origin[1] + ((x * cam.cosA + y * cam.sinA) * cam.sinE - z * cam.cosE) * cam.k];
  const U = cam.k, rnd = semente(7);
  let p = BICO.pRef, alvo = p, passeio = true, relogio = 0, ocioso = 0, t = 0;
  const SM = (q) => sauter(q, BICO.d) * 1e6, S0 = SM(BICO.pRef);
  // traçadores dentro do bico: u em 0..1 percorre bore, ranhuras, câmara, cone e orifício
  const tr = Array.from({ length: 190 }, () => ({ u: rnd(), th: rnd() * 360, q: rnd(), k: Math.floor(rnd() * 6) }));
  const trecho = [[0, 108, 56], [0.42, 56, 54], [0.47, 54, 40], [0.62, 40, 22], [0.84, 22, 7], [0.95, 7, 0], [1, 0, 0]];
  const pos = (a) => {
    let i = 0; while (i < 5 && a.u >= trecho[i + 1][0]) i++;
    const f = (a.u - trecho[i][0]) / (trecho[i + 1][0] - trecho[i][0]), s = misto(trecho[i][1], trecho[i][2], f);
    const canal = a.k * 60 + 12 + NUCLEO.larg / 2 + (a.q - 0.5) * 7;
    if (i === 0) return [9.4 + a.q * 2, a.th, s, i];
    if (i === 1) { let d = ((canal - a.th + 540) % 360) - 180; return [misto(9.4 + a.q * 2, 17.8, f), a.th + d * f, s, i]; }
    if (i === 2) return [18.2, canal + NUCLEO.giro * f, s, i];
    // giro acelera quando o raio encolhe (momento angular conservado)
    const base = canal + NUCLEO.giro;
    if (i === 3) return [misto(14.2, 13.6, f) - a.q * 1.6, base + 250 * f, s, i];
    if (i === 4) { const r = misto(13.6, 3.6, f); return [r - a.q * (r / 9), base + 250 + 250 * (13.6 / 10) * f / (1 - f * (1 - 3.6 / 13.6)), s, i]; }
    return [3.5, base + 250 + 1285 + 700 * f, s, i];
  };
  const TAN = Math.tan(36 * RAD), r0 = 3.6 * E;
  // depois do orifício não há mais força centrípeta: cada filete segue em reta, tangente
  const jato = (th, d) => { const c = Math.cos(th), s = Math.sin(th), w = d * TAN; return [N[0] + r0 * c - w * s, N[1] + r0 * s + w * c, TIP - d]; };
  const gotas = [];
  let fila = 0;
  const aneis = [];
  const agulha = svg("[data-agulha]"), ponteiro = svg("[data-ponteiro]");
  const vs = [...el.querySelectorAll("[data-gota]")].map((n) => ({ c: n.firstChild, f: +n.dataset.gota, x: +n.dataset.cx, y: +n.dataset.cy, a: rnd() * 6 }));
  const mostra = () => {
    const D = SM(p), fi = (225 - 270 * p / MAN.max) * RAD, m = (R, a) => proj(MAN.x + R * Math.cos(a), MAN.y + 0.2, MAN.z + R * Math.sin(a));
    agulha.setAttribute("d", pathOf([m(-4, fi), m(MAN.r - 5, fi)]));
    const g = (p / BICO.pMax) * 5.2, X = BOTAO.x + 1 + BOTAO.l, b = (R) => proj(X, BOTAO.y + R * Math.cos(g), BOTAO.z + R * Math.sin(g));
    ponteiro.setAttribute("d", pathOf([b(0), b(BOTAO.r - 2.6)]));
    for (const v of vs) { v.c.setAttribute("r", (v.f * D / TELA.umPorUn / 2).toFixed(2)); v.c.setAttribute("cx", (v.x + Math.sin(t * 0.5 + v.a) * 1.1).toFixed(2)); v.c.setAttribute("cy", (v.y + Math.cos(t * 0.4 + v.a) * 1.1).toFixed(2)); }
    const txt = `${virg(p, 1)} bar · ${virg(litrosMin(vazao(p, BICO.d)), 1)} L/min · gota ≈ ${Math.round(D)} µm`;
    if (leitura.textContent !== txt) leitura.textContent = txt;
    el.setAttribute("aria-valuenow", p.toFixed(1)); el.setAttribute("aria-valuetext", txt);
  };
  const quadro = (g, dt, C) => {
    t += dt; ocioso += dt;
    if (!passeio && ocioso > 9 && !calmo.matches) { passeio = true; relogio = Math.asin(Math.max(-1, Math.min(1, (p - 7.5) / 4.5))) / 0.42; }
    if (passeio && !calmo.matches) { relogio += dt; alvo = 7.5 + 4.5 * Math.sin(relogio * 0.42); }
    p = segue(p, alvo, dt, 0.25);
    const vel = Math.sqrt(p / BICO.pRef), D = SM(p) / S0;
    mostra();
    g.lineCap = "round";
    // filme: abre em cone e rompe mais cedo com mais pressão
    const Lb = 25 * (BICO.pRef / p) ** 0.4, dur = (d) => 1 - (d / Lb) ** 2 * 0.75;
    const borda = (th) => Lb * (1 + 0.1 * Math.sin(th * 5 + t * 9) + 0.07 * Math.sin(th * 11 - t * 13));
    const anel = (d) => Array.from({ length: 49 }, (_, i) => { const th = (i / 48) * TAU, q = jato(th, typeof d === "function" ? d(th) : d); return proj(...q); });
    for (let i = 0; i < 8; i++) {
      const a = anel(i * Lb / 8), b = i === 7 ? anel(borda) : anel((i + 1) * Lb / 8);
      g.fillStyle = C.agua; g.globalAlpha = 0.17 * dur(i * Lb / 8);
      g.beginPath(); for (let j = 0; j < 48; j++) { g.moveTo(...a[j]); g.lineTo(...a[j + 1]); g.lineTo(...b[j + 1]); g.lineTo(...b[j]); g.closePath(); } g.fill();
    }
    g.strokeStyle = C["agua-forte"]; g.lineWidth = 0.7;
    for (let i = 0; i < 4; i++) { const d = ((t * 0.9 * vel + i / 4) % 1) * Lb; g.globalAlpha = 0.5 * dur(d) * Math.min(1, d / 5); g.beginPath(); anel(d).forEach((q, j) => (j ? g.lineTo(...q) : g.moveTo(...q))); g.stroke(); }
    g.globalAlpha = 0.75; g.beginPath(); anel(borda).forEach((q, j) => (j ? g.lineTo(...q) : g.moveTo(...q))); g.stroke();
    // gotas
    const G0 = 70, simula = (dd) => {
      fila += dd * 330 * vel / D ** 1.2;
      while (fila > 1) { fila--; const th = rnd() * TAU; gotas.push({ th, d: borda(th), v: G0 * vel * (0.85 + rnd() * 0.3), f: Math.exp((rnd() + rnd() + rnd() - 1.5) * 0.75), j: (rnd() - 0.5) * 0.16 }); }
      for (let i = gotas.length; i--;) { const q = gotas[i]; q.d += q.v * dd; if (q.d > TIP - TINA.z - 2.4) { if (rnd() < 0.3) aneis.push({ q: jato(q.th, q.d), j: q.j, d: q.d, a: 0 }); gotas.splice(i, 1); } }
    };
    if (calmo.matches) { gotas.length = 0; for (let i = 0; i < 60; i++) simula(1 / 60); aneis.splice(0, Math.max(0, aneis.length - 12)); aneis.forEach((q, i) => { q.a = i / 14; }); } else simula(dt);
    const lugar = (th, d, j) => { const q = jato(th, d), k = j * (d - 15); return [q[0] - k * Math.sin(th), q[1] + k * Math.cos(th), q[2]]; };
    g.fillStyle = C["agua-forte"];
    gotas.sort((a, b) => a.d - b.d);
    for (const q of gotas) { const c = proj(...lugar(q.th, q.d, q.j)); g.globalAlpha = 0.8; g.beginPath(); g.arc(c[0], c[1], Math.max(0.45, 1.05 * U * 0.75 * D * q.f), 0, TAU); g.fill(); }
    g.lineWidth = 0.6;
    for (let i = aneis.length; i--;) { const a = aneis[i]; a.a += dt / 0.5; if (a.a >= 1) { aneis.splice(i, 1); continue; } const c = proj(a.q[0], a.q[1], TINA.z + 2.2); g.globalAlpha = 0.45 * (1 - a.a); g.beginPath(); g.ellipse(c[0], c[1], 1 + 6 * a.a, 0.5 + 3 * a.a, 0, 0, TAU); g.stroke(); }
    // traçadores
    g.strokeStyle = C["agua-forte"];
    for (const a of tr) {
      const ant = a.u; a.u += dt * vel * 0.2; if (a.u >= 1) { a.u -= 1; a.th = rnd() * 360; continue; }
      const q = pos(a), th = q[1] * RAD, frente = Math.cos(th - Math.PI / 4);
      if (q[3] <= 1 && frente < 0.15) continue;
      if (q[3] === 2 && frente < 0.1) continue;
      // o disco do núcleo encobre o que está logo abaixo dele
      if (q[3] >= 3) { const h = q[0] * Math.sin(th - Math.PI / 4), R = NUCLEO.r; if (q[0] * frente * cam.sinE - q[2] * cam.cosE < Math.sqrt(R * R - h * h) * cam.sinE - NUCLEO.z0 * cam.cosE + 0.6) continue; }
      const u0 = Math.max(0, a.u - (q[3] >= 4 ? 0.005 : 0.013));
      g.globalAlpha = (frente > 0 ? 0.95 : 0.35) * Math.min(1, a.u * 12);
      g.lineWidth = 1.15; g.beginPath();
      for (let i = 0; i <= 4; i++) { const w = pos({ ...a, u: misto(u0, a.u, i / 4) }), h = w[1] * RAD, c = proj(N[0] + w[0] * E * Math.cos(h), N[1] + w[0] * E * Math.sin(h), TIP + w[2] * E); i ? g.lineTo(...c) : g.moveTo(...c); }
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  const acorda = palco(el, W, H, quadro);
  const poe = (v) => { passeio = false; ocioso = 0; alvo = Math.max(BICO.pMin, Math.min(BICO.pMax, v)); acorda(); };
  let arr = null;
  el.addEventListener("pointerdown", (e) => { arr = { x: e.clientX, p: alvo }; el.setPointerCapture(e.pointerId); poe(p); });
  el.addEventListener("pointermove", (e) => { if (arr) poe(arr.p + ((e.clientX - arr.x) / el.clientWidth) * 16); });
  for (const n of ["pointerup", "pointercancel"]) el.addEventListener(n, () => { arr = null; });
  el.addEventListener("keydown", (e) => { const d = { ArrowRight: 0.5, ArrowUp: 0.5, ArrowLeft: -0.5, ArrowDown: -0.5, PageUp: 2, PageDown: -2 }[e.key]; if (d) { e.preventDefault(); poe(alvo + d); } else if (e.key === "Home") { e.preventDefault(); poe(BICO.pMin); } else if (e.key === "End") { e.preventDefault(); poe(BICO.pMax); } });
}

// ------------------------------------------------------------------ Fig. 2
{
  const { P, W, H, BAR1, BAR2, PA } = FIG2;
  const el = document.querySelector("#fig-transf"), placa = el.closest(".iso-plate"), leitura = placa.querySelector("[data-readout]");
  const cam = cameraOf(P), U = cam.k, proj = (x, y, z) => [P.origin[0] + (x * cam.sinA - y * cam.cosA) * U, P.origin[1] + ((x * cam.cosA + y * cam.sinA) * cam.sinE - z * cam.cosE) * U];
  const fundo = (x, y, z) => (x * cam.cosA + y * cam.sinA) * cam.cosE + z * cam.sinE;
  const rnd = semente(23), LENTO = 0.3, MUDA = trajetoriaDe();
  function trajetoriaDe() { return Array.from({ length: 11 }, (_, h) => trajetoria(h)); }
  const DUR = Math.max(...MUDA.map((m) => m.pts.length)) * MUDA[0].dt;
  const graos = Array.from({ length: 1050 }, (_, i) => {
    const y = (rnd() + rnd() - 1) * 15.5, topo = 9.5 * (1 - (y / 17.5) ** 2);
    return { y, h: Math.floor(rnd() * (topo + 0.99)), t: ((i + rnd()) / 1050) * DUR, r: 1.5 + rnd() * rnd() * 2.6, giro: rnd() * TAU, w: (rnd() - 0.5) * 7, m: 0, forma: Array.from({ length: 6 }, (_, j) => [(j + (rnd() - 0.5) * 0.5) / 6 * TAU, 0.8 + rnd() * 0.35]) };
  });
  const po = [], jt = [], est = { u: 0, n: 0 };
  let modo = { umectacao: 0, nevoa: 0 }, manual = 0, relogio = 0, passeio = true, t = 0, fila = 0, f1 = 0, f2 = 0, rot = 0;
  const raio = el.querySelector("[data-raio]"), botoes = [...document.querySelectorAll("[data-modo]")], valv = [...el.querySelectorAll("[data-valvula]")];
  const MODOS = { seco: [0, 0], umectacao: [1, 0], nevoa: [0, 1], ambos: [1, 1] };
  const TXT = { seco: "bicos fechados · pó livre", umectacao: "umectação", nevoa: "névoa", ambos: "umectação + névoa" };
  const troca = (nome) => {
    modo = { umectacao: MODOS[nome][0], nevoa: MODOS[nome][1] };
    for (const b of botoes) b.setAttribute("aria-pressed", String(b.dataset.modo === nome));
    for (const v of valv) v.toggleAttribute("data-on", !!modo[v.dataset.valvula]);
    const bs = Object.keys(BARRAS).filter((k) => modo[k]).map((k) => BARRAS[k]);
    leitura.textContent = TXT[nome] + (bs.length ? ` · água ${virg(umidade(bs), 2)} % da massa` : "");
  };
  const ORDEM = ["seco", "umectacao", "nevoa", "ambos"];
  let atual = ORDEM[0];
  const sopra = (n) => (rnd() + rnd() + rnd() - 1.5) * n;
  const nascePo = () => {
    // quatro fontes: descarga, batida no capô, colher e queda na correia
    const q = rnd(), o = q < 0.12 ? [8, 0, 158] : q < 0.32 ? [28, 0, 130] : q < 0.6 ? [40, 0, 64] : [66, 0, 50];
    po.push({ x: o[0] + sopra(8), y: sopra(24), z: o[2] + sopra(8), vx: q < 0.6 ? sopra(14) : 16 + sopra(16), vy: sopra(8), vz: 8 + sopra(14), a: 0, vida: 3.5 + rnd() * 3, f: rnd() * 6, g: 0, r: 0.5 + rnd() * 0.65 });
  };
  const anda = (dt) => {
    t += dt; rot += dt * LENTO * (GEO.v / GEO.u) / PA.r;
    est.u = segue(est.u, modo.umectacao, dt, 0.35); est.n = segue(est.n, modo.nevoa, dt, 0.35);
    for (const g of graos) {
      g.t += dt * LENTO; g.giro += g.w * dt * (g.fase && g.fase < 5 ? 1 : 0);
      if (g.t >= DUR) { g.t -= DUR; g.m = 0; }
      const m = MUDA[g.h], i = g.t / m.dt, a = Math.floor(i);
      if (a >= m.pts.length - 1) { g.fora = true; continue; }
      const A = m.pts[a], B = m.pts[a + 1]; g.fora = false; g.x = misto(A[0], B[0], i - a); g.z = misto(A[1], B[1], i - a); g.fase = A[2];
      // sobre a correia, a camada acompanha a calha
      const aba = Math.max(0, Math.abs(g.y) - 11) * 0.75;
      if (g.fase === 0) g.z += aba * Math.min(1, (GEO.HX - g.x) / 34); else if (g.fase === 5) g.z += aba * Math.max(0, Math.min(1, (g.x - 62) / 16, (GEO.xB - 4 - g.x) / 34));
      // molha ao cruzar o leque da barra 1; a mistura na queda espalha a água pela camada
      if (g.x > BAR1.x - 4 && g.x < BAR1.x + 14 && g.fase === 1 && est.u > 0.5) g.m = Math.max(g.m, 0.35 + 0.65 * (g.h / 10));
      if (g.m && g.fase > 1 && g.fase < 5) g.m = Math.min(1, g.m + dt * 0.8);
    }
    fila += dt * 120 * (1 - 0.72 * est.u); while (fila > 1) { fila--; nascePo(); }
    f1 += dt * 240 * est.u; while (f1 > 1) { f1--; const y = BAR1.ys[Math.floor(rnd() * 3)], a = sopra(0.36); jt.push({ b: 1, x: BAR1.x + 1, y, z: BAR1.z - 9, vx: 95 * (0.12 + a * 2), vy: 95 * sopra(0.95), vz: -95, a: 0, r: 0.85 + rnd() * 0.5, fim: 166 + rnd() * 5 }); }
    f2 += dt * 420 * est.n; while (f2 > 1) { f2--; const y = BAR2.ys[Math.floor(rnd() * 3)], a = sopra(0.75), v = 80; jt.push({ b: 2, x: BAR2.x - 9, y, z: BAR2.z - 3.5, vx: v * -0.93, vy: v * sopra(0.6), vz: v * (-0.2 + a), a: 0, r: 0.42 + rnd() * 0.2, vida: 0.9 + rnd() * 0.7 }); }
    for (let i = jt.length; i--;) {
      const j = jt[i]; j.a += dt;
      if (j.b === 2) { const k = Math.exp(-dt * 2.6); j.vx *= k; j.vy *= k; j.vz = j.vz * k - 5 * dt; if (Math.abs(j.y) > 20) j.vy *= -0.5; if (j.z > 84) j.vz = -Math.abs(j.vz); }
      j.x += j.vx * dt; j.y += j.vy * dt; j.z += j.vz * dt;
      if ((j.b === 1 && j.z < j.fim) || (j.b === 2 && (j.a > j.vida || j.z < 52))) jt.splice(i, 1);
    }
    for (let i = po.length; i--;) {
      const q = po[i]; q.a += dt;
      if (q.g) { q.vz -= 60 * dt; q.vx *= Math.exp(-dt * 3); q.vy *= Math.exp(-dt * 3); q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < 52) po.splice(i, 1); continue; }
      // ar arrastado pela queda sai pela boca da guia; o resto sobe pela caixa
      const dentro = q.z < 86 && q.x > 48, ax = dentro ? 30 : q.z > 86 ? -6 : 20, az = dentro ? 1 : q.x > 160 ? 9 : 5;
      const k = 1 - Math.exp(-dt * 1.4), turb = 11;
      q.vx += (ax - q.vx) * k + turb * Math.sin(q.z * 0.13 + t * 1.7 + q.f) * dt * 2; q.vz += (az - q.vz) * k + turb * Math.cos(q.x * 0.11 - t * 1.3 + q.f) * dt * 2; q.vy += -q.vy * k + turb * Math.sin(q.x * 0.09 + t + q.f * 2) * dt;
      q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      if (Math.abs(q.y) > 20 && q.x < 160) q.y = 20 * Math.sign(q.y);
      if (q.x > 50 && q.x < 158 && q.z > 84 && q.z < 92) { q.z = 84; q.vz = -4; }
      if (q.z < 51) { q.z = 51; q.vz = Math.abs(q.vz); }
      if (q.z > 196 && q.x > -44) { q.z = 196; q.vz = -2; }
      if (q.x > 30 && q.z > 95) { q.x = 30; q.vx = -5; }
      // a névoa pega o grão que passa pela zona do leque
      if (est.n > 0.05 && q.x > 62 && q.x < 106 && q.z < 86 && rnd() < 1 - Math.exp(-dt * 3.4 * est.n)) { q.g = 1; q.vz = -6; }
      if (q.a > q.vida + (q.x > 150 ? 1.5 : 0)) po.splice(i, 1);
    }
  };
  const pinta = (g, C) => {
    const vis = graos.filter((q) => !q.fora);
    for (const q of vis) q.p = fundo(q.x, q.y, q.z);
    vis.sort((a, b) => a.p - b.p);
    g.lineWidth = 0.55; g.lineJoin = "round";
    for (const q of vis) {
      const c = proj(q.x, q.y, q.z), r = q.r * U * 0.95, fim = Math.min(1, (q.x - GEO.xA) / 14, (GEO.xB - q.x) / 12);
      g.globalAlpha = Math.max(0, fim);
      const via = (e, dx, dy) => { g.beginPath(); q.forma.forEach(([a, f], j) => { const X = c[0] + dx + Math.cos(a + q.giro) * r * f * e, Y = c[1] + dy + Math.sin(a + q.giro) * r * f * e; j ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
      via(1, 0, 0); g.fillStyle = C.grao; g.fill();
      if (q.m) { g.save(); g.globalAlpha *= q.m; g.fillStyle = C.umido; g.fill(); g.restore(); }
      g.strokeStyle = C["grao-linha"]; g.stroke();
      via(0.55, -r * 0.16, -r * 0.24); g.fillStyle = C["grao-topo"]; g.fill();
      if (q.m) { g.save(); g.globalAlpha *= q.m; g.fillStyle = C["umido-topo"]; g.fill(); g.restore(); }
    }
    for (const q of po) {
      const c = proj(q.x, q.y, q.z), a = Math.min(1, q.a / 0.4) * (q.g ? 1 : Math.max(0, Math.min(1, (q.vida + (q.x > 150 ? 1.5 : 0) - q.a) / 1.2)));
      g.globalAlpha = (q.g ? 0.95 : 0.72) * a; g.fillStyle = q.g ? C["agua-forte"] : C.po;
      g.beginPath(); g.arc(c[0], c[1], (q.g ? 1.15 : q.r) * U * 0.8, 0, TAU); g.fill();
      if (q.g) { g.fillStyle = C.po; g.beginPath(); g.arc(c[0], c[1], 0.5 * U, 0, TAU); g.fill(); }
    }
    g.lineCap = "round";
    for (const j of jt) {
      const c = proj(j.x, j.y, j.z);
      if (j.b === 1) { const d = proj(j.x - j.vx * 0.045, j.y - j.vy * 0.045, Math.min(BAR1.z - 8, j.z - j.vz * 0.045)); g.globalAlpha = 0.85; g.strokeStyle = C["agua-forte"]; g.lineWidth = j.r * U; g.beginPath(); g.moveTo(...d); g.lineTo(...c); g.stroke(); }
      else { g.globalAlpha = 0.7 * Math.min(1, (j.vida - j.a) / 0.4); g.fillStyle = C["agua-forte"]; g.beginPath(); g.arc(c[0], c[1], j.r * U, 0, TAU); g.fill(); }
    }
    g.globalAlpha = 1;
    let d = ""; const Y = 21.8;
    for (let i = 0; i < 5; i++) { const a = -rot + (i * TAU) / 5, m = (R) => proj(PA.x + R * Math.cos(a), Y, PA.z + R * Math.sin(a)); d += pathOf([m(5), m(PA.r)]); }
    raio.setAttribute("d", d);
  };
  const quadro = (g, dt, C) => {
    if (calmo.matches) { if (!po.length || quadro.modo !== atual) { po.length = jt.length = 0; quadro.modo = atual; for (let i = 0; i < 420; i++) anda(1 / 60); } }
    else {
      if (passeio) { relogio += dt; if (relogio > 7) { relogio = 0; atual = ORDEM[(ORDEM.indexOf(atual) + 1) % 4]; troca(atual); } }
      else if ((manual += dt) > 25) { passeio = true; relogio = 0; }
      anda(dt);
    }
    pinta(g, C);
  };
  troca(atual);
  for (let i = 0; i < 240; i++) anda(1 / 60);
  const acorda = palco(el, W, H, quadro);
  for (const b of botoes) b.addEventListener("click", () => { passeio = false; manual = 0; atual = b.dataset.modo; troca(atual); acorda(); });
  window.__transf = (m) => { passeio = false; manual = -1e9; atual = m; troca(m); acorda(); };
}

import { k, G, oficina } from "./pecas.mjs";

export const W = 720, H = 600;
export const N = [25, 5], TIP = 66, E = 1.25; // eixo do bico, cota da saída, escala do bico
const zN = (s) => TIP + s * E;
const PL = { x: -122, y: -70, w: 266, d: 148, r: 8 };
export const MAN = { x: -38, y: 24, z: zN(122) + 21, r: 21, max: 16 };
export const TELA = { x: 102, y: -54.4, z: 60, r: 31, umPorUn: 10 };
export const BOTAO = { x: -80, y: 5, z: 25, r: 9.5, l: 10 };
export const TINA = { r: 54, z: 6 };
export const P = k.fitProjection([...k.boxCorners(PL, -16, 0), [-90, 5, MAN.z + 9], [TELA.x + 38, -56, 108]], W, H, { pad: 26, azimuth: 45 });
const o = oficina(P);
const { S, L, D, poly, disco, facetas, vis, at, tubo } = o;

// ---- corpo em corte: perfis [r, s] fechados, revolvidos de 90° a 360°
export const CAPA = [[6, 0], [17, 0], [27, 12], [27, 66], [22, 66], [22, 56], [19, 56], [19, 40], [15, 40], [15, 22], [4, 7], [4, 3]];
export const CORPO = [[12, 56], [22, 56], [22, 67], [30, 67], [30, 78], [19, 78], [19, 112], [12, 112]];
const RADS = Math.PI / 180;
const pt = (r, s, t) => [N[0] + r * E * Math.cos(t * RADS), N[1] + r * E * Math.sin(t * RADS), zN(s)];

function revolve(perfil) {
  let area = 0;
  perfil.forEach(([r, s], i) => { const [q, w] = perfil[(i + 1) % perfil.length]; area += r * w - q * s; });
  const sg = area > 0 ? 1 : -1;
  const dentro = [], fora = [], cristaD = [], cristaF = [];
  perfil.forEach(([r, s], i) => {
    const [q, w] = perfil[(i + 1) % perfil.length];
    const l = Math.hypot(q - r, w - s);
    const nr = ((w - s) / l) * sg, nz = (-(q - r) / l) * sg;
    const alvo = nr > 0.01 ? fora : dentro;
    let run = [];
    for (let t = 90; t < 360; t += 5) {
      const m = (t + 2.5) * RADS, n = [nr * Math.cos(m), nr * Math.sin(m), nz];
      if (vis(n)) { alvo.push({ pts: [pt(r, s, t), pt(q, w, t), pt(q, w, t + 5), pt(r, s, t + 5)], n }); run.push(t); }
    }
    // arestas: arcos nas duas pontas da faixa visível
    const cr = nr > 0.01 ? cristaF : cristaD;
    let seg = [];
    const fecha = () => { if (seg.length) for (const [a, b] of [[r, s], [q, w]]) cr.push(poly([...seg.map((t) => pt(a, b, t)), pt(a, b, seg[seg.length - 1] + 5)], false)); 
      if (seg.length && nr > 0.01) for (const t of [seg[0], seg[seg.length - 1] + 5]) if (t !== 90 && t !== 360) cr.push(poly([pt(r, s, t), pt(q, w, t)], false));
      seg = []; };
    for (const t of run) { if (seg.length && t !== seg[seg.length - 1] + 5) fecha(); seg.push(t); }
    fecha();
  });
  const face = (t, c) => `<path class="corte corte-${c}" d="${poly(perfil.map(([r, s]) => pt(r, s, t)))}"/>`;
  return {
    dentro: facetas(dentro, { classe: "cavidade" }) + L(cristaD.join(""), { tone: "lo" }),
    fora: facetas(fora) + L(cristaF.join(""), { tone: "hi" }),
    faces: (c) => face(90, `${c}x`) + face(0, `${c}y`),
  };
}

function agua() {
  const reg = [
    [[8.5, 59], [12, 59], [12, 108], [8.5, 108]],
    [[2.6, 39.5], [15, 39.5], [15, 22], [4, 7], [4, 3], [5.6, 0.3], [3, 0.3], [2.2, 5], [2.4, 20]],
    [[0, 55.8], [12, 55.8], [19, 55.8], [19, 54], [0, 54]],
  ];
  return reg.map((q) => [0, 90].map((t) => `<path class="agua" d="${poly(q.map(([r, s]) => pt(r, s, t)))}"/>`).join("")).join("");
}

export const NUCLEO = { r: 18.7, z0: 40, z1: 54, n: 6, giro: 38, larg: 13 };
function nucleo() {
  const F0 = G.frameOf([N[0], N[1], TIP], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  const c = NUCLEO;
  let out = S(G.disc(c.z0 * E, c.z1 * E, c.r * E, F0, P, { bevel: 0.6 }), { tone: "hi", lit: true });
  let canal = "";
  for (let i = 0; i < c.n; i++) {
    const t0 = i * 60 + 12;
    const lado = (off) => Array.from({ length: 9 }, (_, j) => [t0 + off + (c.giro * j) / 8, c.z1 + ((c.z0 - c.z1) * j) / 8]);
    const q = [...lado(0), ...lado(c.larg).reverse()].filter(([t]) => vis([Math.cos(t * RADS), Math.sin(t * RADS), 0]));
    if (q.length > 5) canal += poly(q.map(([t, s]) => pt(c.r, s, t)));
  }
  out += `<path class="canal" d="${canal}"/>`;
  out += S(k.cylinder(N[0], N[1], 5 * E, zN(c.z1), 1.6, P, 24), { tone: "hi" });
  return out;
}
function filtro() {
  const z0 = zN(58), z1 = zN(106), r = 8.3 * E;
  const F0 = G.frameOf([N[0], N[1], 0], [0, 0, 1], [1, 0, 0], [0, 1, 0]);
  let out = S(k.cylinder(N[0], N[1], r + 0.6, z0, 4, P, 32), { tone: "mid" });
  out += S(k.cylinder(N[0], N[1], r - 0.3, z0 + 4, z1 - z0 - 4, P, 32), { tone: "mid" });
  out += k.fadedSvg(G.ribsOf(F0, z0 + 4, z1, r - 0.3, 40, P, { fade: [0.05, 0.5] }), { tone: "lo" });
  out += L(Array.from({ length: Math.floor((z1 - z0 - 6) / 2.2) }, (_, i) => k.sideArc(N[0], N[1], r - 0.3, z0 + 6 + i * 2.2, P, 24)).join(""), { tone: "lo" });
  return out;
}

function bancada() {
  let out = o.base(PL, 11, 6);
  out += o.regua(-60, 66, 150);
  const et = { x: 100, y: 52, w: 34, d: 12, r: 1.4 };
  out += S(k.slabOf(et, 0, 0.8, P, 3), { tone: "mid", crease: "none" }) + L(k.planOutline(k.insetPlan(et, 1.5), 0.8, P), { tone: "faint" });
  out += L([0, 1, 2].map((i) => k.lineOnTop([105, 55 + i * 3], [129 - i * 6, 55 + i * 3], 0.8, P)).join(""), { tone: "lo", free: true });
  return out;
}
function tina() {
  const [x, y] = N, { r, z } = TINA;
  let out = S(k.cylinder(x, y, r + 5, 0, 2.4, P, 72), { tone: "lo" });
  out += S(k.cylinder(x, y, r + 3, 2.4, z + 2, P, 72, 0.8), { tone: "mid", inner: L(k.sideArc(x, y, r + 3, 5, P, 48), { tone: "faint" }) });
  out += `<path class="lamina" d="${k.ring(x, y, r, z + 2, P, 72)}"/>` + L(k.ring(x, y, r, z + 4.4, P, 72), { tone: "mid" });
  // graduação radial na borda e grelha concêntrica no fundo
  const t = k.radialTicks(x, y, r + 2.6, 72, 6, z + 4.4, [1.1, 2.2], P);
  out += L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  out += L([14, 27, 40].map((q) => k.ring(x, y, q, z + 2, P, 56)).join(""), { tone: "faint" });
  return out;
}
function visor() {
  const y = -58;
  let out = "";
  for (const x of [80, 124]) out += S(k.slabOf({ x: x - 7, y: y - 9, w: 14, d: 20, r: 2 }, 0, 3, P, 3, 0.5), { tone: "mid" }) + o.parafusos([[x, y + 7]], 3, 1.5) + S(k.slabOf({ x: x - 2.5, y: y - 2, w: 5, d: 4, r: 0.6 }, 3, 20, P, 2), { tone: "mid" });
  out += o.placa([[66, 20], [138, 20], [138, 102], [66, 102]], y - 5, y + 3, { shade: 3, inner: "" });
  const { x, z, r } = TELA;
  const m = o.parede(x, y + 3, z);
  const cont = [];
  const gotas = [[-14, -13, 1.25], [12, -15, 0.8], [15, 8, 1.4], [-8, 14, 0.95], [-23, 5, 0.65], [1, 0, 0.55], [2, 24, 0.7]];
  gotas.forEach(([a, b, f], i) => cont.push(`<g data-gota="${f}" data-cx="${a}" data-cy="${b}"><circle class="gota-v" cx="${a}" cy="${b}" r="5"/></g>`));
  for (let i = 0; i < 34; i++) { const t = i * 2.4, q = 29 * Math.sqrt((i + 0.6) / 34); cont.push(`<circle class="po-v" cx="${(q * Math.cos(t)).toFixed(1)}" cy="${(q * Math.sin(t)).toFixed(1)}" r=".5"/>`); }
  out += `<clipPath id="lente"><circle r="${r}"/></clipPath><g transform="${m}"><circle class="lente" r="${r}"/><g clip-path="url(#lente)">${cont.join("")}</g><circle class="iso-line" data-tone="hi" r="${r}"/><circle class="iso-line" data-tone="lo" r="${r + 2}"/>
  <path class="iso-line" data-tone="hi" data-free="both" d="M-5 36.4V34.4H5V36.4"/><text class="iso-face-text" x="8" y="37" font-size="4.6">100 µm</text></g>`;
  out += D([[70, y + 3, 24], [134, y + 3, 24], [70, y + 3, 98], [134, y + 3, 98]], { size: 0.6 });
  return out;
}
function alimentacao() {
  let out = "";
  // regulador (atrás), botão em x+, poste, braço
  out += S(k.slabOf({ x: -106, y: -9, w: 28, d: 28, r: 2 }, 0, 4, P, 3, 0.5), { tone: "mid" });
  out += S(k.slabOf({ x: -103, y: -6, w: 22, d: 22, r: 2.4 }, 4, 46, P, 4, 0.8), { tone: "mid", inner: L(k.sideSeam({ x: -103, y: -6, w: 22, d: 22, r: 2.4 }, 38, P, 4), { tone: "faint" }) });
  out += disco([-81, 5, BOTAO.z], [1, 0, 0], 0, 2, 6, { tone: "mid" });
  return out;
}
export function botao() {
  const { x, y, z, r, l } = BOTAO;
  const Fk = o.F([x + 1, y, z], [1, 0, 0]);
  return S(G.disc(0, l, r, Fk, P, { bevel: 0.8 }), { tone: "hi" }) + L(G.ribsOf(Fk, 1.2, l - 1.2, r, 30, P, { seams: true }), { tone: "lo" }) + L(G.circleOf(Fk, l, r - 2.4, P), { tone: "lo" }) + `<path class="iso-line" data-ponteiro data-tone="hi" data-free="both"/>`;
}
function filtroY() {
  let out = "";
  out += tubo([[-92, 16, 38], [-92, 37, 38]], 4.2);
  out += S(k.cylinder(-92, 48, 12, 0, 3, P, 36), { tone: "lo" });
  out += S(k.cylinder(-92, 48, 10, 3, 27, P, 36), { tone: "mid", inner: L([8, 25].map((z) => k.sideArc(-92, 48, 10, z, P, 28)).join(""), { tone: "faint" }) });
  out += L(k.knurl(-92, 48, 10, 8, 25, 22, P), { tone: "lo" });
  out += S(k.slabOf({ x: -103, y: 37, w: 22, d: 22, r: 5 }, 30, 15, P, 6, 0.8), { tone: "mid" });
  out += S(k.cylinder(-92, 48, 5, 45, 2.5, P, 6), { tone: "hi" });
  out += disco([-92, 59, 38], [0, 1, 0], 0, 2, 7, { tone: "mid" }) + disco([-92, 61, 38], [0, 1, 0], 0, 8, 5, { tone: "hi" });
  out += L(G.arcOf(o.F([-92, 61, 38], [0, 1, 0]), 4, 5, P), { tone: "faint" }) + L(G.circleOf(o.F([-92, 61, 38], [0, 1, 0]), 8, 3, P), { tone: "lo" });
  return out;
}
function poste() {
  const x = -46, y = 5, zb = zN(95);
  let out = S(k.slabOf({ x: x - 12, y: y - 12, w: 24, d: 24, r: 3 }, 0, 4, P, 4, 0.6), { tone: "mid" });
  out += o.parafusos([[x - 8, y - 8], [x + 8, y - 8], [x - 8, y + 8], [x + 8, y + 8]], 4, 1.6);
  out += S(k.cylinder(x, y, 7, 4, 5, P, 28, 0.5), { tone: "mid" });
  out += S(k.cylinder(x, y, 4.6, 9, zb + 14 - 9, P, 28), { tone: "mid", crease: "none", inner: L([40, 80, 120].map((z) => k.sideArc(x, y, 4.6, z, P, 16)).join(""), { tone: "faint" }) });
  out += S(k.slabOf({ x: x + 6, y: y - 4, w: N[0] - 19 * E - x - 4, d: 8, r: 1 }, zb - 4, 8, P, 3, 0.5), { tone: "mid" });
  out += S(k.slabOf({ x: x - 9, y: y - 9, w: 18, d: 18, r: 3 }, zb - 8, 16, P, 4, 0.7), { tone: "mid" });
  out += disco([x, y + 9, zb], [0, 1, 0], 0, 3, 2.4, { tone: "mid" }) + disco([x, y + 12, zb], [0, 1, 0], 0, 4, 5, { tone: "hi" }) + L(G.ribsOf(o.F([x, y + 12, zb], [0, 1, 0]), 0.4, 3.6, 5, 18, P, { seams: true }), { tone: "lo" });
  out += S(k.cylinder(x, y, 4.6, zb + 8, 6, P, 28, 0.6), { tone: "mid" });
  return out;
}
function linhaAlta() {
  const z = MAN.z, zt = zN(108);
  let out = S(k.cylinder(N[0], N[1], 24 * E, zt, 17, P, 56, 0.8), { tone: "mid", inner: L(k.sideArc(N[0], N[1], 24 * E, zt + 13, P, 40), { tone: "faint" }) });
  out += L(k.knurl(N[0], N[1], 24 * E, zt, zt + 13, 6, P, 0), { tone: "lo" });
  out += S(k.cylinder(N[0], N[1], 13, zt + 17, 3, P, 40), { tone: "mid" });
  out += tubo([[-92, 5, 50], [-92, 5, z], [N[0], 5, z], [N[0], 5, zt + 20]], 7.2, { curva: 28 });
  out += S(k.cylinder(-92, 5, 10, 50, 4, P, 32), { tone: "mid" });
  return out;
}
function manometro() {
  const { x, y, z, r, max } = MAN;
  const c = (R, fi, yy = y) => [x + R * Math.cos(fi), yy, z + R * Math.sin(fi)];
  let out = disco([x, 5 + 7.2, z], [0, 1, 0], 0, y - 9 - 12.2, 4, { tone: "mid" });
  out += disco([x, y - 9, z], [0, 1, 0], 0, 9, r, { tone: "hi", crease: "lo" }, { bevel: 0.8 });
  const Fm = o.F([x, y, z], [0, 1, 0]);
  out += L(G.circleOf(Fm, 0, r - 2.4, P), { tone: "lo" });
  let mi = "", ma = "";
  for (let v = 0; v <= max; v++) { const fi = (225 - (270 * v) / max) * RADS; const d = poly([c(r - 2.4, fi), c(r - (v % 4 ? 4.4 : 6), fi)], false); if (v % 4) mi += d; else ma += d; }
  out += L(mi, { tone: "lo" }) + L(ma, { tone: "mid" });
  out += `<g transform="${o.parede(x, y, z)}"><text class="iso-face-text" text-anchor="middle" x="0" y="12" font-size="5">bar</text></g>`;
  out += `<path class="iso-line" data-agulha data-tone="lit" data-free="both" style="stroke-width:1.3"/>` + L(G.circleOf(Fm, 0, 1.8, P), { tone: "hi" });
  return out;
}

export function figuraBico() {
  const capa = revolve(CAPA), corpo = revolve(CORPO);
  const tras = [bancada(), visor(), tina(), alimentacao(), botao(), filtroY(), poste(), capa.dentro, corpo.dentro, agua(), filtro(), nucleo()].join("");
  const rosca = [0, 90].map((t) => L(Array.from({ length: 4 }, (_, i) => poly([pt(21, 58 + i * 2.4, t), pt(23, 58.6 + i * 2.4, t)], false)).join(""), { tone: "mid" })).join("");
  const serr = L(k.knurl(N[0], N[1], 27 * E, zN(22), zN(60), 44, P, 0).split("M").filter(Boolean).map((d) => "M" + d).filter((d) => {
    const X = Number(d.slice(1).split(" ")[0]) - at([N[0], N[1], 0])[0];
    return Math.abs(X) > 27 * E * Math.SQRT1_2 * k.cameraOf(P).k + 0.6;
  }).join("") + [22, 60].map((s) => [[90, 135], [315, 360]].map(([a, b]) => poly(Array.from({ length: 10 }, (_, i) => pt(27, s, a + ((b - a) * i) / 9)), false)).join("")).join(""), { tone: "lo" });
  const frente = [capa.faces("a"), capa.fora, serr, corpo.faces("b"), corpo.fora, rosca, linhaAlta(), manometro()].join("");
  return { tras, frente };
}

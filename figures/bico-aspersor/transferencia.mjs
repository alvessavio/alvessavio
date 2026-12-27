import { k, G, oficina } from "./pecas.mjs";
import { GEO } from "./modelo.mjs";

export const W = 720, H = 540;
const PL = { x: -200, y: -50, w: 400, d: 124, r: 8 };
export const P = k.fitProjection([...k.boxCorners(PL, -16, 0), [-40, -30, 206], [46, -30, 206], [0, 46, 230]], W, H, { pad: 24, azimuth: 122 });
const o = oficina(P);
const { S, L, D, poly, disco, facetas, vis, tubo, placa, chapa } = o;
const { HX, AZ, BZ, xA, xB } = GEO;
export const PA = { x: HX, z: AZ - 13.8, r: 13 }, PB = { x: -62, z: BZ - 12.8, r: 12 }, PC = { x: xB - 4, z: BZ - 12.8, r: 12 };
export const BAR1 = { x: 0, z: 191, ys: [-13, 0, 13], dir: [0.12, -1] };
export const BAR2 = { x: 112, z: 73, ys: [-12, 0, 12], dir: [-0.93, -0.36] };
const MEIA = 22;
const caixa = (x, y, w, d, z, h, st = {}, r = 0.6, b = 0.3) => S(k.slabOf({ x, y, w, d, r }, z, h, P, 2, b), { tone: "mid", ...st });

// Correia em calha: a calha abre até ficar plana nos tambores.
function correia(x0, x1, z, planoEm, larg = 12) {
  const cal = (x) => Math.min(1, ...planoEm.map((p) => Math.abs(x - p) / 34));
  const perfil = (x) => { const s = 7 * cal(x); return [[-MEIA, z + s], [-larg, z], [larg, z], [MEIA, z + s]]; };
  const xs = []; for (let x = x0; x < x1; x += 8) xs.push(x); xs.push(x1);
  const fs = [];
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = perfil(xs[i]), b = perfil(xs[i + 1]);
    for (let j = 0; j < 3; j++) fs.push({ pts: [[xs[i], ...a[j]], [xs[i + 1], ...b[j]], [xs[i + 1], ...b[j + 1]], [xs[i], ...a[j + 1]]], n: G.unit3([0, -(a[j + 1][1] - a[j][1]), a[j + 1][0] - a[j][0]]) });
  }
  const linha = (j, dz = 0) => xs.map((x) => { const q = perfil(x)[j]; return [x, q[0], q[1] + dz]; });
  const beira = [...linha(3), ...linha(3, -1.6).reverse()];
  const ponta = [...perfil(x0).map(([y, w]) => [x0, y, w]), ...perfil(x0).map(([y, w]) => [x0, y, w - 1.6]).reverse()];
  return facetas(fs, { classe: "borracha" }) + L(poly(linha(1), false) + poly(linha(2), false), { tone: "faint" }) + L(poly(linha(0), false) + poly(perfil(x1).map(([y, w]) => [x1, y, w]), false), { tone: "mid" })
    + `<path class="lona" d="${poly(beira)}"/><path class="lona" d="${poly(ponta)}"/>`;
}
const retorno = (x0, x1, z) => `<path class="lona" d="${poly([[x0, MEIA, z], [x1, MEIA, z], [x1, MEIA, z - 1.6], [x0, MEIA, z - 1.6]])}"/>`;
function rolete(x, z, impacto) {
  // três rolos: laterais a 27°, com a mesma inclinação da calha
  const r = impacto ? 4.2 : 3.6, zc = z - 1.6 - r;
  const inc = Math.atan2(7, 10), c = Math.cos(inc), s = Math.sin(inc);
  let out = caixa(x - 1.8, -27, 3.6, 54, zc - r - 3.4, 2.4, {}, 0.4, 0.2);
  const rolo = (a, dir, l) => disco(a, dir, 0, l, r, { tone: "mid" }) + (impacto ? L([2.5, 5, 7.5].map((q) => G.arcOf(o.F(a, dir), q, r, P)).join(""), { tone: "lo" }) : "");
  out += rolo([x, -12.6, zc + 0.2], [0, -c, s], 10) + rolo([x, -11.6, zc], [0, 1, 0], 23.2) + rolo([x, 12.6, zc + 0.2], [0, c, s], 10);
  return out;
}
const tambor = (T, tone = "mid") => disco([T.x, -MEIA + 1, T.z], [0, 1, 0], 0, 2 * MEIA - 2, T.r, { tone });
const volta = (T, sinal) => chapa(Array.from({ length: 19 }, (_, i) => { const t = ((90 - i * 10) * Math.PI) / 180; return [T.x + sinal * T.r * Math.cos(t), T.z + T.r * Math.sin(t)]; }), -MEIA, MEIA, 0.9, { lado: sinal > 0 ? -1 : 1 });
function mancal(T, y, zb) {
  let out = caixa(T.x - 8, y, 16, 6, zb, 2, {}, 1);
  out += S(k.slabOf({ x: T.x - 5, y: y + 0.6, w: 10, d: 4.8, r: 1 }, zb + 2, Math.max(1, T.z - zb - 1), P, 3), { tone: "mid" });
  out += disco([T.x, y + 0.6, T.z], [0, 1, 0], 0, 5, 5, { tone: "mid" }) + disco([T.x, y + 5.6, T.z], [0, 1, 0], 0, 2.6, 2.2, { tone: "hi" });
  out += D([[T.x - 6.6, y + 3, zb + 2], [T.x + 6.6, y + 3, zb + 2]]);
  return out;
}
const longarina = (x0, x1, y, z, h) => S(k.slabOf({ x: x0, y, w: x1 - x0, d: 3, r: 0.3 }, z, h, P, 1), { tone: "mid", inner: L([1.4, h - 1.4].map((q) => k.segment([x0, y + 3, z + q], [x1, y + 3, z + q], P)).join(""), { tone: "faint" }) });
const perna = (x, y, z) => caixa(x - 5, y - 3.5, 10, 9, 0, 1.6, {}, 1) + D([[x - 3.4, y + 4, 1.6], [x + 3.4, y + 4, 1.6]]) + caixa(x - 2, y, 4, 3, 1.6, z - 1.6);

const PAREDE = [[-44, 124], [2, 108], [2, 50], [64, 50], [46, 96], [46, 200], [-44, 200]];
function paredeFundo() {
  // revestimento de desgaste em placas aparafusadas; as juntas vão de borda a borda
  const y = -28, seg = (a, b) => k.segment([a[0], y, a[1]], [b[0], y, b[1]], P);
  const j = [seg([-44, 162], [46, 162]), seg([-14, 200], [-14, 113.6]), seg([16, 200], [16, 50]), seg([2, 108], [46, 108]), seg([2, 78], [53.04, 78]), seg([40, 78], [40, 50])].join("");
  const pf = [[-38, 194], [-20, 194], [-8, 194], [10, 194], [22, 194], [40, 194], [-38, 168], [-20, 168], [-8, 168], [10, 168], [-38, 156], [-20, 156], [-8, 156], [10, 156], [-38, 129], [-20, 123], [-8, 118], [10, 113], [22, 113], [40, 113], [7, 103], [22, 103], [40, 100], [7, 83], [22, 83], [40, 83], [7, 73], [22, 73], [36, 73], [7, 55], [22, 55], [36, 55]];
  return placa(PAREDE, -31, y, { shade: 1, inner: L(j, { tone: "lo" }) }) + D(pf.map(([x, z]) => [x, y, z]), { size: 0.6 });
}
function moldura() {
  // cantoneira do lado retirado da caixa
  const barra = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [((b[1] - a[1]) / l) * 1.3, (-(b[0] - a[0]) / l) * 1.3]; return placa([[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]], 30, 32, { shade: 3 }); };
  const v = PAREDE, ordem = [[3, 4], [4, 5], [2, 3], [1, 2], [0, 1], [6, 0], [5, 6]];
  return ordem.map(([a, b]) => barra(v[a], v[b])).join("") + v.map(([x, z]) => disco([x, 32, z], [0, 1, 0], 0, 0.8, 2.1, { tone: "mid" })).join("");
}
function bico(b, y, tone = "hi") {
  const a = G.unit3([b.dir[0], 0, b.dir[1]]), q = [b.x, y, b.z];
  return disco(q, a, 1.6, 5, 2.6, { tone }) + disco(q, a, 5, 8.4, 3.2, { tone, lit: true }) + disco(q, a, 8.4, 9.6, 1.8, { tone });
}
const barra = (b, y1) => tubo([[b.x, -28, b.z], [b.x, y1, b.z]], 2, { classe: "" });

export function figuraTransferencia() {
  const t = [], f = [];
  // --- atrás
  t.push(o.base(PL, 11, 6), o.regua(-70, 64, 210));
  const et = { x: -186, y: 52, w: 46, d: 13, r: 1.4 };
  t.push(S(k.slabOf(et, 0, 0.8, P, 3), { tone: "mid", crease: "none" }), L(k.planOutline(k.insetPlan(et, 1.5), 0.8, P), { tone: "faint" }), L([0, 1, 2].map((i) => k.lineOnTop([-181, 55.5 + i * 3.2], [-146 - i * 7, 55.5 + i * 3.2], 0.8, P)).join(""), { tone: "lo", free: true }));
  // transportador B
  for (const x of [168, 92, 16, -48]) t.push(perna(x, -30, 21));
  t.push(longarina(-72, 194, -30, 21, 8));
  t.push(paredeFundo());
  t.push(mancal(PC, -31, 29), tambor(PC), volta(PC, 1));
  for (const x of [150, 70, -10]) t.push(disco([x, -25, BZ - 26 - 4.8], [0, 1, 0], 0, 50, 3, { tone: "mid" }));
  t.push(retorno(PB.x, PC.x, BZ - 24.9));
  for (const x of [164, 140, 116, 92]) t.push(rolete(x, BZ));
  for (const x of [74, 62, 50, 38, 26]) t.push(rolete(x, BZ, true));
  for (const x of [4, -20]) t.push(rolete(x, BZ));
  t.push(tambor(PB), volta(PB, -1), correia(PB.x, PC.x, BZ, [PB.x, PC.x]));
  // guia lateral (fundo), cobertura cortada e cortinas
  t.push(placa([[64, 50.5], [160, 50.5], [160, 86], [52, 86]], -24, -22, { shade: 1, inner: L(k.segment([64, -22, 55], [160, -22, 55], P) + [84, 110, 136].map((x) => k.segment([x, -22, 55], [x, -22, 86], P)).join(""), { tone: "lo" }) }));
  t.push(D([72, 78, 90, 97, 104, 116, 123, 130, 142, 148, 154].map((x) => [x, -22, 52.8]), { size: 0.55 }));
  t.push(caixa(50, -25, 112, 15, 86, 2, {}, 0.4));
  t.push(caixa(158, -22, 1.4, 44, 86, 3));
  for (let i = 0; i < 7; i++) t.push(S(k.slabOf({ x: 158, y: -21.6 + i * 6.2, w: 1, d: 5.8, r: 0.2 }, 60, 26, P, 1), { tone: "mid", className: "borracha" }));
  // capô e colher
  t.push(chapa(GEO.capo, -28, 28, 2, { lado: -1, tone: "hi" }));
  t.push(L([-9, 9].map((y) => poly(GEO.capo.map(([x, z]) => [x, y, z]), false)).join(""), { tone: "faint" }));
  t.push(D(GEO.capo.slice(1, -1).flatMap(([x, z]) => [-23, -14, -4, 4, 14, 23].map((y) => [x, y, z])), { size: 0.6 }));
  t.push(chapa([...GEO.colher].reverse(), -26, 26, 2, { lado: 1, tone: "hi" }));
  t.push(caixa(43.6, -17, 2.6, 47, 197.6, 2.6, {}, 0.2, 0));
  t.push(caixa(-46, -31, 94, 14, 200, 2.6), D([-36, -16, 4, 24, 40].map((x) => [x, -24, 202.6])));
  // transportador A
  for (const x of [-100, -172]) t.push(perna(x, -30, 138));
  t.push(longarina(xA, -8, -30, 138, 8), mancal(PA, -31, 138.2));
  // raspador primário, com braço de tensão
  t.push(tambor(PA), volta(PA, 1));
  t.push(disco([PA.x + 16, -27, PA.z - 13], [0, 1, 0], 0, 54, 1.8, { tone: "mid" }));
  t.push(placa([[PA.x + 12.6, PA.z - 5.8], [PA.x + 14, PA.z - 5], [PA.x + 17, PA.z - 11.6], [PA.x + 15.2, PA.z - 12.2]], -19, 19, { tone: "hi", shade: 3 }));
  for (const x of [-80, -150]) t.push(disco([x, -25, PA.z - 14 - 4.8], [0, 1, 0], 0, 50, 3, { tone: "mid" }));
  t.push(retorno(xA, PA.x, PA.z - PA.r - 0.1));
  for (const x of [-64, -92, -120, -148, -176]) t.push(rolete(x, AZ));
  t.push(correia(xA, PA.x, AZ, [PA.x]));
  // barras (parte dentro da caixa)
  t.push(barra(BAR2, 31), ...BAR2.ys.map((y) => bico(BAR2, y)));

  // --- na frente das partículas
  f.push(barra(BAR1, 31), ...BAR1.ys.map((y) => bico(BAR1, y)));
  f.push(`<g data-raios="b"></g>`, longarina(-72, 194, 27, 21, 8));
  for (const x of [168, 92, 16, -48]) f.push(perna(x, 27, 21));
  f.push(mancal(PC, 26, 29), mancal(PB, 26, 29));
  // guia lateral próxima, rebaixada para mostrar o interior
  f.push(placa([[66, 49.5], [160, 49.5], [160, 55], [66, 55]], 21.4, 23, { shade: 3 }));
  f.push(D([72, 84, 96, 108, 120, 132, 144, 154].map((x) => [x, 23, 52.2]), { size: 0.6 }));
  f.push(disco([PA.x, MEIA - 1, PA.z], [0, 1, 0], -0.4, 0, PA.r, { tone: "hi" }), `<path class="iso-line" data-raio data-tone="mid"/>`);
  f.push(longarina(xA, -8, 27, 138, 8), mancal(PA, 26, 146));
  for (const x of [-100, -172]) f.push(perna(x, 27, 138));
  f.push(moldura());
  // travessas que ligam a parede do fundo à moldura
  f.push(caixa(-45.4, -17, 2.6, 47, 197.6, 2.6, {}, 0.2, 0));
  // skid de água: engate, coletor, filtro e duas solenoides
  const y = 46;
  f.push(caixa(-88, y - 9, 212, 18, 0, 2.4, {}, 2, 0.5), o.parafusos([[-84, y + 5.5], [-20, y + 5.5], [84, y + 5.5], [120, y + 5.5]], 2.4, 1.4));
  f.push(caixa(-68, 30, 4, y - 28, 140, 3, {}, 0.4));
  f.push(tubo([[-78, y, 13], [112, y, 13]], 3));
  const FX = 30;
  f.push(S(k.cylinder(FX, y, 6.4, 2.4, 17, P, 30), { tone: "mid", inner: L([6, 16].map((z) => k.sideArc(FX, y, 6.4, z, P, 24)).join(""), { tone: "lo" }) }), L(k.knurl(FX, y, 6.4, 6, 16, 16, P), { tone: "lo" }), S(k.cylinder(FX, y, 7.6, 19.4, 4, P, 30, 0.4), { tone: "hi" }), S(k.cylinder(FX, y, 3, 23.4, 2, P, 6), { tone: "mid" }));
  for (const x of [112, -66]) {
    const b = x > 0 ? BAR2 : BAR1;
    f.push(S(k.slabOf({ x: x - 5.5, y: y - 5.5, w: 11, d: 11, r: 1.4 }, 2.4, 18, P, 3, 0.5), { tone: "mid" }));
    f.push(tubo(x > 0 ? [[x, y, 23], [x, y, b.z], [x, 30, b.z]] : [[x, y, 23], [x, y, 226], [b.x, y, 226], [b.x, y, b.z], [b.x, 30, b.z]], 2, { curva: 7 }));
    f.push(S(k.cylinder(x, y, 3.4, 20.4, 4, P, 6), { tone: "mid" }));
    if (x < 0) f.push(caixa(x - 3.4, y - 3.4, 6.8, 6.8, 139, 5, {}, 1.4, 0.4));
    f.push(disco([x, y + 5.5, 12], [0, 1, 0], 0, 3, 3, { tone: "mid" }), `<g data-valvula="${x > 0 ? "nevoa" : "umectacao"}">${S(k.slabOf({ x: x - 5, y: y + 8.5, w: 10, d: 8, r: 1 }, 6.4, 11, P, 3, 0.5), { tone: "hi" })}<circle class="led" cx="${o.at([x, y + 16.5, 12])[0].toFixed(1)}" cy="${o.at([x, y + 16.5, 12])[1].toFixed(1)}" r="2.4"/></g>`);
  }
  f.push(disco([-78, y, 13], [-1, 0, 0], 0, 3, 5.2, { tone: "hi" }), L(G.circleOf(o.F([-78, y, 13], [-1, 0, 0]), 3, 2.6, P), { tone: "lo" }));
  return { tras: t.join(""), frente: f.join("") };
}

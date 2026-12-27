import * as k from "../../.claude/skills/anatomy/kit/iso-kit.mjs";
import * as G from "../../.claude/skills/anatomy/kit/lathe.mjs";
import { tubePieces, tubeSvg } from "../../.claude/skills/anatomy/kit/tube.mjs";
export { k, G };
const RAD = Math.PI / 180;

export function oficina(P) {
  const V = G.viewOf(P);
  const at = (p) => k.iso(p, P);
  const S = (paths, st) => k.solidSvg(paths, st);
  const L = (d, st) => k.lineSvg(d, st);
  const D = (pts, st) => k.dotsSvg(pts.map((p) => at(p)), st);
  const poly = (pts, closed = true) => k.pathOf(pts.map(at), closed);
  const vis = (n) => G.dot3(n, V) > 1e-6;
  const F = (o, a) => G.frameAlong(o, a);
  const disco = (o, a, s0, s1, r, st = {}, opt = {}) => S(G.disc(s0, s1, r, F(o, a), P, opt), st);
  const prof = (p) => k.depthOf(p, P);

  // Facetas 3D agrupadas por tom, sem emendas visíveis.
  function facetas(lista, { classe = "", lit = false } = {}) {
    const tons = ["", "", "", "", ""];
    for (const { pts, n } of lista) if (vis(n)) tons[G.toneOf(n, P)] += poly(pts);
    return `<g class="iso-solid ${classe}" data-seamless${lit ? " data-lit" : ""}>${tons.map((d, i) => (!d ? "" : i === 4 ? `<path class="iso-top" d="${d}"/>` : `<path class="iso-shade" data-shade="${i}" d="${d}"/>`)).join("")}</g>`;
  }
  // Chapa curva: curva [x,z] extrudada em y, com espessura e.
  function chapa(curva, y0, y1, e, { tone = "mid", lit = false, lado = 1 } = {}) {
    const nor = curva.map((_, i) => {
      const a = curva[Math.max(0, i - 1)], b = curva[Math.min(curva.length - 1, i + 1)];
      const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      return [((b[1] - a[1]) / l) * lado, (-(b[0] - a[0]) / l) * lado];
    });
    const fora = curva.map((p, i) => [p[0] + nor[i][0] * e, p[1] + nor[i][1] * e]);
    const fs = [];
    for (let i = 0; i + 1 < curva.length; i++) {
      const m = [(nor[i][0] + nor[i + 1][0]) / 2, (nor[i][1] + nor[i + 1][1]) / 2];
      const q = (c) => [[c[i][0], y0, c[i][1]], [c[i + 1][0], y0, c[i + 1][1]], [c[i + 1][0], y1, c[i + 1][1]], [c[i][0], y1, c[i][1]]];
      fs.push({ pts: q(fora), n: [m[0], 0, m[1]] }, { pts: q(curva), n: [-m[0], 0, -m[1]] });
    }
    const borda = [...curva, ...[...fora].reverse()].map(([x, z]) => [x, y1, z]);
    const face = vis([-nor[0][0], 0, -nor[0][1]]) ? curva : fora;
    const fim = curva.length - 1;
    const contorno = poly([[face[0][0], y1, face[0][1]], [face[0][0], y0, face[0][1]], ...face.map(([x, z]) => [x, y0, z]), [face[fim][0], y1, face[fim][1]]], false);
    return facetas(fs, { lit }) + `<path class="iso-shade" data-shade="2" d="${poly(borda)}"/>` + L(contorno, { tone }) + L(poly(borda), { tone });
  }
  // Chapa plana no plano xz (polígono qualquer), espessura em y.
  function placa(pts, y0, y1, { tone = "mid", inner = "", shade = 2 } = {}) {
    let area = 0;
    pts.forEach(([x, z], i) => { const [u, w] = pts[(i + 1) % pts.length]; area += x * w - u * z; });
    const s = area > 0 ? 1 : -1;
    const fs = [], ar = [];
    pts.forEach(([x, z], i) => {
      const [u, w] = pts[(i + 1) % pts.length];
      const n = [(w - z) * s, 0, -(u - x) * s];
      const q = [[x, y0, z], [u, y0, w], [u, y1, w], [x, y1, z]];
      fs.push({ pts: q, n });
      if (vis(n)) ar.push(poly(q));
    });
    const f = poly(pts.map(([x, z]) => [x, y1, z]));
    return facetas(fs) + L(ar.join(""), { tone }) + `<path class="iso-shade" data-shade="${shade}" d="${f}"/>` + inner + L(f, { tone });
  }
  function tubo(rota, r, { curva = r * 2.6, tone = "mid", classe = "" } = {}) {
    const pts = rota.length > 2 ? G.fillet(rota, curva) : rota;
    return `<g class="${classe}">` + tubePieces(pts, r, P).map((p) => ({ p, d: p.depth ?? 0 })).map(({ p }) => tubeSvg(p, { tone })).join("") + "</g>";
  }
  function base(PL, h, pe, extra) {
    const out = [`<path class="iso-halo" d="${k.haloOf(PL, -h - pe, h, P)}"/>`];
    for (const [x, y] of k.corners(PL, 20).sort((a, b) => prof([...a, 0]) - prof([...b, 0]))) {
      out.push(S(k.cylinder(x, y, 7.5, -h - pe, 1.6, P, 28), { tone: "lo" }), S(k.cylinder(x, y, 5.6, -h - pe + 1.6, pe - 1.6, P, 28), { tone: "mid" }));
    }
    out.push(S(k.slabOf(PL, -h, h, P, 8, 1.6), { tone: "mid", inner: L(k.sideSeam(PL, -h * 0.55, P, 8), { tone: "faint" }) }));
    out.push(L(k.planOutline(k.insetPlan(PL, 4.5), 0, P), { tone: "lo" }));
    const sc = k.corners(PL, 11);
    out.push(L(sc.map(([x, y]) => k.ring(x, y, 2.2, 0, P, 16)).join(""), { tone: "lo" }), D(sc.map(([x, y]) => [x, y, 0])));
    return out.join("") + (extra ?? "");
  }
  function regua(x, y, w) {
    const st = { x, y, w, d: 6, r: 1 };
    const t = k.topTicks(x + 4, x + w - 4, 4, 5, y, 0.6, [2, 3.8], P);
    return S(k.slabOf(st, 0, 0.6, P, 3), { tone: "lo", crease: "none" }) + L(t.minor, { tone: "lo" }) + L(t.major, { tone: "mid" });
  }
  const parafusos = (pts, z, r = 1.7) => L(pts.map(([x, y]) => k.ring(x, y, r, z, P, 14)).join(""), { tone: "lo" }) + D(pts.map(([x, y]) => [x, y, z]), { size: 0.5 });
  // Matriz para desenhar na parede de normal +y (X = x, Y = -z).
  const parede = (x, y, z) => {
    const o = at([x, y, z]), a = at([x + 1, y, z]), b = at([x, y, z - 1]);
    const f = (v) => v.toFixed(4);
    return `matrix(${f(a[0] - o[0])} ${f(a[1] - o[1])} ${f(b[0] - o[0])} ${f(b[1] - o[1])} ${f(o[0])} ${f(o[1])})`;
  };
  return { P, V, at, S, L, D, poly, vis, F, disco, prof, facetas, chapa, placa, tubo, base, regua, parafusos, parede, RAD };
}

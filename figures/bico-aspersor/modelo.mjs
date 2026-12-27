// Modelo puro do bico. SI por dentro; a página e o build usam as mesmas funções.
export const AGUA = { rho: 998, mu: 1.0e-3, sigma: 0.0728 };
export const AR = { rho: 1.2, mu: 1.8e-5 };
export const CD = 0.4; // coeficiente de descarga típico de bico com turbilhonamento

// Vazão mássica (kg/s) por um orifício de diâmetro d (m) a p bar.
export const vazao = (p, d) => CD * (Math.PI * d * d) / 4 * Math.sqrt(2 * AGUA.rho * p * 1e5);
export const litrosMin = (kg) => (kg / AGUA.rho) * 6e4;
// Diâmetro médio de Sauter (m), correlação de Lefebvre para bicos pressurizados com turbilhonamento.
export const sauter = (p, d) =>
  2.25 * AGUA.sigma ** 0.25 * AGUA.mu ** 0.25 * vazao(p, d) ** 0.25 * (p * 1e5) ** -0.5 * AR.rho ** -0.25;

export const BICO = { d: 2.0e-3, pMin: 2, pMax: 14, pRef: 7 };
export const LINHA = { th: 600 }; // capacidade do transportador, t/h
export const BARRAS = {
  umectacao: { n: 3, d: 4.0e-3, p: 2 },
  nevoa: { n: 3, d: 1.5e-3, p: 10 },
};
export const aguaDaBarra = (b) => b.n * vazao(b.p, b.d);
// Água adicionada, % da massa de minério.
export const umidade = (barras) => (100 * barras.reduce((s, b) => s + aguaDaBarra(b), 0)) / (LINHA.th / 3.6);

// Trajetória do minério no plano xz da Fig. 2 (1 unidade = 23 mm).
export const GEO = {
  u: 0.023, v: 2.5, vb: 2.2, HX: -20, AZ: 160, BZ: 42, xA: -190, xB: 188,
  capo: [[20, 194], [27, 178], [32, 160], [35, 142], [36.5, 124], [36.5, 106], [35, 92]],
  colher: [[22, 74], [29, 66], [38, 59], [48, 54.5], [60, 52]],
};
const acha = (curva, z) => {
  for (let i = 0; i + 1 < curva.length; i++) {
    const [a, b] = [curva[i], curva[i + 1]];
    if (z <= a[1] && z >= b[1]) return a[0] + ((b[0] - a[0]) * (a[1] - z)) / (a[1] - b[1]);
  }
  return null;
};
const achaX = (curva, x) => {
  for (let i = 0; i + 1 < curva.length; i++) {
    const [a, b] = [curva[i], curva[i + 1]];
    if (x >= a[0] && x <= b[0]) return [a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]), (b[1] - a[1]) / (b[0] - a[0])];
  }
  return null;
};
// Integra um grão na camada h (unidades acima da correia): correia, voo livre, capô, queda, colher, correia B.
export function trajetoria(h, dt = 0.004) {
  const g = 9.81 / GEO.u, v = GEO.v / GEO.u, vb = GEO.vb / GEO.u;
  let x = GEO.xA, z = GEO.AZ + h, vx = v, vz = 0, fase = 0;
  const out = [];
  const prof = 1.5 + h * 0.8; // distância até a chapa: a camada de cima bate primeiro e escorre rente a ela
  for (let i = 0; i < 4000; i++) {
    out.push([x, z, fase]);
    if (fase === 0) { x += vx * dt; if (x > GEO.HX + 1) fase = 1; continue; }
    if (fase === 5) { vx += (vb - vx) * Math.min(1, dt * 14); x += vx * dt; z += (GEO.BZ + 1.5 + h - z) * Math.min(1, dt * 30); if (x > GEO.xB) break; continue; }
    vz -= g * dt; x += vx * dt; z += vz * dt;
    if (fase <= 2) {
      const lim = acha(GEO.capo, z);
      const folga = 1.5 + (10 - h) * 0.8;
      if (lim !== null && x > lim - folga) {
        if (fase === 1) { const s = Math.hypot(vx, vz); vz = -s * 0.72; }
        x = lim - folga; vx = 0; vz += g * dt * 0.35; fase = 2;
      } else if (lim === null && fase === 2) fase = 3;
    }
    if (fase === 3 || fase === 4) {
      const c = achaX(GEO.colher, x);
      if (c && z < c[0] + prof) {
        if (fase === 3) { vx = Math.hypot(vx, vz) * 0.4; fase = 4; }
        z = c[0] + prof; vx = Math.max(60, vx - 40 * dt); vz = vx * c[1];
      } else if (fase === 4 && !c && z < GEO.BZ + 1.5 + h + 2) fase = 5;
    }
    if (z < GEO.BZ + 1.5 + h) { z = GEO.BZ + 1.5 + h; fase = 5; }
  }
  return { dt, pts: out };
}

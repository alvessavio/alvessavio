import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import * as k from "../../.claude/skills/anatomy/kit/iso-kit.mjs";
import { kitScript } from "../../.claude/skills/anatomy/scripts/inline-kit.mjs";
import * as B from "./bico.mjs";
import * as T from "./transferencia.mjs";
import { BARRAS, BICO, sauter, umidade, vazao, litrosMin } from "./modelo.mjs";

const AQUI = dirname(fileURLToPath(import.meta.url));
const tema = process.argv.includes("--dark") ? "dark" : "light";
const v = (x, n = 1) => x.toFixed(n).replace(".", ",");
const um = (p, d) => Math.round(sauter(p, d) * 1e6);

const CSS = `
.iso{--agua:#7fb2e6;--agua-forte:#86bdf2;--po:#b9a586;--grao:#4a4a4a;--grao-topo:#6a6a6a;--grao-linha:#0d0d0d;--umido:#2a3644;--umido-topo:#43566b;--corte-ax:#3a3a3a;--corte-ay:#434343;--corte-bx:#2c2c2c;--corte-by:#343434;--lona:#050505;--b0:#0a0a0a;--b1:#101010;--b2:#191919;--b3:#202020}
.iso[data-theme="light"]{--agua:#5b9bdc;--agua-forte:#2b6cb8;--po:#8a6a3c;--grao:#8d8d8b;--grao-topo:#b9b9b6;--grao-linha:#4a4a4c;--umido:#56606c;--umido-topo:#7d8b9a;--corte-ax:#b9b9b6;--corte-ay:#c9c9c6;--corte-bx:#d2d2cf;--corte-by:#dfdfdc;--lona:#55555a;--b0:#a9a9a8;--b1:#b4b4b3;--b2:#bfbfbe;--b3:#c9c9c8}
.palco{position:relative;user-select:none;-webkit-user-select:none}
.palco>svg,.palco>canvas{display:block;width:100%;height:auto}
.palco>canvas,.palco>svg+canvas+svg{position:absolute;inset:0;height:100%;pointer-events:none}
#fig-bico{cursor:ew-resize;touch-action:pan-y}
.palco:focus-visible{outline:1px solid var(--anatomy-muted);outline-offset:6px}
.corte{stroke:var(--anatomy-hi);stroke-width:var(--anatomy-weight);stroke-linejoin:round}
.corte-ax{fill:var(--corte-ax)}.corte-ay{fill:var(--corte-ay)}.corte-bx{fill:var(--corte-bx)}.corte-by{fill:var(--corte-by)}
.agua,.lamina{fill:var(--agua);fill-opacity:.3;stroke:none}.lamina{fill-opacity:.16}
.canal{fill:var(--agua);fill-opacity:.5;stroke:var(--anatomy-hi);stroke-width:.6;stroke-linejoin:round}
.lente{fill:var(--anatomy-face)}
.gota-v{fill:var(--agua);fill-opacity:.35;stroke:var(--agua-forte);stroke-width:.9}
.po-v{fill:var(--po)}
.lona{fill:var(--lona);stroke:var(--anatomy-hi);stroke-width:.5;stroke-linejoin:round}
.borracha{--anatomy-shade-0:var(--b0);--anatomy-shade-1:var(--b1);--anatomy-shade-2:var(--b2);--anatomy-shade-3:var(--b3);--anatomy-top:var(--b3)}
.led{fill:var(--anatomy-paper);stroke:var(--anatomy-mid);stroke-width:.6;transition:fill .25s}
[data-on]>.led{fill:var(--agua-forte);stroke:var(--agua-forte)}
.modos{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 4px}
.modos button{font:12px/1 var(--anatomy-mono);min-height:36px;padding:0 13px;color:var(--anatomy-text);background:var(--anatomy-card);border:1px solid var(--anatomy-lo);border-radius:3px;cursor:pointer}
.modos button[aria-pressed="true"]{color:var(--anatomy-card);background:var(--anatomy-strong);border-color:var(--anatomy-strong)}
.modos button:focus-visible{outline:2px solid var(--agua-forte);outline-offset:2px}
.iso-page h1{margin:0 0 10px;color:var(--anatomy-strong);font-size:27px;line-height:1.2;font-weight:600;letter-spacing:-.015em;text-wrap:balance}
.iso-page h2{margin:52px 0 6px;color:var(--anatomy-strong);font-size:18px;font-weight:600;letter-spacing:-.01em}
.iso-page p{max-width:66ch;margin:0 0 12px;font-size:15px}
.ponto{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:baseline}
.chaves{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13.5px;margin-top:12px}
.nota{font-size:13.5px!important}
@media (max-width:560px){.iso-page{margin:32px auto 64px}.iso-plate-corner[data-corner="hint"]{bottom:20px}.iso-page h1{font-size:23px}}
`;
const palco = (id, F, fig, rotulo, attr) => {
  const st = (body, label, extra = "") => k.figureSvg({ width: F.W, height: F.H, label, body: [body] }).replace("<svg ", `<svg ${extra}`);
  return `<div class="palco" id="${id}" ${attr}>${st(fig.tras, rotulo)}<canvas width="${F.W}" height="${F.H}" aria-hidden="true"></canvas>${st(fig.frente, "", 'aria-hidden="true" ')}</div>`;
};
const chave = (cor, txt) => `<span><i class="ponto" style="background:var(--${cor})"></i>${txt}</span>`;

const f1 = k.plateHtml({
  fig: "Fig. 1", title: "Bico em corte", hint: "Arraste ou use ← →", readout: "",
  body: palco("fig-bico", B, B.figuraBico(), "Bico aspersor de cone oco cortado em um quarto, montado numa bancada. A água entra por cima, passa pelo filtro, ganha giro nas ranhuras do núcleo e sai pelo orifício como um filme cônico que se rompe em gotas sobre uma tina. Um manômetro mostra a pressão e um visor mostra as gotas ao lado de grãos de pó de 10 µm.", `tabindex="0" role="slider" aria-label="Pressão da água no bico, em bar" aria-valuemin="${BICO.pMin}" aria-valuemax="${BICO.pMax}" aria-valuenow="${BICO.pRef}"`),
});
const f2 = k.plateHtml({
  fig: "Fig. 2", title: "Transferência entre correias", hint: "Escolha os bicos abaixo", readout: "",
  body: palco("fig-transf", T, T.figuraTransferencia(), "Ponto de transferência com a lateral da caixa retirada. O minério chega pela correia de cima, sai do tambor, bate no capô, escorre pela colher e cai na correia de baixo. Uma barra de bicos molha o minério na descarga e outra lança névoa dentro da guia lateral, contra o pó que o ar arrasta para a saída.", ""),
});

const corpo = `<style>${CSS}</style>
<h1>Como um bico aspersor controla o pó no manuseio de granéis</h1>
<p>O bico transforma pressão em gotas pequenas. Em correias e chutes, essas gotas trabalham de dois jeitos: molham o minério antes que ele solte pó, ou capturam o pó que já está no ar.</p>
<h2>Dentro do bico</h2>
<p>A água passa pelo filtro e entra nas ranhuras inclinadas do núcleo, que a fazem girar. Na câmara cônica o raio diminui e o giro acelera. Ela sai pelo orifício como um filme fino em forma de cone, que se rompe em gotas. No centro do cone fica só ar: por isso o jato molha um anel, e não um disco.</p>
<p class="nota">De cima para baixo, no corte: luva de entrada, tela do filtro, núcleo com ranhuras, câmara de giro e orifício.</p>
${f1}
<div class="chaves">${chave("agua-forte", "Água")}${chave("po", "Pó de 10 µm, no visor")}</div>
<p class="nota" style="margin-top:12px">Orifício de ${v(BICO.d * 1e3)} mm. De ${BICO.pMin} para ${BICO.pMax} bar a vazão vai de ${v(litrosMin(vazao(BICO.pMin, BICO.d)))} para ${v(litrosMin(vazao(BICO.pMax, BICO.d)))} L/min e a gota média cai de cerca de ${um(BICO.pMin, BICO.d)} para ${um(BICO.pMax, BICO.d)} µm. O visor está em escala; no jato as gotas foram ampliadas e o tempo, desacelerado.</p>
<h2>Por que o tamanho da gota importa</h2>
<p>O ar desvia da gota e leva junto o pó mais leve. Quanto maior a gota, mais suave é esse desvio, e o grão fino passa ao lado sem bater. Uma gota pequena obriga o ar a uma curva fechada: o grão não acompanha, bate e gruda. Só que gota pequena demais evapora ou é levada pelo vento, e por isso a névoa funciona melhor dentro da caixa fechada.</p>
<h2>Na correia e no chute</h2>
<p>O minério em queda arrasta ar. No impacto com o capô, a colher e a correia de baixo, esse ar sai carregando o pó fino pela guia lateral. Ligue cada barra de bicos e veja onde ela age.</p>
${f2}
<div class="modos" role="group" aria-label="Bicos ligados"><button type="button" data-modo="seco">Fechados</button><button type="button" data-modo="umectacao">Umectação</button><button type="button" data-modo="nevoa">Névoa</button><button type="button" data-modo="ambos">As duas</button></div>
<div class="chaves">${chave("grao", "Minério seco")}${chave("umido", "Minério úmido")}${chave("po", "Pó")}${chave("agua-forte", "Água e pó capturado")}</div>
<p style="margin-top:18px"><strong>Umectação, na descarga.</strong> Gotas de cerca de ${um(BARRAS.umectacao.p, BARRAS.umectacao.d)} µm caem sobre o minério logo que ele deixa o tambor. A queda mistura a camada e espalha a água. Os finos grudam nos grãos maiores e menos pó se solta no impacto.</p>
<p><strong>Névoa, na guia lateral.</strong> Gotas de cerca de ${um(BARRAS.nevoa.p, BARRAS.nevoa.d)} µm são lançadas contra o ar que sai. Elas capturam o pó em suspensão, ficam pesadas e caem de volta na correia.</p>
<p><strong>Água demais vira outro problema.</strong> A umidade aumenta a coesão do material, que passa a grudar no capô e na colher e pode entupir o chute. Aqui as duas barras juntas somam ${v(umidade(Object.values(BARRAS)), 2)} % da massa transportada, para 600 t/h. O limite aceitável depende do minério e deve ser medido.</p>
<p class="nota">Ilustração didática, não uma simulação DEM ou CFD-DEM. Vazão: equação do orifício com coeficiente de descarga 0,4. Gota média: correlação de Lefebvre para bicos pressurizados com giro (diâmetro de Sauter). A quantidade de pó na Fig. 2 é qualitativa.</p>`;

const dados = `const FIG1=${JSON.stringify({ P: B.P, W: B.W, H: B.H, N: B.N, TIP: B.TIP, E: B.E, MAN: B.MAN, BOTAO: B.BOTAO, TINA: B.TINA, NUCLEO: B.NUCLEO, TELA: B.TELA })};const FIG2=${JSON.stringify({ P: T.P, W: T.W, H: T.H, BAR1: T.BAR1, BAR2: T.BAR2, PA: T.PA })};`;
const modelo = readFileSync(join(AQUI, "modelo.mjs"), "utf8").replace(/^export /gm, "");
const html = k.pageHtml({ title: "Bico aspersor em correias e chutes", theme: tema, width: 780, body: corpo, script: [kitScript(), modelo, dados, readFileSync(join(AQUI, "vivo.js"), "utf8")].join("\n") }).replace('lang="en"', 'lang="pt-BR"').replace("</title>", '</title><meta name="claude:search" content="Explicação ilustrada em português de um bico aspersor no controle de pó em granéis sólidos. Duas figuras isométricas animadas: um bico em corte, em que se arrasta para mudar a pressão e ver vazão e tamanho de gota, e um ponto de transferência entre correias com chute, em que se ligam as barras de umectação e de névoa.">');
const nome = tema === "dark" ? "bico-aspersor-dark.html" : "bico-aspersor.html";
writeFileSync(join(AQUI, nome), html);
console.log(nome, (html.length / 1024).toFixed(0) + " KB");

// Aba "Mapas": galeria dos battlemaps gerados (python -m mapa) e conferência do JSON que a IA entrega.
import { esc, icon, toast, uid, mdBlock } from "../util.js";
import { app } from "../main.js";
import { TIPOS, VARIANTES, imgMarc, ler, gravar, ouvir, celulas, guardarCelulas, desenharNevoa, marcadoresHtml, tela, camera, TELA, reveladoEm } from "../mapa-estado.js";
import { camadasSvg, atualizarTokens, tokenEm, encaixa, areaEm, faixa, CONDS, CORES, ALCANCES, tokenArte, COR_TIPO } from "../mapa-camadas.js";
import { reduzirImagem } from "../imagem.js";
import { GM, soBatalhas, achaBatalha, salvarGM, naMesaAtiva, achaAdv, TIPO_PT } from "../gm.js";
import { unidadeOn } from "./unidades.js";
import { pipsU } from "./mestre-ui.js";
import { T, dmgPT } from "../data.js";
import { painelGrupo } from "./batalha.js";
import { S, fichasDaMesa } from "../store.js";
import { FIGURAS, valido as mkValido } from "../marcadores.js";

// ferr: "ver" | "rev" (pincel que revela) | "esc" (pincel que esconde) | "marc" (põe marcador) | "apagar" (tira marcador ou área)
//       | "cam" (move a câmera do projetor) | "tok" (seleciona e arrasta tokens) | "medir" (régua) | "area" (marca área)
const ui = { idx: null, erro: "", sel: null, fase: null, grade: false, zoom: 1, texto: "", conf: null, ferr: "ver", tipo: "fogo", tam: 1, pincel: 0, salas: {},
  tokSel: null, areaF: "circ", areaQ: 3, areaCor: 0, aba2: "tokens" };
let carregando = false;

function carregar() {
  if (ui.idx || carregando) return;
  carregando = true;
  fetch("mapas/index.json?_=" + Date.now(), { cache: "no-store" })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
    .then(j => { ui.idx = j; })
    .catch(e => { ui.idx = { mapas: [] }; ui.erro = e.message; })
    .finally(() => { carregando = false; app.render(true); });
}

const achar = id => (ui.idx?.mapas || []).find(m => m.id === id);
const cmTxt = (m) => {
  const [w, h] = m.grade, cm = m.cm_por_quadrado || 2.5;
  return `${(w * cm).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} × ${(h * cm).toLocaleString("pt-BR", { maximumFractionDigits: 1 })} cm impresso (quadrado de ${cm.toLocaleString("pt-BR")} cm)`;
};

// ---------- conferência rápida do JSON colado ----------
function extrair(t) {
  const out = [];
  for (const m of t.matchAll(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/g)) {
    try { const o = JSON.parse(m[1]); if (o && o.formato === "daggerheart-mapa") out.push(o); } catch { /* ignora */ }
  }
  if (!out.length) { try { const o = JSON.parse(t); if (o && o.formato === "daggerheart-mapa") out.push(o); } catch { /* ignora */ } }
  return out;
}
function conferir(t) {
  if (!t.trim()) return { vazio: true };
  const mapas = extrair(t);
  if (!mapas.length) return { erro: 'Não achei nenhum JSON com "formato": "daggerheart-mapa". Cole a resposta inteira da IA.' };
  return {
    mapas: mapas.map(o => {
      const probs = [];
      if (!o.nome) probs.push('falta "nome"');
      if (!Array.isArray(o.grade) || o.grade.length !== 2) probs.push('"grade" precisa ser [colunas, linhas]');
      if (!o.bioma) probs.push('falta "bioma"');
      const n = k => (Array.isArray(o[k]) ? o[k].length : 0);
      return { o, probs, resumo: `${o.grade ? o.grade.join("×") : "?"} quadrados · ${o.bioma || "?"} · ${n("regioes")} regiões, ${n("linhas")} linhas, ${n("estruturas")} estruturas, ${n("objetos")} objetos · ${(o.fases || [1]).length} fase(s)` };
    }),
  };
}

// ---------- telas ----------
function lista() {
  const ms = [...(ui.idx.mapas || [])].reverse();
  if (!ms.length) return `<div class="empty"><h3>Nenhum mapa ainda</h3><p>Gere um com <code>python -m mapa gerar</code> (veja "Como gerar" abaixo). Os mapas aparecem aqui sozinhos.</p></div>`;
  const bl = ui.ligar && achaBatalha(ui.ligar);
  const aviso = bl ? `<div class="note info" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span class="grow">Escolha o mapa onde acontece <b>${esc(bl.nome || "a batalha")}</b>.</span><button class="btn sm ghost" data-act="mp-ligar-cancelar">Cancelar</button></div>` : "";
  return `${aviso}<div class="mapa-lista">${ms.map(m => `<button class="mapa-card" data-act="mp-abrir" data-id="${esc(m.id)}"><img src="${esc(m.thumb)}" alt="" loading="lazy"><span class="mc-t"><b>${esc(m.nome)}</b><small>${m.grade[0]}×${m.grade[1]} · ${m.fases.length} fase${m.fases.length > 1 ? "s" : ""}</small>${(b => b ? `<small class="mc-bat">⚔ ${esc(b.nome || "Batalha")}</small>` : "")(batalhaDoMapa(m))}</span></button>`).join("")}</div>`;
}

// Ícones da barra de ferramentas do mapa (traço, viewBox 24)
const IC = {
  ver: '<path d="M12 3v18M3 12h18M12 3 9.5 5.5M12 3l2.5 2.5M12 21l-2.5-2.5M12 21l2.5-2.5M3 12l2.5-2.5M3 12l2.5 2.5M21 12l-2.5-2.5M21 12l-2.5 2.5"/>',
  tok: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="10" r="3"/><path d="M6.8 17.6c1.3-2 3.1-3 5.2-3s3.9 1 5.2 3"/>',
  medir: '<path d="M3 17 17 3l4 4L7 21z"/><path d="m7 13 2 2M10 10l2 2M13 7l2 2"/>',
  area: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3.2 2.6"/><circle cx="12" cy="12" r="1.6"/>',
  marc: '<path d="M12 3c3 4 6.5 6.2 6.5 10.5a6.5 6.5 0 0 1-13 0c0-3 1.8-5 3-7 .8 1.8 1.9 2.8 3 3.2.4-2.3.5-4.5.5-6.7z"/>',
  rev: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  esc: '<path d="M2 12s3.8-7 10-7 10 7 10 7-3.8 7-10 7S2 12 2 12z"/><path d="M3 3l18 18"/>',
  apagar: '<path d="m15.5 3.5 5 5L10 19H5.5L3 16.5z"/><path d="m10.5 8.5 5 5M9 21h12"/>',
  cam: '<rect x="2.5" y="5.5" width="19" height="13" rx="2" stroke-dasharray="4 2.2"/><path d="M12 9.5v5M9.5 12h5"/>',
  mais: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M10.5 7.5v6M7.5 10.5h6"/>',
  menos: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5M7.5 10.5h6"/>',
  grade: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/>',
};
const ic = n => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const FERRAMENTAS = [
  ["ver", "Rolar", "Só olhar e rolar o mapa"], ["tok", "Tokens", "Tocar escolhe um token; arrastar move e mostra quanto andou"],
  ["medir", "Medir", "Segure e arraste de um token até outro; some ao soltar"], ["area", "Área", "Marca uma área: explosão, nuvem, zona perigosa"],
  ["marc", "Efeito", "Põe fogo, fumaça, sangue... no mapa"], ["rev", "Revelar", "Pinta a névoa para mostrar aos jogadores"],
  ["esc", "Ocultar", "Pinta a névoa para esconder dos jogadores"], ["apagar", "Apagar", "Toque num efeito ou área para tirar"],
];
const ZOOMS = [1, 1.6, 2.4, 3.5];
// Atalhos: tecla tocada troca a ferramenta; segurada, vale só enquanto estiver apertada. Espaço segurado = câmera do projetor.
const TECLA = { r: "ver", t: "tok", m: "medir", a: "area", e: "marc", v: "rev", o: "esc", x: "apagar", c: "cam" };
const TECLA_DE = Object.fromEntries(Object.entries(TECLA).map(([k, f]) => [f, k.toUpperCase()]));
const bola = c => `<span class="mq-cor" style="background:${c}"></span>`;

function visor(m) {
  const f = m.fases.find(x => x.id === ui.fase) || m.fases[0];
  const [cols, rows] = m.grade, e = ler(m.id), t = tela();
  const ferr = [...FERRAMENTAS, ...(t && !e.inteiro ? [["cam", "Câmera", "Toque no mapa para escolher o que o projetor mostra"]] : [])];
  const zi = ZOOMS.indexOf(ui.zoom);
  return `<div class="mq-topo"><button class="btn sm ghost" data-act="mp-voltar" title="Voltar à lista de mapas">← Mapas</button>
    <b class="mq-nome" title="${esc(m.descricao || "")}">${esc(m.nome)}</b>
    ${m.fases.length > 1 ? `<div class="mq-chips">${m.fases.map(x => `<button class="chip${x.id === f.id ? " on" : ""}" data-act="mp-fase" data-v="${esc(x.id)}">${esc(x.nome)}</button>`).join("")}</div>` : ""}
    <span class="grow"></span>${seletorEscala(m, e)}
    <a class="btn sm hope" href="projetor.html?mapa=${encodeURIComponent(m.id)}&fase=${encodeURIComponent(f.id)}${ui.grade ? "&grade=1" : ""}" target="dh-projetor" title="Abre só o mapa numa janela para arrastar ao projetor (F = tela cheia)">Abrir projetor</a></div>
  <div class="mq-wrap"><div class="mq">
    <div class="mapa-vista"><div class="mapa-img" id="mp-palco" data-ferr="${ui.ferr}" style="width:${ui.zoom * 100}%"><img src="${esc(f.imagem)}" alt="${esc(m.nome)}"><div class="marcs"></div><div class="cm-wrap"></div><canvas class="nv"></canvas>${ui.grade ? `<div class="mapa-gr" style="background-size:calc(100% / ${cols}) calc(100% / ${rows})"></div>` : ""}<div class="mtks"></div><div class="sala-dica" hidden></div><div class="cam-dica" hidden></div></div></div>
    <div class="mq-barra" role="toolbar" aria-label="Ferramentas do mapa">
      ${ferr.map(([k, n, d]) => `<button class="mq-bt${ui.ferr === k ? " on" : ""}" data-act="mp-ferr" data-v="${k}" title="${esc(d)} (${TECLA_DE[k]})" aria-pressed="${ui.ferr === k}" aria-keyshortcuts="${TECLA_DE[k]}">${ic(k)}<span>${n}</span></button>`).join("")}
      <hr><button class="mq-bt" data-act="mp-zoom" data-v="${ZOOMS[Math.min(ZOOMS.length - 1, zi + 1)]}" title="Aproximar (+ ou Ctrl+roda)" ${zi >= ZOOMS.length - 1 ? "disabled" : ""}>${ic("mais")}</button><button class="mq-bt" data-act="mp-zoom" data-v="${ZOOMS[Math.max(0, zi - 1)]}" title="Afastar (− ou Ctrl+roda)" ${zi <= 0 ? "disabled" : ""}>${ic("menos")}</button>
      <button class="mq-bt${ui.grade ? " on" : ""}" data-act="mp-grade" title="Grade, também no projetor (G)" aria-pressed="${ui.grade}">${ic("grade")}<span>Grade</span></button>
    </div>
    ${opcoes(m, e)}${painelToken(m)}
  </div>${painelBatalha(m, e, f)}</div>`;
}

// Escala do projetor sempre à vista no topo: real (2,5 cm por quadrado) ou mapa inteiro; e o atalho para calibrar.
function seletorEscala(m, e) {
  const calibrar = `projetor.html?mapa=${encodeURIComponent(m.id)}&calibrar=1`;
  if (!tela()) return `<a class="btn" href="${calibrar}" target="dh-projetor" title="Uma vez só: ajusta para cada quadrado ter 2,5 cm na mesa">Calibrar escala real</a>`;
  return `<div class="mq-escala" role="group" aria-label="Escala no projetor"><button class="${e.inteiro ? "" : "on"}" data-act="mp-inteiro" data-v="0" aria-pressed="${!e.inteiro}" title="1 quadrado = 2,5 cm na mesa">Escala real</button><button class="${e.inteiro ? "on" : ""}" data-act="mp-inteiro" data-v="1" aria-pressed="${!!e.inteiro}" title="O mapa todo encaixado na tela (fora de escala)">Mapa inteiro</button><a href="${calibrar}" target="dh-projetor" title="Refazer a calibração">Calibrar</a></div>`;
}

// Opções da ferramenta escolhida, num quadro flutuante ao lado da barra.
function opcoes(m, e) {
  const ch = (act, on, txt, v = "", extra = "") => `<button class="chip${on ? " on" : ""}" data-act="${act}"${v !== "" ? ` data-v="${esc(v)}"` : ""}${extra}>${txt}</button>`;
  let h = "", titulo = "";
  switch (ui.ferr) {
    case "tok": if (e.tok.length) return ""; titulo = "Tokens"; h = `<p class="mq-dica">Nenhum token no mapa. Traga uma batalha na aba <b>Tokens</b>, abaixo do mapa.</p>`; break;
    case "medir": titulo = "Medir distância"; h = `<p class="mq-dica">Segure o mouse e arraste de um token (ou ponto) até outro; ao soltar, a régua some. Atalho: segure <kbd>M</kbd>.</p>
      <div class="mq-faixas">${ALCANCES.map((a, i) => `<span>${bola(a.c)}${a.n} <b>${i < 4 ? "até " + a.q : "13+"}</b></span>`).join("")}</div>${e.med ? `<div class="mq-chips">${ch("mp-med-limpar", false, "Apagar régua")}</div>` : ""}`; break;
    case "area": titulo = "Marcar área"; h = `<div class="mq-chips">${ch("mp-af", ui.areaF === "circ", "Círculo", "circ")}${ch("mp-af", ui.areaF === "ret", "Retângulo", "ret")}</div>
      ${ui.areaF === "circ" ? `<div class="mq-rot">Raio</div><div class="mq-chips">${[[1, "Corpo a Corpo"], [3, "Muito Perto"], [6, "Perto"], [0, "Livre (arraste)"]].map(([q, n]) => ch("mp-aq", ui.areaQ === q, n, q)).join("")}</div>` : `<p class="mq-dica">Arraste de um canto ao outro.</p>`}
      <div class="mq-rot">Cor</div><div class="mq-chips">${CORES.slice(0, 6).map((c, i) => ch("mp-acor", ui.areaCor === i, bola(c), i, ` aria-label="cor ${i + 1}"`)).join("")}</div>
      ${e.area.length ? `<div class="mq-chips" style="margin-top:6px">${ch("mp-area-limpar", false, `Apagar todas (${e.area.length})`)}</div>` : ""}`; break;
    case "marc": titulo = "Efeitos no mapa"; h = `<div class="mq-grade">${TIPOS.map(x => `<button class="mq-ef${ui.tipo === x.t ? " on" : ""}" data-act="mp-tipo" data-v="${x.t}"><img src="${imgMarc(x.t)}" alt="" width="28" height="28"><span>${x.n}</span></button>`).join("")}</div>
      <div class="mq-rot">Tamanho</div><div class="mq-chips">${[1, 2, 3].map(t => ch("mp-tam", ui.tam === t, `${t}×${t}`, t)).join("")}</div>`; break;
    case "rev": case "esc": {
      const salas = salasDe(m);
      titulo = ui.ferr === "rev" ? "Revelar (névoa)" : "Ocultar (névoa)";
      h = `<div class="mq-rot">Pincel</div><div class="mq-chips">${[[0, "1×1"], [1, "3×3"], [2, "5×5"]].map(([r, n]) => ch("mp-pincel", ui.pincel === r, n, r)).join("")}</div>
        <div class="mq-chips" style="margin-top:6px">${ch("mp-tudo", false, "Revelar tudo", 1)}${ch("mp-tudo", false, "Esconder tudo", 0)}${ch("mp-nv", false, "Desligar névoa")}</div>
        ${salas.length ? `<div class="mq-rot">Salas (mostrar/esconder)</div><div class="mq-chips">${salas.map((s, i) => `<button class="chip" data-act="mp-sala" data-sala="${i}" data-i="${i}">${esc(s.rot)}</button>`).join("")}</div>` : ""}`;
      break;
    }
    case "apagar": titulo = "Apagar"; h = `<p class="mq-dica">Toque num efeito ou numa área para tirar.</p><div class="mq-chips">${e.marc.length ? ch("mp-limpar", false, `Todos os efeitos (${e.marc.length})`) : ""}${e.area.length ? ch("mp-area-limpar", false, `Todas as áreas (${e.area.length})`) : ""}</div>`; break;
    case "cam": titulo = "Câmera do projetor"; h = `<p class="mq-dica">Toque ou arraste no mapa: o retângulo tracejado é o que aparece na mesa.</p><div class="mq-chips">${ch("mp-centro", false, "Centralizar")}</div>`; break;
    default: return "";
  }
  return `<div class="mq-opc"><div class="mq-opc-t">${titulo}</div>${h}</div>`;
}

// Aba "Mapa" da coluna: tokens avulsos, névoa, projetor, limpeza, arquivos e atalhos.
function mapaAba(m, e, f) {
  const ch = (act, on, txt, v = "", extra = "") => `<button class="chip${on ? " on" : ""}" data-act="${act}"${v !== "" ? ` data-v="${esc(v)}"` : ""}${extra}>${txt}</button>`;
  const bs = batalhasRecentes(), cfgV = visualAdv(), nv = e.nevoa.ativa, t = tela();
  const k = t && !e.inteiro ? camera(e, m, t) : null;
  return `${m.descricao ? `<p class="mq-dica" style="margin-top:0">${esc(m.descricao)}</p>` : ""}
    <div class="mq-rot">Tokens</div>
    <div class="mq-chips">${ch("mp-tk-novo", false, "+ Jogador", "pc")}${ch("mp-tk-novo", false, "+ Adversário", "adv")}${bs.length ? bs.map(b => ch("mp-tk-bat", false, "Trazer: " + esc(b.nome || "Batalha"), "", ` data-id="${esc(b.id)}"`)).join("") : ""}</div>
    <div class="mq-rot">Adversários aparecem como</div><div class="mq-chips">${ch("mp-visual", cfgV === "proprio", "Token próprio", "proprio", ' title="Arte do adversário (automática pela categoria ou a imagem que você escolher)"')}${ch("mp-visual", cfgV === "fisico", "Marcador físico", "fisico", ' title="A figura e o número dos seus marcadores de madeira"')}</div>
    ${e.tok.length ? `<div class="mq-rot">No mapa (${e.tok.length})</div><div class="mq-chips">${e.tok.map(x => `<button class="chip${ui.tokSel === x.i ? " on" : ""}" data-act="mp-tk-sel" data-v="${esc(x.i)}">${bola(x.cor || CORES[0])}${esc(x.n)}${x.fora ? " ✕" : ""}${x.oc ? " (escondido)" : ""}</button>`).join("")}</div>` : ""}
    <div class="mq-rot">Névoa</div>
    <div class="mq-chips">${ch("mp-nv", nv, nv ? "Névoa ligada" : "Névoa desligada")}${nv ? ch("mp-tudo", false, "Revelar tudo", 1) + ch("mp-tudo", false, "Esconder tudo", 0) : ""}</div>
    <p class="mq-dica">Para pintar, use Revelar (V) e Ocultar (O) na barra do mapa.</p>
    <div class="mq-rot">Projetor</div>
    <p class="mq-dica">${!t ? "Escala não calibrada: o mapa aparece encaixado na tela." : e.inteiro ? "Mapa inteiro (fora de escala)." : `Escala real: aparecem ${Math.floor(k.vw)}×${Math.floor(k.vh)} de ${m.grade[0]}×${m.grade[1]} quadrados. Mova com Espaço segurado ou a ferramenta Câmera.`}</p>
    ${k ? `<div class="mq-chips">${ch("mp-centro", false, "Centralizar câmera")}</div>` : ""}
    <div class="mq-rot">Limpar</div>
    <div class="mq-chips">${ch("mp-med-limpar", false, "Régua", "", e.med ? "" : " disabled")}${ch("mp-area-limpar", false, `Áreas (${e.area.length})`, "", e.area.length ? "" : " disabled")}${ch("mp-limpar", false, `Efeitos (${e.marc.length})`, "", e.marc.length ? "" : " disabled")}${ch("mp-tk-limpar", false, `Tokens (${e.tok.length})`, "", e.tok.length ? "" : " disabled")}</div>
    ${batalhaDoMapa(m) ? `<div class="mq-rot">Reiniciar batalha</div>
    <div class="mq-chips">${ch("mp-reset", false, "Tokens no início", "pos", ' title="PV, Estresse, condições, Medo e Contadores zerados; tokens voltam à posição inicial"')}${ch("mp-reset", false, "Sem tokens", "sem", ' title="PV, Estresse, condições, Medo e Contadores zerados; tira todos os tokens do mapa"')}</div>
    <p class="mq-dica">Zera PV, Estresse, condições, Medo e Contadores da batalha ligada.</p>` : ""}
    <div class="mq-rot">Arquivos</div>
    <div class="mq-chips"><a class="chip" href="${esc(f.imagem)}" download="${esc(m.id)}-${esc(f.id)}.jpg">Baixar imagem</a>${ch("mp-json", false, "Copiar JSON", "", ` data-id="${esc(m.id)}"`)}</div>
    <p class="mq-dica">${esc(cmTxt(m))}. Para imprimir no tamanho real, use os PNG de <code>mapas-hd/${esc(m.id)}/</code>.</p>
    <div class="mq-rot">Atalhos de teclado</div>
    <div class="mq-atalhos"><span><kbd>Espaço</kbd> segurado: câmera do projetor</span><span><kbd>R</kbd> segurado ou botão do meio: arrastar o mapa</span><span><kbd>T</kbd> tokens · <kbd>M</kbd> medir · <kbd>A</kbd> área · <kbd>E</kbd> efeito</span><span><kbd>V</kbd> revelar · <kbd>O</kbd> ocultar · <kbd>X</kbd> apagar · <kbd>C</kbd> câmera</span><span>Setas: movem o token escolhido (sem token, a câmera)</span><span><kbd>H</kbd> holofote · <kbd>I</kbd> esconder token · <kbd>G</kbd> grade</span><span><kbd>+</kbd> <kbd>−</kbd> zoom · <kbd>Esc</kbd> solta o token</span><span class="muted">Tecla tocada troca a ferramenta; segurada, vale só enquanto apertada.</span></div>`;
}

// ---------- mesa ao vivo: névoa de guerra e marcadores ----------
function salasDe(m) {
  const sp = ui.salas[m.id];
  return (sp ? sp.estruturas || [] : []).filter(x => x.tipo === "sala" && isFinite(x.x0) && isFinite(x.x1)).map((x, i) => ({ ...x, rot: x.nome || `Sala ${i + 1}${x.piso ? " · " + x.piso : ""}` }));
}
// ---------- tokens digitais ----------
const HEX = /^#[0-9a-f]{6}$/i;
const iniciais = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(p => p[0]).join("").toUpperCase();
const batalhasRecentes = () => soBatalhas().filter(naMesaAtiva).sort((a, b) => (b.criadaEm || 0) - (a.criadaEm || 0)).slice(0, 8);

// ---------- batalha ligada ao mapa ----------
// Uma batalha guarda o mapa onde acontece (b.mapa). No mapa, a ligada é a que está em andamento; senão, a mais recente.
const ORDEM_ST = { ativa: 0, prep: 1, fim: 2 };
function batalhaDoMapa(m) {
  const l = soBatalhas().filter(b => b.mapa === m.id);
  return l.sort((a, b) => (ORDEM_ST[a.status] ?? 1) - (ORDEM_ST[b.status] ?? 1) || (b.criadaEm || 0) - (a.criadaEm || 0))[0] || null;
}
function ligar(b, mapaId) {
  soBatalhas().forEach(x => { if (x !== b && x.mapa === mapaId) delete x.mapa; });
  b.mapa = mapaId; salvarGM();
}
// Posição inicial do token (para Reiniciar batalha): guardada antes do primeiro movimento.
const inicio = t => { if (t.x0 == null) { t.x0 = t.x; t.y0 = t.y; } };
const tokenDaUnidade = (e, b, u) => e.tok.find(t => t.k === "adv" && t.bat === b.id && t.ref === u.id);
const STATUS_B = { prep: "Preparação", ativa: "Em andamento", fim: "Encerrada" };

// Coluna ao lado do mapa: a central da batalha (Medo, adversários, notas, grupo), para mestrar sem trocar de página.
function painelBatalha(m, e, f) {
  const b = batalhaDoMapa(m);
  window.__dhBatMapa = b ? b.id : null; // os Lembretes (botão lateral) passam a valer para esta batalha
  if (!b) {
    const bs = batalhasRecentes(), aba = ui.abaBat === "mapa" ? "mapa" : "adv";
    const ligar = `<div class="mq-rot" style="margin-top:4px">Ligar uma batalha a este mapa</div>
      <p class="mq-dica">Com a batalha ligada, você controla PV, Estresse, condições, Medo, notas e lembretes daqui, e põe os adversários no mapa.</p>
      <div class="mq-chips">${bs.length ? bs.map(x => `<button class="chip" data-act="mp-bat-ligar" data-id="${esc(x.id)}">${esc(x.nome || "Batalha")}</button>`).join("") : `<span class="muted small">Nenhuma batalha nesta mesa. Crie uma na aba Batalhas.</span>`}</div>`;
    return `<aside class="mq-bat"><div class="mqb-abas" role="tablist" style="margin-top:-4px">${[["adv", "Batalha"], ["mapa", "Mapa"]].map(([k, n]) => `<button role="tab" class="${aba === k ? "on" : ""}" aria-selected="${aba === k}" data-act="mp-aba-bat" data-v="${k}">${n}</button>`).join("")}</div>${aba === "mapa" ? mapaAba(m, e, f) : ligar}</aside>`;
  }
  const medo = b.medo || 0;
  const pend = (b.lembretes || []).filter(l => !l.feito), obrig = pend.some(l => l.tipo === "obrigatorio");
  const A = [["adv", `Adversários <i class="mqb-n-ct">${b.unidades.filter(u => u.hp < u.hpMax).length}</i>`], ["notas", `Notas${pend.length ? ` <i class="mqb-n-ct${obrig ? " obrig" : ""}">${pend.length}</i>` : ""}`], ...(b.mesa || EXTRA.tokens ? [["grupo", "Grupo"]] : []), ["mapa", "Mapa"]];
  const aba = A.some(x => x[0] === ui.abaBat) ? ui.abaBat : "adv";
  const corpo = aba === "notas" ? notasBatalha(b) : aba === "grupo" ? `<div class="mqb-grupo">${b.mesa ? painelGrupo(b) : ""}${EXTRA.tokens ? `<div class="mqb-tok">${EXTRA.tokens()}</div>` : ""}</div>` : aba === "mapa" ? mapaAba(m, e, f) : listaAdv(m, e, b);
  return `<aside class="mq-bat">
    <div class="mqb-h"><div class="grow"><div class="muted small">Batalha ligada · ${STATUS_B[b.status || "prep"]}</div><b>${esc(b.nome || "Batalha")}</b></div>
      <a class="btn sm ghost" href="#/mestre/batalha/${esc(b.id)}" title="Página completa da batalha">Abrir</a><button class="mq-x" data-act="mp-bat-desligar" title="Desligar a batalha deste mapa" aria-label="Desligar">×</button></div>
    ${(b.status || "prep") === "prep" ? `<button class="btn sm hope" data-act="mp-bat-iniciar" style="width:100%;margin-bottom:8px">Iniciar batalha</button>` : ""}
    <div class="mqb-medo"><span class="lb">Medo <b>${medo}</b></span><button class="icon-btn" data-act="mp-medod" data-v="-1" aria-label="Menos medo" ${medo ? "" : "disabled"}>−</button><div class="pips fear">${Array.from({ length: 12 }, (_, i) => `<button class="pip${i < medo ? " on" : ""}" data-act="mp-medo" data-i="${i}" aria-label="${i + 1}"></button>`).join("")}</div><button class="icon-btn" data-act="mp-medod" data-v="1" aria-label="Mais medo" ${medo >= 12 ? "disabled" : ""}>+</button></div>
    ${(b.contagens || []).length ? `<div class="mqb-cds">${b.contagens.map(c => `<div class="mqb-cd${c.val >= c.size ? " cheia" : ""}"><span>${esc(c.n)}</span><div class="pips">${Array.from({ length: c.size }, (_, i) => `<button class="pip${i < c.val ? " on" : ""}" data-act="mp-cdp" data-id="${esc(c.id)}" data-i="${i}" aria-label="${i + 1}"></button>`).join("")}</div></div>`).join("")}</div>` : ""}
    <div class="mqb-abas" role="tablist">${A.map(([k, n]) => `<button role="tab" class="${aba === k ? "on" : ""}" aria-selected="${aba === k}" data-act="mp-aba-bat" data-v="${k}">${n}</button>`).join("")}</div>
    ${corpo}
  </aside>`;
}

function listaAdv(m, e, b) {
  const fora = b.unidades.filter(u => !tokenDaUnidade(e, b, u)).length;
  const pcs = e.tok.filter(t => t.k === "pc");
  return `${fora ? `<button class="btn sm" data-act="mp-bat-todos" style="width:100%;margin:6px 0">Pôr no mapa os ${fora} que faltam${b.mesa ? " (e os jogadores)" : ""}</button>` : ""}
    <div class="mqb-lista">${b.unidades.map(u => {
      const t = tokenDaUnidade(e, b, u), sel = t && t.i === ui.tokSel, morto = u.hp >= u.hpMax;
      const img = t ? t.img : imagemAdv({ adv: u.ref, n: u.name }, u.mk);
      return `<div class="mqb-u${sel ? " sel" : ""}${morto ? " dead" : ""}" style="--tk:${COR_TIPO[u.type] || CORES[0]}">
        <button class="mqb-av" data-act="mp-bat-sel" data-id="${esc(u.id)}" style="background-image:url('${esc(img)}')" title="${t ? "Selecionar no mapa" : "Pôr no mapa"}">${mkValido(u.mk) ? `<b>${u.mk.n}</b>` : ""}</button>
        <div class="mqb-c"><button class="mqb-n" data-act="mp-bat-sel" data-id="${esc(u.id)}">${esc(u.name)}<span>${esc(TIPO_PT[u.type] || u.type || "")} · Dif ${esc(u.dif ?? "–")} · Lim. ${u.maj ?? "–"}/${u.sev ?? "–"}${t ? "" : " · fora do mapa"}${t && t.oc ? " · escondido" : ""}</span></button>
          <div class="mqb-pips"><span class="lb">PV</span><div class="pips pv">${pipsU(u.hpMax, u.hp, "uhp", u.id)}</div></div>
          ${u.stMax ? `<div class="mqb-pips"><span class="lb">Est</span><div class="pips es">${pipsU(u.stMax, u.st, "ust", u.id)}</div></div>` : ""}
          ${(u.cond || []).length ? `<div class="mqb-cond">${u.cond.map(c => `<span>${esc(c)}</span>`).join("")}</div>` : ""}</div>
      </div>`;
    }).join("") || `<p class="mq-dica">Esta batalha ainda não tem adversários.</p>`}</div>
    ${pcs.length ? `<div class="mq-rot">Jogadores no mapa</div><div class="mq-chips">${pcs.map(t => `<button class="chip${ui.tokSel === t.i ? " on" : ""}" data-act="mp-tk-sel" data-v="${esc(t.i)}">${bola(t.cor || CORES[1])}${esc(t.n)}</button>`).join("")}</div>` : ""}`;
}

// Aba Notas da coluna: lembretes (o que não esquecer), cena, notas e recompensas da batalha.
function notasBatalha(b) {
  const l = b.lembretes || [], ord = { obrigatorio: 0, condicao: 1, geral: 2 };
  const itens = [...l].sort((x, y) => (x.feito ? 1 : 0) - (y.feito ? 1 : 0) || (ord[x.tipo] ?? 3) - (ord[y.tipo] ?? 3));
  return `<div class="mq-rot">Não esquecer</div>
    ${itens.length ? `<div class="mqb-lems">${itens.map(x => `<label class="mqb-lem ${esc(x.tipo || "")}${x.feito ? " feito" : ""}"><input type="checkbox" data-lm="feito" data-id="${esc(x.id)}" ${x.feito ? "checked" : ""} aria-label="Resolvido"><span><b>${esc(x.titulo)}</b>${x.adversario ? ` <i>${esc(x.adversario)}</i>` : ""}${x.texto ? `<span class="tx">${mdBlock(x.texto)}</span>` : ""}</span></label>`).join("")}</div>` : `<p class="mq-dica">Nenhum lembrete.</p>`}
    <div class="mq-chips" style="margin-top:6px"><button class="chip" data-lm="toggle">Editar lembretes</button></div>
    ${b.cena ? `<div class="mq-rot">Cena</div><div class="mqb-cena tx">${mdBlock(b.cena)}</div>` : ""}
    ${b.ultimo ? `<div class="mq-rot">Última ação do Medo</div><p class="mq-dica"><b>${esc(b.ultimo.n)}:</b> ${esc(b.ultimo.o)}</p>` : ""}
    <div class="mq-rot">Notas da batalha</div><textarea class="mqb-txt" data-in="mp-bnotas" data-k="mp-bnotas" placeholder="Anote o que acontece na luta">${esc(b.notas || "")}</textarea>
    <div class="mq-rot">Recompensas</div><textarea class="mqb-txt" data-in="mp-brec" data-k="mp-brec" placeholder="Loot, ouro, pistas">${esc(b.recompensas || "")}</textarea>`;
}

// PV, Estresse e habilidades do adversário ligado, no quadro do token. Usa as mesmas ações da página da batalha.
// Ficha rápida do adversário: o que se consulta a cada ataque (Dificuldade, limiares, ataque padrão, experiências).
function fichaRapida(u) {
  const lim = u.maj == null && u.sev == null ? "—" : `${u.maj ?? "—"} / ${u.sev ?? "—"}`;
  const atq = [u.atk, u.wpn].filter(Boolean).join(" "), det = [u.rng ? T(u.rng) : "", u.dmg ? dmgPT(u.dmg) : ""].filter(Boolean).join(" · ");
  return `<div class="mq-ficha">
    <div class="mq-ficha-n"><span>Dif<b>${esc(u.dif ?? "—")}</b></span><span>Limiares<b>${esc(lim)}</b></span></div>
    ${atq || det ? `<div class="mq-ficha-atq"><span class="lb">Ataque</span><b>${esc(atq || "—")}</b>${det ? `<span class="det">${esc(det)}</span>` : ""}</div>` : ""}
    ${u.horde ? `<div class="mq-ficha-l"><span class="lb">Horda</span>${esc(u.horde)}</div>` : ""}
    ${u.xp ? `<div class="mq-ficha-l"><span class="lb">Experiências</span>${esc(u.xp)}</div>` : ""}
  </div>`;
}
function controlesUnidade(u) {
  return `${fichaRapida(u)}<div class="mqb-unid">
    <div class="mqb-pips"><span class="lb">PV <b>${u.hp}/${u.hpMax}</b></span><div class="pips pv">${pipsU(u.hpMax, u.hp, "uhp", u.id)}</div></div>
    ${u.stMax ? `<div class="mqb-pips"><span class="lb">Est <b>${u.st}/${u.stMax}</b></span><div class="pips es">${pipsU(u.stMax, u.st, "ust", u.id)}</div></div>` : ""}
    <div class="mq-chips" style="margin-top:6px"><button class="chip" data-act="uhab" data-id="${esc(u.id)}">Habilidades</button></div>
  </div>`;
}
const batalhaDaUnidade = id => soBatalhas().find(b => b.unidades.some(u => u.id === id)) || null;

// Ações de adversário (uhp, ust, udmg, uhab…) vindas do mapa: mesmas regras da página da batalha.
export function unidade(a, el) {
  const b = el.dataset.id && batalhaDaUnidade(el.dataset.id);
  if (!b) return false;
  const ctx = { reg: () => b, ed: fn => { fn(b); salvarGM(); app.render(true); }, edQuiet: fn => { fn(b); salvarGM(); } };
  return unidadeOn(a, el, ctx);
}

// Vindo da página da batalha: #/mestre?aba=mapas&mapa=<id> abre o mapa; &ligar=<batalha> escolhe o mapa para ela.
export function query(q) {
  if (!q.mapa && !q.ligar) return;
  if (q.ligar) ui.ligar = q.ligar;
  if (q.mapa) abrir(q.mapa);
  history.replaceState(null, "", "#/mestre?aba=mapas");
}
function abrir(id) {
  ui.sel = id; ui.zoom = 1; ui.tokSel = null; ui.rolarPara = true; ui.vs = null;
  const e = ler(ui.sel); ui.fase = e.fase; ui.grade = !!e.grade; ui.ferr = e.tok.length ? "tok" : "ver";
}
function pedirSalas(m) {
  if (!m || ui.salas[m.id]) return;
  ui.salas[m.id] = {};
  fetch(m.spec, { cache: "no-store" }).then(r => r.json()).then(j => { ui.salas[m.id] = j; app.render(true); }).catch(() => {});
}

// Descrição do adversário: a da unidade da batalha ou a do catálogo (em português quando houver).
const descAdv = (t, u) => { const a = achaAdv(refAdv(t)); const d = (u && u.desc) || (a && ((a.pt && a.pt.desc) || a.desc)) || ""; return String(d).replace(/^\[HOMEBREW\]\s*/i, "").replace(/[*_#>]/g, "").trim(); };
// Quadro flutuante do token escolhido (canto do mapa).
function painelToken(m) {
  const e = ler(m.id), t = ui.tokSel && e.tok.find(k => k.i === ui.tokSel);
  if (!t) return "";
  const u = vinculo(t), conds = t.cond || [];
  const ch = (act, on, txt, v = "", extra = "") => `<button class="chip${on ? " on" : ""}" data-act="${act}"${v !== "" ? ` data-v="${esc(v)}"` : ""}${extra}>${txt}</button>`;
  return `<aside class="mq-tok" style="--tk:${esc(t.cor || "#5fd3ff")}">
    <div class="mq-tok-h"><span class="mq-tok-av"${t.img ? ` style="background-image:url('${esc(t.img)}')"` : ""}>${t.img ? "" : esc(t.ab || "?")}</span><div class="grow"><b>${esc(t.n || "Token")}</b>${t.k === "pc" ? `<div class="muted small">Jogador${u ? " · ligado à ficha" : ""}</div>` : descAdv(t, u) ? `<div class="mq-tok-desc">${esc(descAdv(t, u))}</div>` : ""}</div><button class="mq-x" data-act="mp-tk-fechar" aria-label="Fechar">×</button></div>
    ${t.k === "pc" ? `<div class="mq-chips">${ch("mp-tk-foco", t.foco, "★ Holofote", "", ' title="Destaca quem está agindo agora"')}${ch("mp-tk-alc", e.alc === t.i, "◎ Alcances", "", ' title="Anéis de Corpo a Corpo, Muito Perto, Perto e Longe"')}</div>` : !u ? `<div class="mq-chips">${ch("mp-tk-fora", t.fora, "✕ Derrotado")}</div>` : ""}
    ${t.k === "adv" && u ? controlesUnidade(u) : ""}
    <details class="mq-conds"${ui.condsAbertas ? " open" : ""}><summary data-act="mp-conds">Condições${conds.length ? ` <span class="mq-conds-at">${conds.map(esc).join(", ")}</span>` : ` <span class="muted">nenhuma</span>`}</summary>
    <div class="mq-chips">${CONDS.map(c => ch("mp-tk-cond", conds.includes(c.n), bola(c.c) + esc(c.n), c.n)).join("")}${conds.filter(c => !CONDS.some(k => k.n === c)).map(c => ch("mp-tk-cond", true, esc(c), c)).join("")}${ch("mp-tk-cond-outra", false, "+ outra")}</div></details>
    ${(t.condF || []).length ? `<p class="mq-dica">Na ficha do jogador: ${t.condF.map(esc).join(", ")}</p>` : ""}
    <details class="mq-mais"${ui.mais ? " open" : ""}><summary data-act="mp-mais">Mais opções</summary>
      <div class="mq-rot">Tamanho</div><div class="mq-chips">${[1, 2, 3].map(n => ch("mp-tk-tam", (t.s || 1) === n, `${n}×${n}`, n)).join("")}</div>
      <div class="mq-rot">Cor da borda</div><div class="mq-chips">${CORES.map(c => ch("mp-tk-cor", t.cor === c, bola(c), c, ' aria-label="cor"')).join("")}</div>
      ${t.k === "adv" ? `<div class="mq-rot">Imagem</div><div class="mq-chips"><label class="chip" style="cursor:pointer">Escolher imagem…<input type="file" accept="image/*" data-ch="mp-tk-img" hidden></label>${t.ref && avatarAdv(t) ? ch("mp-tk-img-tirar", false, "Voltar à automática") : ""}</div><p class="mq-dica">Vale para todos os “${esc(refAdv(t))}”, neste e nos próximos mapas.</p>` : `<p class="mq-dica">A foto do jogador vem da ficha dele (Ajustes → Avatar do token).</p>`}
      <div class="mq-chips" style="margin-top:8px">${ch("mp-tk-oc", t.oc, "Escondido dos jogadores", "", ' title="Atalho: I"')}${ch("mp-tk-cam", false, "Câmera aqui")}${ch("mp-tk-tirar", false, "Tirar do mapa")}</div>
    </details>
  </aside>`;
}

// Adversário ligado a uma unidade da batalha, ou jogador ligado a uma ficha.
function vinculo(t) {
  if (t.k === "adv" && t.bat) { const b = achaBatalha(t.bat); return b && b.unidades.find(x => x.id === t.ref) || null; }
  if (t.k === "pc" && t.ref) return S.fichas[t.ref] || null;
  return null;
}
// Traz para o token o que mudou na batalha (PV → derrotado, condições, nome) e na ficha (condições marcadas pelo jogador).
function sincronizar(m) {
  const e = ler(m.id); let mudou = false;
  const igual = (a, b) => JSON.stringify(a || []) === JSON.stringify(b || []);
  for (const t of e.tok) {
    const v = vinculo(t);
    if (!v) { if (t.k === "adv") { const img = imagemAdv(t, null); if (img !== t.img) { t.img = img; mudou = true; } } continue; }
    if (t.k === "adv") {
      const img = imagemAdv(t, v.mk);
      if (img !== t.img) { t.img = img; mudou = true; }
      const fora = v.hp >= v.hpMax;
      if (fora !== !!t.fora || !igual(t.cond, v.cond) || v.name !== t.n) { t.fora = fora; t.cond = [...(v.cond || [])]; t.n = v.name; mudou = true; }
      if (!t.pv || t.pv[0] !== v.hp || t.pv[1] !== v.hpMax) { t.pv = [v.hp, v.hpMax]; mudou = true; }
      if ((v.type || "") !== (t.tipo || "")) { t.tipo = v.type || ""; mudou = true; }
    } else {
      const c = (v.data && v.data.st && v.data.st.cond) || [];
      if (!igual(t.condF, c)) { t.condF = [...c]; mudou = true; }
      const av = (v.data && v.data.avatar) || "";
      if (av !== (t.img || "")) { t.img = av; mudou = true; }
      const o = origemPc(v.data || {});
      if (o.cl !== (t.cl || "") || o.anc !== (t.anc || "") || o.com !== (t.com || "")) { Object.assign(t, o); mudou = true; }
    }
  }
  if (mudou) gravar(m.id, e);
}

// Casas livres perto de (cx, cy), em espiral, para não empilhar tokens novos. tams = tamanho de cada um (1, 2 ou 3 quadrados).
function casasLivres(e, m, cx, cy, tams) {
  if (typeof tams === "number") tams = new Array(tams).fill(1);
  const [cols, rows] = m.grade, ocup = new Set(), out = [];
  const cobre = (x0, y0, s, f) => { for (let j = 0; j < s; j++) for (let i = 0; i < s; i++) if (f(x0 + i, y0 + j) === false) return false; return true; };
  e.tok.forEach(t => { const s = t.s || 1; cobre(Math.round(t.x - s / 2), Math.round(t.y - s / 2), s, (x, y) => { ocup.add(x + ":" + y); }); });
  for (const s of tams) {
    let achou = null;
    for (let r = 0; !achou && r < Math.max(cols, rows); r++)
      for (let dy = -r; dy <= r && !achou; dy++) for (let dx = -r; dx <= r && !achou; dx++) {
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
        const x0 = Math.floor(cx) + dx, y0 = Math.floor(cy) + dy;
        if (x0 < 0 || y0 < 0 || x0 + s > cols || y0 + s > rows) continue;
        if (cobre(x0, y0, s, (x, y) => !ocup.has(x + ":" + y))) achou = [x0, y0];
      }
    if (!achou) { out.push(null); continue; }
    cobre(achou[0], achou[1], s, (x, y) => { ocup.add(x + ":" + y); });
    out.push([achou[0] + s / 2, achou[1] + s / 2]);
  }
  return out;
}
const centroVista = (e, m) => { const t = tela(); if (t && !e.inteiro) { const k = camera(e, m, t); return [k.x, k.y]; } return [m.grade[0] / 2, m.grade[1] / 2]; };
// Ancestralidade principal (na mista, a primeira escolhida) e comunidade: dão cor, gema e textura ao token.
const ancDe = pc => { const a = pc.anc || {}; return a.tipo === "mista" ? ((a.f || [])[0] || {}).anc || a.id || "" : a.id || ""; };
const origemPc = pc => ({ cl: pc.classe || "", anc: ancDe(pc), com: pc.comunidade || "" });
const tokenPc = (f, i) => { const pc = f.data || {}; return { i: uid(), k: "pc", ref: f.id, n: pc.nome || f.nome || "Jogador", ab: iniciais(pc.nome || f.nome), ...origemPc(pc), img: pc.avatar || "", cor: HEX.test(pc.cor || "") ? pc.cor : CORES[(i + 1) % CORES.length], s: 1, cond: [] }; };
// Visual dos adversários: "proprio" (imagem escolhida ou arte automática pela categoria) ou "fisico" (figura do marcador de madeira).
const visualAdv = () => (GM.tokVisual === "fisico" ? "fisico" : "proprio");
const refAdv = t => t.adv || t.n || "";
const avatarAdv = t => { const r = refAdv(t); return (GM.avatares || {})[r] || (achaAdv(r) || {}).img || ""; };
function imagemAdv(t, mk) {
  if (visualAdv() === "fisico" && mkValido(mk)) return FIGURAS[mk.f].img;
  return avatarAdv(t) || tokenArte((achaAdv(refAdv(t)) || {}).cat || "");
}
const tokenAdv = (b, u) => {
  const t = { i: uid(), k: "adv", tipo: u.type || "", ref: u.id, bat: b.id, adv: u.ref, n: u.name, ab: mkValido(u.mk) ? String(u.mk.n) : String(u.num || ""), cor: COR_TIPO[u.type] || CORES[0], s: u.type === "Solo" ? 2 : 1, cond: [...(u.cond || [])], fora: u.hp >= u.hpMax };
  t.img = imagemAdv(t, u.mk);
  return t;
};

function trazerBatalha(m, b) {
  const e = ler(m.id), [cx, cy] = centroVista(e, m);
  const tem = new Set(e.tok.map(t => t.ref).filter(Boolean));
  const pcs = (b.mesa ? fichasDaMesa(b.mesa) : []).filter(f => !tem.has(f.id)).map(tokenPc);
  const advs = b.unidades.filter(u => !tem.has(u.id)).map(u => tokenAdv(b, u));
  casasLivres(e, m, cx - 4, cy, pcs.map(t => t.s)).forEach((c, i) => c && Object.assign(pcs[i], { x: c[0], y: c[1] }));
  e.tok.push(...pcs.filter(t => isFinite(t.x)));
  casasLivres(e, m, cx + 4, cy, advs.map(t => t.s)).forEach((c, i) => c && Object.assign(advs[i], { x: c[0], y: c[1] }));
  e.tok.push(...advs.filter(t => isFinite(t.x)));
  gravar(m.id, e);
  return [pcs.length, advs.length];
}
// Altera o token selecionado; condições de adversário ligado vão também para a batalha.
function mudarToken(fn) {
  const m = achar(ui.sel), e = ler(m.id), t = e.tok.find(k => k.i === ui.tokSel); if (!t) return;
  fn(t, e); gravar(m.id, e);
}

let desligaOuvinte = null;
let marcaId = 0;
// Ferramenta valendo agora: a temporária (tecla segurada) ou a escolhida na barra.
const F = () => ui.temp || ui.ferr;
function camDisponivel() { const e = ui.sel && ler(ui.sel); return !!(e && tela() && !e.inteiro); }
// Mostra a ferramenta temporária sem redesenhar a página (para não cortar um arrasto no meio).
function mostrarFerr() {
  const el = document.getElementById("mp-palco"); if (el) el.dataset.ferr = F();
  document.querySelectorAll('.mq-barra [data-act="mp-ferr"]').forEach(b => { const on = b.dataset.v === F(); b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); });
}
function moverCam(dx, dy) {
  const m = achar(ui.sel), e = ler(m.id), t = tela(); if (!t || e.inteiro) return;
  const k = camera(e, m, t); e.cam = { x: k.x + dx, y: k.y + dy }; const k2 = camera(e, m, t); e.cam = { x: k2.x, y: k2.y }; gravar(m.id, e);
}
let teclaDown = null; // { k, t, f }
document.addEventListener("keydown", ev => {
  if (!document.getElementById("mp-palco") || !ui.sel) return;
  if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
  const alvo = ev.target, tag = alvo && alvo.tagName;
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (alvo && alvo.isContentEditable) || document.querySelector(".sheet-wrap, dialog[open]")) return;
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (k === " ") {
    ev.preventDefault(); if (ev.repeat) return;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); // não "clicar" o botão focado
    if (!camDisponivel()) { toast("Câmera só com o projetor em escala real (aba Projetor, abaixo do mapa)"); return; }
    teclaDown = { k, t: Date.now(), so: true }; ui.temp = "cam"; mostrarFerr(); return;
  }
  if (TECLA[k]) {
    ev.preventDefault(); if (ev.repeat) return;
    if (TECLA[k] === "cam" && !camDisponivel()) { toast("Câmera só com o projetor em escala real"); return; }
    teclaDown = { k, t: Date.now() }; ui.temp = TECLA[k]; mostrarFerr(); return;
  }
  const m = achar(ui.sel); if (!m) return;
  if (k.startsWith("Arrow")) {
    ev.preventDefault();
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[k];
    const e = ler(m.id), t = ui.tokSel && e.tok.find(x => x.i === ui.tokSel);
    if (t) { inicio(t); const [c, r] = m.grade, h = (t.s || 1) / 2; t.x = Math.min(c - h, Math.max(h, t.x + d[0])); t.y = Math.min(r - h, Math.max(h, t.y + d[1])); gravar(m.id, e); app.render(true); }
    else if (camDisponivel()) { const n = ev.shiftKey ? 5 : 1; moverCam(d[0] * n, d[1] * n); app.render(true); }
    return;
  }
  const acao = { Escape: () => { if (ui.tokSel) ui.tokSel = null; else ui.ferr = "ver"; },
    g: () => { ui.grade = !ui.grade; alterar(e => { e.grade = ui.grade; }); },
    h: () => { if (ui.tokSel) mudarToken((t, e) => { const v = !t.foco; e.tok.forEach(x => { x.foco = false; }); t.foco = v; }); },
    i: () => { if (!ui.tokSel) { toast("Escolha um token primeiro"); return; } let oc = false; mudarToken(t => { t.oc = !t.oc; oc = t.oc; }); toast(oc ? "Token escondido dos jogadores" : "Token visível para os jogadores"); },
    "+": () => { ui.zoom = ZOOMS[Math.min(ZOOMS.length - 1, ZOOMS.indexOf(ui.zoom) + 1)]; }, "=": null,
    "-": () => { ui.zoom = ZOOMS[Math.max(0, ZOOMS.indexOf(ui.zoom) - 1)]; } };
  acao["="] = acao["+"];
  if (acao[k]) { ev.preventDefault(); acao[k](); app.render(true); }
});
document.addEventListener("keyup", ev => {
  if (!teclaDown) return;
  const k = ev.key.length === 1 ? ev.key.toLowerCase() : ev.key;
  if (k === " ") ev.preventDefault();
  if (k !== teclaDown.k) return;
  const curta = Date.now() - teclaDown.t < 280 && !teclaDown.so, f = ui.temp;
  teclaDown = null; ui.temp = null;
  if (curta && f) { ui.ferr = f; if ((f === "rev" || f === "esc") && ui.sel) alterar(e => { e.nevoa.ativa = true; }); app.render(true); } // tocou: troca de vez
  else mostrarFerr(); // segurou: volta para a ferramenta de antes
});
addEventListener("blur", () => { if (teclaDown) { teclaDown = null; ui.temp = null; mostrarFerr(); } });
// Ctrl + roda do mouse sobre o mapa: zoom do mapa (e não da página)
document.addEventListener("wheel", ev => {
  if (!ev.ctrlKey || !ev.target.closest || !ev.target.closest("#mp-palco")) return;
  ev.preventDefault();
  const i = ZOOMS.indexOf(ui.zoom), n = Math.max(0, Math.min(ZOOMS.length - 1, i + (ev.deltaY < 0 ? 1 : -1)));
  if (n !== i) { ui.zoom = ZOOMS[n]; app.render(true); }
}, { passive: false });
function montarPalco() {
  const el = document.getElementById("mp-palco");
  if (!el || el._ok) return;
  const m = ui.sel && achar(ui.sel); if (!m) return;
  el._ok = true;
  const [cols, rows] = m.grade;
  const cv = el.querySelector("canvas"), mk = el.querySelector(".marcs"), dica = el.querySelector(".sala-dica");
  const camEl = el.querySelector(".cam-dica");
  const desenharCam = () => {
    const e = ler(m.id), t = tela();
    if (!t || e.inteiro) { camEl.hidden = true; return; }
    const k = camera(e, m, t), x0 = Math.max(0, k.x - k.vw / 2), y0 = Math.max(0, k.y - k.vh / 2);
    const x1 = Math.min(cols, k.x + k.vw / 2), y1 = Math.min(rows, k.y + k.vh / 2);
    Object.assign(camEl.style, { left: (x0 / cols) * 100 + "%", top: (y0 / rows) * 100 + "%", width: ((x1 - x0) / cols) * 100 + "%", height: ((y1 - y0) / rows) * 100 + "%" });
    camEl.hidden = false;
  };
  const cmEl = el.querySelector(".cm-wrap"), tkEl = el.querySelector(".mtks");
  let pintando = false, camArrasto = false, gesto = null;
  const desenhar = () => {
    const e = ler(m.id); desenharNevoa(cv, e, cols, rows, 0.62); desenharCam();
    const troca = (n, h) => { const k = h.replace(/ style="--t:[^"]*"/, ""); if (n._h !== k) { n.innerHTML = h; n._h = k; } };
    troca(mk, marcadoresHtml(e, cols, rows)); troca(cmEl, camadasSvg(e, cols, rows, { mestre: true }));
    atualizarTokens(tkEl, e, cols, rows, { mestre: true, revelado: reveladoEm(e, cols, rows), sel: ui.tokSel, arrasto: gesto && gesto.tipo === "tok" ? gesto.i : null });
  };
  sincronizar(m);
  desenhar();
  if (desligaOuvinte) desligaOuvinte();
  desligaOuvinte = ouvir(id => {
    if (id === TELA) { app.render(true); return; } // calibração ou tamanho da janela do projetor mudou
    if (!ui.sel || id !== ui.sel) return;
    const e = ler(id);
    if (!!e.inteiro !== !!el._inteiro) { app.render(true); return; }
    if ((e.fase || null) !== ui.fase || !!e.grade !== ui.grade) { ui.fase = e.fase; ui.grade = !!e.grade; app.render(true); return; } // fase/grade mudaram no projetor
    desenhar();
  });
  const pos = ev => { const r = el.getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * cols, ((ev.clientY - r.top) / r.height) * rows]; };
  const pintar = (x, y, revelar) => {
    const e = ler(m.id), arr = celulas(e, cols, rows), cx = Math.floor(x), cy = Math.floor(y); let mudou = false;
    if (!e.nevoa.ativa) { e.nevoa.ativa = true; mudou = true; }
    for (let j = cy - ui.pincel; j <= cy + ui.pincel; j++) for (let i = cx - ui.pincel; i <= cx + ui.pincel; i++) {
      if (i < 0 || j < 0 || i >= cols || j >= rows) continue;
      if (arr[j * cols + i] !== (revelar ? 1 : 0)) { arr[j * cols + i] = revelar ? 1 : 0; mudou = true; }
    }
    if (mudou) { guardarCelulas(e, arr); gravar(m.id, e); desenhar(); }
  };
  el._inteiro = !!ler(m.id).inteiro;
  const apontarCam = (x, y) => { const e = ler(m.id), t = tela(); if (!t) return; e.cam = { x, y }; const k = camera(e, m, t); e.cam = { x: k.x, y: k.y }; gravar(m.id, e); desenharCam(); };
  const vista = el.parentElement, img = el.querySelector("img");
  // Mantém o ponto do mapa que estava no centro da caixa ao redesenhar (zoom, seleção, token movido).
  const restaurar = () => {
    const v = ui.vs; if (!v || v.id !== m.id || !img.naturalWidth) return;
    vista.scrollLeft = v.rx * vista.scrollWidth - vista.clientWidth / 2;
    vista.scrollTop = v.ry * vista.scrollHeight - vista.clientHeight / 2;
  };
  if (img.complete) restaurar(); else img.addEventListener("load", restaurar, { once: true });
  if (ui.rolarPara) { ui.rolarPara = false; scrollTo(0, 0); } // tela de batalha começa no topo
  vista.addEventListener("scroll", () => {
    if (!vista.scrollWidth) return;
    ui.vs = { id: m.id, rx: (vista.scrollLeft + vista.clientWidth / 2) / vista.scrollWidth, ry: (vista.scrollTop + vista.clientHeight / 2) / vista.scrollHeight };
  }, { passive: true });
  el.addEventListener("mousedown", ev => { if (ev.button === 1) ev.preventDefault(); }); // sem auto-rolagem do botão do meio
  el.addEventListener("pointerdown", ev => {
    if (ev.button === 1 || (F() === "ver" && ev.button === 0 && ev.pointerType !== "touch")) {
      gesto = { tipo: "rolar", cx: ev.clientX, cy: ev.clientY, l: vista.scrollLeft, t: vista.scrollTop, wy: scrollY };
      el.setPointerCapture(ev.pointerId); el.classList.add("rolando"); ev.preventDefault(); return;
    }
    if (F() === "ver" || ev.button > 0) return;
    const [x, y] = pos(ev), e = ler(m.id);
    if (F() === "tok") {
      const t = tokenEm(e, x, y);
      if (!t) { if (ui.tokSel) { ui.tokSel = null; app.render(true); } return; }
      gesto = { tipo: "tok", i: t.i, x0: t.x, y0: t.y, s: t.s || 1, mexeu: false };
      el.setPointerCapture(ev.pointerId);
      if (ui.tokSel !== t.i) { ui.tokSel = t.i; desenhar(); }
    } else if (F() === "medir") {
      const t = tokenEm(e, x, y), x0 = t ? t.x : encaixa(x, 1), y0 = t ? t.y : encaixa(y, 1);
      gesto = { tipo: "medir", x0, y0, s0: t ? t.s || 1 : 1 };
      e.med = { x0, y0, x1: x0, y1: y0, s0: gesto.s0, s1: 1 }; gravar(m.id, e); desenhar(); el.setPointerCapture(ev.pointerId);
    } else if (F() === "area") {
      const cor = CORES[ui.areaCor] || CORES[0];
      if (ui.areaF === "circ" && ui.areaQ) {
        const t = tokenEm(e, x, y), cx = t ? t.x : encaixa(x, 1), cy = t ? t.y : encaixa(y, 1), q = ui.areaQ;
        e.area.push({ i: uid(), f: "circ", x: cx, y: cy, r: q + 0.5 + (t ? ((t.s || 1) - 1) / 2 : 0), cor, t: faixa(q).n });
        gravar(m.id, e); desenhar(); app.render(true);
      } else {
        const a = ui.areaF === "ret" ? { i: uid(), f: "ret", x0: Math.round(x), y0: Math.round(y), x1: Math.round(x), y1: Math.round(y), cor } : { i: uid(), f: "circ", x: encaixa(x, 1), y: encaixa(y, 1), r: 0.5, cor };
        e.area.push(a); gravar(m.id, e); desenhar();
        gesto = { tipo: "area", i: a.i }; el.setPointerCapture(ev.pointerId);
      }
    } else if (F() === "cam") { camArrasto = true; el.setPointerCapture(ev.pointerId); apontarCam(x, y); }
    else if (F() === "rev" || F() === "esc") { pintando = true; el.setPointerCapture(ev.pointerId); pintar(x, y, F() === "rev"); }
    else if (F() === "marc") {
      const s = ui.tam, px = s % 2 ? Math.floor(x) + 0.5 : Math.round(x), py = s % 2 ? Math.floor(y) + 0.5 : Math.round(y);
      e.marc.push({ i: Date.now() + "-" + ++marcaId, t: ui.tipo, v: 1 + Math.floor(Math.random() * VARIANTES), x: px, y: py, s });
      gravar(m.id, e); desenhar();
    } else if (F() === "apagar") {
      let melhor = -1, d0 = Infinity;
      e.marc.forEach((k, i) => { const d = Math.hypot(k.x - x, k.y - y); if (d < d0 && d <= Math.max(0.7, (k.s || 1) / 2)) { d0 = d; melhor = i; } });
      if (melhor >= 0) { e.marc.splice(melhor, 1); gravar(m.id, e); desenhar(); app.render(true); }
      else { const k = areaEm(e, x, y); if (k >= 0) { e.area.splice(k, 1); gravar(m.id, e); desenhar(); app.render(true); } }
    }
    ev.preventDefault();
  });
  el.addEventListener("pointermove", ev => {
    if (gesto && gesto.tipo === "rolar") {
      const dx = ev.clientX - gesto.cx, dy = ev.clientY - gesto.cy;
      vista.scrollLeft = gesto.l - dx; vista.scrollTop = gesto.t - dy;
      const sobra = (gesto.t - dy) - vista.scrollTop; // o que a caixa do mapa não rolou vai para a página
      if (sobra) scrollTo(scrollX, gesto.wy + sobra);
      return;
    }
    if (gesto) {
      const [x, y] = pos(ev), e = ler(m.id);
      if (gesto.tipo === "tok") {
        const t = e.tok.find(k => k.i === gesto.i); if (!t) return;
        if (!gesto.mexeu && Math.hypot(x - gesto.x0, y - gesto.y0) < 0.3) return;
        if (!gesto.mexeu) inicio(t);
        gesto.mexeu = true; t.x = x; t.y = y;
        e.med = { x0: gesto.x0, y0: gesto.y0, x1: encaixa(x, gesto.s), y1: encaixa(y, gesto.s), s0: 1, s1: 1 };
      } else if (gesto.tipo === "medir") {
        const t = tokenEm(e, x, y);
        e.med = { x0: gesto.x0, y0: gesto.y0, x1: t ? t.x : x, y1: t ? t.y : y, s0: gesto.s0, s1: t ? t.s || 1 : 1 };
      } else if (gesto.tipo === "area") {
        const a = e.area.find(k => k.i === gesto.i); if (!a) return;
        if (a.f === "ret") { a.x1 = Math.round(x); a.y1 = Math.round(y); } else a.r = Math.max(0.5, Math.round(Math.hypot(x - a.x, y - a.y) * 2) / 2);
      }
      gravar(m.id, e); desenhar(); return;
    }
    if (camArrasto) { const [x, y] = pos(ev); apontarCam(x, y); return; } if (pintando) { const [x, y] = pos(ev); pintar(x, y, F() === "rev"); } });
  const fim = () => {
    pintando = false; camArrasto = false;
    const g = gesto; gesto = null; el.classList.remove("rolando"); if (!g || g.tipo === "rolar") return;
    const e = ler(m.id);
    if (g.tipo === "tok") {
      const t = e.tok.find(k => k.i === g.i);
      if (t && g.mexeu) { t.x = Math.min(cols - 0.5, Math.max(0.5, encaixa(t.x, t.s))); t.y = Math.min(rows - 0.5, Math.max(0.5, encaixa(t.y, t.s))); }
      e.med = null; gravar(m.id, e); app.render(true);
    } else if (g.tipo === "medir") {
      e.med = null; gravar(m.id, e); app.render(true);
    } else if (g.tipo === "area") {
      const a = e.area.find(k => k.i === g.i);
      if (a && (a.f === "ret" ? a.x0 === a.x1 || a.y0 === a.y1 : false)) e.area = e.area.filter(k => k !== a); // retângulo sem tamanho
      if (a && a.f === "circ" && !a.t) { const q = Math.round(a.r - 0.5); if (q >= 1) a.t = `${q} q · ${faixa(q).n}`; }
      gravar(m.id, e); app.render(true);
    }
  };
  el.addEventListener("pointerup", fim); el.addEventListener("pointercancel", fim);
  // realce da sala ao passar o mouse no botão dela
  el._dica = i => {
    const s = i == null ? null : salasDe(m)[i];
    if (!s) { dica.hidden = true; return; }
    Object.assign(dica.style, { left: (s.x0 / cols) * 100 + "%", top: (s.y0 / rows) * 100 + "%", width: ((s.x1 - s.x0) / cols) * 100 + "%", height: ((s.y1 - s.y0) / rows) * 100 + "%" });
    dica.hidden = false;
  };
}
document.addEventListener("mouseover", ev => {
  const p = document.getElementById("mp-palco"); if (!p || !p._dica) return;
  const b = ev.target.closest && ev.target.closest("[data-sala]");
  p._dica(b ? +b.dataset.sala : null);
});

function alterar(fn) { const e = ler(ui.sel); fn(e); gravar(ui.sel, e); }

function gerar() {
  const c = ui.conf;
  const res = !c ? "" : c.vazio ? "" : c.erro ? `<div class="err" style="margin-top:10px">${esc(c.erro)}</div>` : c.mapas.map((x, i) => `<div class="card" style="margin-top:10px"><b>${esc(x.o.nome || "(sem nome)")}</b><div class="muted small">${esc(x.resumo)}</div>${x.probs.length ? `<div class="err" style="margin-top:6px">${x.probs.map(esc).join("; ")}</div>` : `<div class="acts"><button class="btn sm hope" data-act="mp-baixar" data-i="${i}">Baixar .json</button></div>`}</div>`).join("");
  return `<section class="card" style="margin-top:16px"><h3>Gerar um mapa novo</h3>
    <ol class="small" style="margin:6px 0 10px;padding-left:20px;line-height:1.5">
      <li>Peça o mapa à IA da história. Ela responde com um bloco <code>json</code> de mapa.</li>
      <li>Copie a <b>resposta inteira</b> e dê dois cliques em <code>gerar-mapa.cmd</code> (na pasta do projeto). Ele lê a área de transferência, confere e desenha.</li>
      <li>O mapa novo aparece aqui. Se o gerador reclamar do JSON, copie a mensagem de erro e devolva à IA.</li>
    </ol>
    <label class="f">Conferir um JSON antes (opcional)<textarea id="mp-json" rows="5" placeholder="Cole aqui a resposta da IA">${esc(ui.texto)}</textarea></label>
    <div class="acts"><button class="btn" data-act="mp-conferir">Conferir</button></div>${res}
    <p class="muted small" style="margin:10px 0 0">Esta conferência é rápida. A validação completa (tipos de objeto, campos, coordenadas) roda no gerador e explica cada erro em português.</p></section>`;
}

let EXTRA = {}; // vindo do Mestre: { tokens: () => html do painel de tokens de ação }
export const aberto = () => !!(ui.sel && ui.idx && achar(ui.sel));
export function aba(extra = {}) {
  EXTRA = extra;
  window.__dhBatMapa = null;
  carregar();
  if (!ui.idx) return `<div class="loading"><div class="spin"></div></div>`;
  const m = ui.sel && achar(ui.sel);
  if (m) { pedirSalas(m); setTimeout(montarPalco, 0); }
  return `${ui.erro ? `<div class="note info" style="margin-bottom:12px">Não consegui ler <code>mapas/index.json</code> (${esc(ui.erro)}). Gere um mapa primeiro.</div>` : ""}${m ? visor(m) : lista()}${m ? "" : gerar()}`;
}

// Notas e recompensas digitadas na coluna da batalha (salvam sem redesenhar).
export function input(k, el) {
  const b = ui.sel && batalhaDoMapa(achar(ui.sel)); if (!b) return;
  if (k === "mp-bnotas") b.notas = el.value; else if (k === "mp-brec") b.recompensas = el.value; else return;
  salvarGM();
}

// Eventos "change" (arquivo de imagem do token).
export async function change(k, el) {
  if (k !== "mp-tk-img") return false;
  const m = achar(ui.sel), t = m && ler(m.id).tok.find(x => x.i === ui.tokSel), f = el.files && el.files[0];
  if (!t || !f) return true;
  try { GM.avatares[refAdv(t)] = await reduzirImagem(f); salvarGM(); toast("Imagem do token salva"); } catch (e) { toast(e.message); }
  app.render(true);
  return true;
}

export async function on(a, el) {
  switch (a) {
    case "mp-abrir": {
      if (ui.ligar) { const b = achaBatalha(ui.ligar); ui.ligar = null; if (b) { ligar(b, el.dataset.id); toast(`“${b.nome || "Batalha"}” ligada a este mapa`); } }
      abrir(el.dataset.id);
      break;
    }
    case "mp-ligar-cancelar": ui.ligar = null; break;
    case "mp-aba-bat": ui.abaBat = el.dataset.v; break;
    case "mp-cdp": {
      const b = batalhaDoMapa(achar(ui.sel)), c = b && (b.contagens || []).find(x => x.id === el.dataset.id); if (!c) return true;
      const i = +el.dataset.i; c.val = c.val === i + 1 ? i : i + 1; salvarGM(); break;
    }
    case "mp-bat-ligar": { const b = achaBatalha(el.dataset.id); if (b) ligar(b, ui.sel); break; }
    case "mp-bat-desligar": { const b = batalhaDoMapa(achar(ui.sel)); if (b && confirm(`Desligar “${b.nome || "Batalha"}” deste mapa? Os tokens continuam no mapa.`)) { delete b.mapa; salvarGM(); } break; }
    case "mp-bat-iniciar": { const b = batalhaDoMapa(achar(ui.sel)); if (b) { b.status = "ativa"; salvarGM(); toast("Batalha iniciada"); } break; }
    case "mp-medo": case "mp-medod": {
      const b = batalhaDoMapa(achar(ui.sel)); if (!b) return true;
      const v = b.medo || 0, i = +el.dataset.i;
      b.medo = a === "mp-medo" ? (v === i + 1 ? i : i + 1) : Math.max(0, Math.min(12, v + +el.dataset.v));
      salvarGM(); break;
    }
    case "mp-bat-todos": {
      const m = achar(ui.sel), b = batalhaDoMapa(m); if (!b) return true;
      const [p, n] = trazerBatalha(m, b);
      toast(`${n} adversário(s)${p ? ` e ${p} jogador(es)` : ""} no mapa`); ui.ferr = "tok";
      break;
    }
    case "mp-bat-sel": {
      const m = achar(ui.sel), b = batalhaDoMapa(m), u = b && b.unidades.find(x => x.id === el.dataset.id); if (!u) return true;
      let t = tokenDaUnidade(ler(m.id), b, u);
      if (!t) {
        const e = ler(m.id), [cx, cy] = centroVista(e, m); t = tokenAdv(b, u);
        const [c] = casasLivres(e, m, cx, cy, [t.s]); if (!c) { toast("Não há espaço livre no mapa"); return true; }
        t.x = c[0]; t.y = c[1]; e.tok.push(t); gravar(m.id, e);
      }
      ui.tokSel = ui.tokSel === t.i ? null : t.i; ui.ferr = "tok";
      break;
    }
    case "mp-bat-revive": { const b = batalhaDaUnidade(el.dataset.id), u = b && b.unidades.find(x => x.id === el.dataset.id); if (u) { u.hp = Math.max(0, u.hpMax - 1); salvarGM(); } break; }
    case "mp-voltar": ui.sel = null; break;
    case "mp-fase": ui.fase = el.dataset.v; alterar(e => { e.fase = ui.fase; }); break;
    case "mp-grade": ui.grade = !ui.grade; alterar(e => { e.grade = ui.grade; }); break;
    case "mp-nv": alterar(e => { e.nevoa.ativa = !e.nevoa.ativa; }); break;
    case "mp-tudo": { const m = achar(ui.sel); alterar(e => { e.nevoa.ativa = true; e.nevoa.rev = (el.dataset.v === "1" ? "1" : "0").repeat(m.grade[0] * m.grade[1]); }); break; }
    case "mp-sala": {
      const m = achar(ui.sel), s = salasDe(m)[+el.dataset.i], [cols, rows] = m.grade; if (!s) return true;
      alterar(e => {
        const arr = celulas(e, cols, rows), idx = [];
        for (let y = Math.max(0, Math.floor(s.y0)); y < Math.min(rows, Math.ceil(s.y1)); y++) for (let x = Math.max(0, Math.floor(s.x0)); x < Math.min(cols, Math.ceil(s.x1)); x++) idx.push(y * cols + x);
        const tudo = idx.every(k => arr[k]);
        idx.forEach(k => { arr[k] = tudo ? 0 : 1; });
        e.nevoa.ativa = true; guardarCelulas(e, arr);
      });
      break;
    }
    case "mp-ferr": ui.ferr = el.dataset.v; if (ui.ferr === "rev" || ui.ferr === "esc") alterar(e => { e.nevoa.ativa = true; }); if (ui.ferr !== "medir" && ler(ui.sel).med) alterar(e => { e.med = null; }); break;
    case "mp-inteiro": alterar(e => { e.inteiro = el.dataset.v === "1"; }); if (ui.ferr === "cam") ui.ferr = "ver"; break;
    case "mp-centro": alterar(e => { e.cam = null; }); break;
    case "mp-af": ui.areaF = el.dataset.v; break;
    case "mp-aq": ui.areaQ = +el.dataset.v; break;
    case "mp-acor": ui.areaCor = +el.dataset.v; break;
    case "mp-area-limpar": alterar(e => { e.area = []; }); break;
    case "mp-med-limpar": alterar(e => { e.med = null; }); break;
    case "mp-tk-bat": {
      const m = achar(ui.sel), b = achaBatalha(el.dataset.id); if (!m || !b) return true;
      const [p, a] = trazerBatalha(m, b);
      toast(p + a ? `${p} jogador(es) e ${a} adversário(s) no mapa` : "Todos dessa batalha já estão no mapa");
      if (p + a) ui.ferr = "tok";
      break;
    }
    case "mp-tk-novo": {
      const pc = el.dataset.v === "pc", nome = prompt(pc ? "Nome do jogador" : "Nome do adversário", pc ? "" : "Adversário");
      if (nome == null) return true;
      const m = achar(ui.sel), e = ler(m.id), [cx, cy] = centroVista(e, m), [[x, y] = [cx, cy]] = casasLivres(e, m, cx, cy, [1]).map(c => c || [cx, cy]);
      const n = nome.trim() || (pc ? "Jogador" : "Adversário"), outros = e.tok.filter(t => t.k === (pc ? "pc" : "adv")).length;
      const t = { i: uid(), k: pc ? "pc" : "adv", n, ab: pc ? iniciais(n) : "", cor: pc ? CORES[(outros + 1) % CORES.length] : CORES[0], s: 1, cond: [], x, y };
      if (!pc) { t.adv = n; t.img = imagemAdv(t, null); }
      e.tok.push(t); gravar(m.id, e); ui.tokSel = t.i; ui.ferr = "tok";
      break;
    }
    case "mp-reset": {
      const m = achar(ui.sel), b = batalhaDoMapa(m); if (!b) return true;
      const sem = el.dataset.v === "sem";
      if (!confirm(sem ? "Reiniciar a batalha e tirar todos os tokens do mapa?" : "Reiniciar a batalha e voltar os tokens à posição inicial?")) return true;
      b.unidades.forEach(u => { u.hp = 0; u.st = 0; u.cond = []; }); b.medo = 0; (b.contagens || []).forEach(c => (c.val = 0)); b.status = "prep"; salvarGM();
      alterar(e => {
        e.alc = null; e.med = null; e.area = [];
        if (sem) e.tok = [];
        else e.tok.forEach(t => { if (t.x0 != null) { t.x = t.x0; t.y = t.y0; } t.cond = []; t.fora = false; t.foco = false; });
      });
      ui.tokSel = null; toast("Batalha reiniciada"); break;
    }
    case "mp-tk-limpar": if (!confirm("Tirar todos os tokens deste mapa?")) return true; alterar(e => { e.tok = []; e.alc = null; e.med = null; }); ui.tokSel = null; break;
    case "mp-tk-cond": case "mp-tk-cond-outra": {
      const nome = a === "mp-tk-cond" ? el.dataset.v : (prompt("Nome da condição") || "").trim();
      if (!nome) return true;
      mudarToken(t => {
        const c = new Set(t.cond || []); c.has(nome) ? c.delete(nome) : c.add(nome); t.cond = [...c];
        const u = t.k === "adv" && vinculo(t);
        if (u) { u.cond = [...t.cond]; salvarGM(); }
      });
      break;
    }
    case "mp-tk-foco": mudarToken((t, e) => { const v = !t.foco; e.tok.forEach(k => { k.foco = false; }); t.foco = v; }); break;
    case "mp-tk-alc": mudarToken((t, e) => { e.alc = e.alc === t.i ? null : t.i; }); break;
    case "mp-tk-fora": mudarToken(t => { t.fora = !t.fora; }); break;
    case "mp-tk-oc": mudarToken(t => { t.oc = !t.oc; }); break;
    case "mp-tk-tam": mudarToken(t => { t.s = +el.dataset.v; t.x = encaixa(t.x, t.s); t.y = encaixa(t.y, t.s); }); break;
    case "mp-tk-cor": mudarToken(t => { t.cor = el.dataset.v; }); break;
    case "mp-visual": GM.tokVisual = el.dataset.v; salvarGM(); break;
    case "mp-tk-img-tirar": { const m = achar(ui.sel), t = ler(m.id).tok.find(k => k.i === ui.tokSel); if (t) { delete GM.avatares[refAdv(t)]; salvarGM(); } break; }
    case "mp-mais": ui.mais = !ui.mais; break;
    case "mp-conds": ui.condsAbertas = !ui.condsAbertas; break;
    case "mp-aba2": ui.aba2 = el.dataset.v; break;
    case "mp-tk-sel": ui.tokSel = el.dataset.v; ui.ferr = "tok"; break;
    case "mp-tk-fechar": ui.tokSel = null; break;
    case "mp-tk-cam": mudarToken((t, e) => { e.cam = { x: t.x, y: t.y }; e.inteiro = false; }); break;
    case "mp-tk-tirar": mudarToken((t, e) => { e.tok = e.tok.filter(k => k !== t); if (e.alc === t.i) e.alc = null; }); ui.tokSel = null; break;
    case "mp-pincel": ui.pincel = +el.dataset.v; break;
    case "mp-tipo": ui.ferr = "marc"; ui.tipo = el.dataset.v; break;
    case "mp-tam": ui.tam = +el.dataset.v; break;
    case "mp-limpar": alterar(e => { e.marc = []; }); break;
    case "mp-zoom": ui.zoom = +el.dataset.v; break;
    case "mp-json": {
      const m = achar(el.dataset.id);
      try { const t = await (await fetch(m.spec, { cache: "no-store" })).text(); await navigator.clipboard.writeText(t); toast("JSON copiado"); } catch { toast("Não consegui copiar"); }
      return true;
    }
    case "mp-conferir": {
      const t = document.getElementById("mp-json");
      ui.texto = t ? t.value : ui.texto; ui.conf = conferir(ui.texto);
      break;
    }
    case "mp-baixar": {
      const o = ui.conf?.mapas?.[+el.dataset.i]?.o; if (!o) return true;
      const nome = String(o.nome || "mapa").normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "mapa";
      const u = URL.createObjectURL(new Blob([JSON.stringify(o, null, 2)], { type: "application/json" }));
      const l = Object.assign(document.createElement("a"), { href: u, download: nome + ".json" }); l.click(); setTimeout(() => URL.revokeObjectURL(u), 1000);
      return true;
    }
    default: return false;
  }
  app.render(true);
  return true;
}

// Camadas de combate do mapa, desenhadas igual na aba Mapas (mestre) e no projetor:
// tokens digitais (jogadores e adversários), áreas marcadas, régua de distância e anéis de alcance.
// Tudo vem do estado compartilhado (js/mapa-estado.js): e.tok, e.area, e.med, e.alc. Coordenadas em quadrados da grade.
// Sem dependências do site (o projetor importa só isto e o mapa-estado), por isso as cores são literais.
import { emblema } from "./emblemas.js";

// Regra opcional "Defined Ranges" do livro (grade de 1 polegada = 2,5 cm): até 1, 3, 6 e 12 quadrados; 13+ é Muito Longe.
export const ALCANCES = [
  { q: 1, n: "Corpo a Corpo", c: "#ff5a5a" },
  { q: 3, n: "Muito Perto", c: "#ffa53a" },
  { q: 6, n: "Perto", c: "#ffe14a" },
  { q: 12, n: "Longe", c: "#6fd3ff" },
  { q: Infinity, n: "Muito Longe", c: "#b9a7ff" },
];
// Distância em quadrados entre dois pontos/tokens, de borda a borda (token grande conta a partir da beirada).
// Euclidiana arredondada: um passo na diagonal vale 1, dois valem 3 (como a régua mostra na mesa).
export function distancia(a, b) {
  const d = Math.hypot(a.x - b.x, a.y - b.y) - ((a.s || 1) - 1) / 2 - ((b.s || 1) - 1) / 2;
  return Math.max(0, Math.round(d));
}
export const faixa = q => ALCANCES.find(a => q <= a.q);

// As 3 condições do livro e as de efeitos mais comuns (mesmos nomes de CONDICOES/CONDICOES_EXTRA em js/gm.js).
// Qualquer outra (texto livre) aparece cinza com a inicial.
export const CONDS = [
  { n: "Vulnerável", c: "#e5484d" }, { n: "Contido", c: "#e0a800" }, { n: "Oculto", c: "#8e7bff" },
  { n: "Em Chamas", c: "#ff7a1a" }, { n: "Adormecido", c: "#5aa9e6" }, { n: "Atordoado", c: "#e6e65a" },
  { n: "Amaldiçoado", c: "#b04de0" }, { n: "Enfeitiçado", c: "#ff6fd8" },
];
const corCond = n => (CONDS.find(c => c.n === n) || { c: "#9aa0a6" }).c;
export const CORES = ["#e5484d", "#3e9bff", "#3ecf6e", "#ffc53d", "#a66bff", "#ff8a3d", "#2ed3c6", "#ff5fa8"];

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const r2 = v => Math.round(v * 100) / 100;

// SVG das áreas, anéis de alcance e régua, por cima do mapa e por baixo dos tokens.
export function camadasSvg(e, cols, rows, { mestre = false } = {}) {
  let s = "";
  for (const a of e.area) {
    const c = a.cor || CORES[0];
    if (a.f === "ret") s += `<rect x="${r2(Math.min(a.x0, a.x1))}" y="${r2(Math.min(a.y0, a.y1))}" width="${r2(Math.abs(a.x1 - a.x0))}" height="${r2(Math.abs(a.y1 - a.y0))}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="3" vector-effect="non-scaling-stroke" class="cm-area"/>`;
    else s += `<circle cx="${r2(a.x)}" cy="${r2(a.y)}" r="${r2(a.r)}" fill="${c}" fill-opacity=".22" stroke="${c}" stroke-width="3" vector-effect="non-scaling-stroke" class="cm-area"/>`;
    if (a.t) {
      const [tx, ty] = a.f === "ret" ? [(a.x0 + a.x1) / 2, Math.min(a.y0, a.y1) + 0.75] : [a.x, a.y - a.r + 0.75];
      s += `<text x="${r2(tx)}" y="${r2(ty)}" class="cm-txt">${esc(a.t)}</text>`;
    }
  }
  const alvo = e.alc && e.tok.find(t => t.i === e.alc);
  if (alvo && (mestre || !alvo.oc)) {
    const raio = q => q + 0.5 + ((alvo.s || 1) - 1) / 2;
    [...ALCANCES].slice(0, 4).reverse().forEach(a => {
      s += `<circle cx="${r2(alvo.x)}" cy="${r2(alvo.y)}" r="${r2(raio(a.q))}" fill="${a.c}" fill-opacity=".07" stroke="${a.c}" stroke-width="2" stroke-dasharray="7 5" vector-effect="non-scaling-stroke" class="cm-anel"/>`;
      s += `<text x="${r2(alvo.x)}" y="${r2(alvo.y - raio(a.q) + 0.55)}" class="cm-txt cm-alc" fill="${a.c}">${a.n}</text>`;
    });
  }
  const m = e.med;
  if (m) {
    const q = distancia({ x: m.x0, y: m.y0, s: m.s0 }, { x: m.x1, y: m.y1, s: m.s1 }), f = faixa(q);
    s += `<line x1="${r2(m.x0)}" y1="${r2(m.y0)}" x2="${r2(m.x1)}" y2="${r2(m.y1)}" stroke="#000" stroke-opacity=".55" stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke"/>`;
    s += `<line x1="${r2(m.x0)}" y1="${r2(m.y0)}" x2="${r2(m.x1)}" y2="${r2(m.y1)}" stroke="${f.c}" stroke-width="3.5" stroke-dasharray="10 6" stroke-linecap="round" vector-effect="non-scaling-stroke" class="cm-regua"/>`;
    s += `<circle cx="${r2(m.x0)}" cy="${r2(m.y0)}" r=".18" fill="${f.c}"/><circle cx="${r2(m.x1)}" cy="${r2(m.y1)}" r=".22" fill="${f.c}" class="cm-alvo"/>`;
    s += `<text x="${r2(m.x1)}" y="${r2(m.y1 - 0.55)}" class="cm-txt cm-med" fill="${f.c}">${q} ${q === 1 ? "quadrado" : "quadrados"} · ${f.n}</text>`;
  }
  // --t: atraso negativo = tempo atual, para as animações (área pulsando, régua) seguirem do mesmo ponto quando o SVG é refeito.
  const t = typeof performance !== "undefined" ? Math.round(performance.now()) : 0;
  return s ? `<svg class="cm" viewBox="0 0 ${cols} ${rows}" preserveAspectRatio="none" aria-hidden="true" style="--t:-${t}ms">${s}</svg>` : "";
}

// Tokens. mestre: mostra os ocultos (tracejados) e os escondidos pela névoa. revelado(x, y): célula visível no projetor.
// Condições com efeito visual próprio no token (classe CSS cd-*).
const COND_FX = { "Em Chamas": "chamas", Vulnerável: "vuln", Oculto: "oculto", Atordoado: "atordoado", Contido: "contido", Adormecido: "dormindo", Amaldiçoado: "maldito", Enfeitiçado: "feitico" };
// Tokens que já apareceram nesta janela: os novos entram com animação, os outros não piscam a cada redesenho.
const vistos = new Set();
const attr = (k, v) => (v ? ` data-${k}="${esc(v)}"` : "");

function tokenItens(e, cols, rows, { mestre = false, revelado = null, sel = null, arrasto = null } = {}) {
  return e.tok.map(t => {
    const coberto = revelado && t.k !== "pc" && !revelado(t.x, t.y);
    if (!mestre && (t.oc || coberto)) return null;
    const conds = [...new Set([...(t.cond || []), ...(t.condF || [])])];
    const cor = t.cor || (t.k === "pc" ? CORES[1] : CORES[0]);
    const temCl = t.k === "pc" && t.cl && emblema(t.cl);
    const miolo = t.img ? `<span class="mtk-img" style="background-image:url('${esc(t.img)}')"></span>`
      : temCl ? emblema(t.cl) : `<span class="mtk-ab">${esc(t.ab || (t.n || "?").slice(0, 2))}</span>`;
    const num = t.img && t.ab && t.k !== "pc" ? `<span class="mtk-num">${esc(t.ab)}</span>` : "";
    const selo = t.img && temCl ? `<span class="mtk-cl">${emblema(t.cl)}</span>` : "";
    const gema = t.k === "pc" && t.anc ? `<span class="mtk-gema" title="${esc(t.anc)}"></span>` : "";
    const pips = conds.length ? `<span class="mtk-cond">${conds.slice(0, 4).map(c => `<i style="background:${corCond(c)}" title="${esc(c)}">${esc(c[0])}</i>`).join("")}</span>` : "";
    const pv = mestre && t.pv ? `<span class="mtk-pv" title="PV ${t.pv[1] - t.pv[0]}/${t.pv[1]}"><i style="width:${Math.max(0, (1 - t.pv[0] / t.pv[1]) * 100)}%"></i></span>` : "";
    const novo = !vistos.has(t.i); vistos.add(t.i);
    const fx = conds.map(c => COND_FX[c]).filter(Boolean).map(c => "cd-" + c);
    const cls = ["mtk", "mtk-" + t.k, t.fora ? "fora" : "", t.foco ? "foco" : "", t.oc ? "oc" : "", coberto ? "coberto" : "", sel === t.i ? "sel" : "", novo ? "novo" : "", arrasto === t.i ? "arrastando" : "", ...fx].filter(Boolean).join(" ");
    const dados = t.k === "pc" ? attr("cl", t.cl) + attr("anc", t.anc) + attr("com", t.com) : attr("tipo", t.tipo);
    const pos = `left:${(t.x / cols) * 100}%;top:${(t.y / rows) * 100}%;`;
    return { i: t.i, pos, html: `<div class="${cls}" data-tk="${esc(t.i)}"${dados} style="POS;width:${(((t.s || 1) * 0.9) / cols) * 100}%;--tk:${cor}">
      <span class="mtk-aro"></span><span class="mtk-disco">${miolo}<span class="mtk-tex"></span></span>${num}${selo}${gema}${pips}${pv}<span class="mtk-fx"></span><span class="mtk-nome">${esc(t.n || "")}</span></div>` };
  }).filter(Boolean);
}
export function tokensHtml(e, cols, rows, opts = {}) {
  return tokenItens(e, cols, rows, opts).map(k => k.html.replace("POS;", k.pos)).join("");
}
// Atualiza os tokens dentro de el sem recriar os que não mudaram: só a posição anda.
// Recriar a cada movimento reiniciava as animações (moldura girando, halo…) e o token "tremia" no projetor.
export function atualizarTokens(el, e, cols, rows, opts = {}) {
  const itens = tokenItens(e, cols, rows, opts), atuais = new Map();
  for (const n of [...el.children]) atuais.set(n.dataset.tk, n);
  let ant = null;
  for (const k of itens) {
    let n = atuais.get(k.i);
    const chave = k.html.replace(/ novo(?=[" ])/, "");
    if (!n || n._chave !== chave) {
      const tmp = document.createElement("div"); tmp.innerHTML = k.html.replace("POS;", k.pos);
      const novo = tmp.firstElementChild; novo._chave = chave;
      if (n) n.replaceWith(novo); n = novo;
    } else if (n._pos !== k.pos) n.setAttribute("style", n.getAttribute("style").replace(/^left:[^;]*;top:[^;]*;/, k.pos));
    n._pos = k.pos;
    atuais.delete(k.i);
    if (n.previousElementSibling !== ant || n.parentNode !== el) { if (ant) ant.after(n); else el.prepend(n); }
    ant = n;
  }
  atuais.forEach(n => n.remove());
}

// Token mais próximo de um ponto (para clicar/arrastar), ou null.
export function tokenEm(e, x, y, { mestre = true } = {}) {
  let melhor = null, d0 = Infinity;
  for (const t of e.tok) {
    if (!mestre && t.oc) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    if (d <= Math.max(0.55, (t.s || 1) * 0.5) && d < d0) { d0 = d; melhor = t; }
  }
  return melhor;
}
// Centro de casa para um token de tamanho s (ímpar: meio do quadrado; par: cruzamento das linhas).
export const encaixa = (v, s) => ((s || 1) % 2 ? Math.floor(v) + 0.5 : Math.round(v));
export function areaEm(e, x, y) {
  for (let i = e.area.length - 1; i >= 0; i--) {
    const a = e.area[i];
    if (a.f === "ret" ? x >= Math.min(a.x0, a.x1) && x <= Math.max(a.x0, a.x1) && y >= Math.min(a.y0, a.y1) && y <= Math.max(a.y0, a.y1) : Math.hypot(a.x - x, a.y - y) <= a.r) return i;
  }
  return -1;
}

// ---------- token próprio de adversário (gerado, sem imagem) ----------
// Fundo pela categoria (humanoides, animais...), símbolo da categoria e borda pela função (Solo dourado, Líder roxo...).
const CAT_ARTE = {
  humanoides: ["#6a5236", '<circle cx="32" cy="23" r="9"/><path d="M15 51c2-11 9-16 17-16s15 5 17 16"/>'],
  animais: ["#6e5a22", '<ellipse cx="32" cy="41" rx="10" ry="8.5"/><circle cx="19" cy="29" r="4.2"/><circle cx="27" cy="20" r="4.2"/><circle cx="37" cy="20" r="4.2"/><circle cx="45" cy="29" r="4.2"/>'],
  monstros: ["#2f5a35", '<path d="M13 17c9 7 29 7 38 0-2 17-8 29-19 31C21 46 15 34 13 17z"/><path d="m23 26 3.5 9 3.5-9M34 26l3.5 9 3.5-9"/>'],
  "mortos-vivos": ["#4b4560", '<path d="M18 31a14 14 0 0 1 28 0v6l-4 4v6H22v-6l-4-4z"/><circle cx="26" cy="32" r="3.6"/><circle cx="38" cy="32" r="3.6"/><path d="M28 47v4M32 47v4M36 47v4"/>'],
  espiritos: ["#22565f", '<path d="M18 51V29a14 14 0 0 1 28 0v22l-5-4-4.5 4-4.5-4-4.5 4-4.5-4z"/><circle cx="27" cy="29" r="2.6"/><circle cx="37" cy="29" r="2.6"/>'],
  constructos: ["#6b4a2c", '<circle cx="32" cy="32" r="8"/><path d="M32 12v8M32 44v8M12 32h8M44 32h8M18 18l6 6M40 40l6 6M46 18l-6 6M24 40l-6 6"/>'],
  "": ["#3d3946", '<path d="m20 44 24-24M44 44 20 20M17 47l6-6M47 47l-6-6"/>'],
};
export const COR_TIPO = { Solo: "#ffc53d", Leader: "#a66bff", Bruiser: "#c0392b", Minion: "#9aa0a6", Ranged: "#3e9bff", Skulk: "#2ed3c6", Support: "#3ecf6e", Standard: "#e5484d", Horde: "#ff8a3d", Social: "#ff5fa8" };
export function tokenArte(cat) {
  const [cor, glifo] = CAT_ARTE[cat] || CAT_ARTE[""];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="g" cx=".5" cy=".38" r=".7"><stop offset="0" stop-color="${cor}"/><stop offset="1" stop-color="#14121a"/></radialGradient></defs><rect width="64" height="64" fill="url(#g)"/><g fill="none" stroke="#f3ead9" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" transform="translate(6.4 6.4) scale(.8)">${glifo}</g></svg>`;
  return "data:image/svg+xml," + encodeURIComponent(svg);
}

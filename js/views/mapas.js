// Aba "Mapas": galeria dos battlemaps gerados (python -m mapa) e conferência do JSON que a IA entrega.
import { esc, icon, toast, uid } from "../util.js";
import { app } from "../main.js";
import { TIPOS, VARIANTES, imgMarc, ler, gravar, ouvir, celulas, guardarCelulas, desenharNevoa, marcadoresHtml, tela, camera, TELA, reveladoEm } from "../mapa-estado.js";
import { camadasSvg, tokensHtml, tokenEm, encaixa, areaEm, distancia, faixa, CONDS, CORES, ALCANCES } from "../mapa-camadas.js";
import { soBatalhas, achaBatalha, salvarGM, naMesaAtiva } from "../gm.js";
import { S, fichasDaMesa } from "../store.js";
import { FIGURAS, valido as mkValido } from "../marcadores.js";

// ferr: "ver" | "rev" (pincel que revela) | "esc" (pincel que esconde) | "marc" (põe marcador) | "apagar" (tira marcador ou área)
//       | "cam" (move a câmera do projetor) | "tok" (seleciona e arrasta tokens) | "medir" (régua) | "area" (marca área)
const ui = { idx: null, erro: "", sel: null, fase: null, grade: false, zoom: 1, texto: "", conf: null, ferr: "ver", tipo: "fogo", tam: 1, pincel: 0, salas: {},
  tokSel: null, areaF: "circ", areaQ: 0, areaCor: 0 };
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
  return `<div class="mapa-lista">${ms.map(m => `<button class="mapa-card" data-act="mp-abrir" data-id="${esc(m.id)}"><img src="${esc(m.thumb)}" alt="" loading="lazy"><span class="mc-t"><b>${esc(m.nome)}</b><small>${m.grade[0]}×${m.grade[1]} · ${m.fases.length} fase${m.fases.length > 1 ? "s" : ""}</small></span></button>`).join("")}</div>`;
}

function visor(m) {
  const f = m.fases.find(x => x.id === ui.fase) || m.fases[0];
  const [cols, rows] = m.grade;
  return `<div class="acts" style="margin:0 0 10px;justify-content:space-between;align-items:center"><button class="btn sm ghost" data-act="mp-voltar">← Todos os mapas</button><span class="muted small">${esc(cmTxt(m))}</span></div>
  <h2 style="margin:0 0 4px">${esc(m.nome)}</h2>${m.descricao ? `<p class="muted" style="margin:0 0 10px">${esc(m.descricao)}</p>` : ""}
  <div class="scroll-x" style="margin-bottom:10px">
    ${m.fases.length > 1 ? m.fases.map(x => `<button class="chip${x.id === f.id ? " on" : ""}" data-act="mp-fase" data-v="${esc(x.id)}">${esc(x.nome)}</button>`).join("") : ""}
    <button class="chip${ui.grade ? " on" : ""}" aria-pressed="${ui.grade}" data-act="mp-grade">Grade</button>
    ${[[1, "Ajustar"], [1.6, "160%"], [2.4, "240%"]].map(([z, n]) => `<button class="chip${ui.zoom === z ? " on" : ""}" data-act="mp-zoom" data-v="${z}">${n}</button>`).join("")}
  </div>
  ${painel(m)}
  <div class="mapa-vista"><div class="mapa-img" id="mp-palco" data-ferr="${ui.ferr}" style="width:${ui.zoom * 100}%"><img src="${esc(f.imagem)}" alt="${esc(m.nome)}"><div class="marcs"></div><div class="cm-wrap"></div><canvas class="nv"></canvas>${ui.grade ? `<div class="mapa-gr" style="background-size:calc(100% / ${cols}) calc(100% / ${rows})"></div>` : ""}<div class="mtks"></div><div class="sala-dica" hidden></div><div class="cam-dica" hidden></div></div></div>${painelToken(m)}
  <div class="acts"><a class="btn hope" href="projetor.html?mapa=${encodeURIComponent(m.id)}&fase=${encodeURIComponent(f.id)}${ui.grade ? "&grade=1" : ""}" target="dh-projetor" title="Abre só o mapa, sem o site, para arrastar ao projetor. Na nova janela: F = tela cheia.">Projetar em tela cheia</a><a class="btn" href="${esc(f.imagem)}" download="${esc(m.id)}-${esc(f.id)}.jpg">${icon("copy")} Baixar imagem</a><button class="btn ghost" data-act="mp-json" data-id="${esc(m.id)}">Copiar JSON do mapa</button></div>
  <p class="muted small" style="margin-top:8px">Para imprimir no tamanho real, use os PNG de alta resolução em <code>mapas-hd/${esc(m.id)}/</code> (já com o DPI certo, com e sem grade).</p>`;
}

// ---------- mesa ao vivo: névoa de guerra e marcadores ----------
function salasDe(m) {
  const sp = ui.salas[m.id];
  return (sp ? sp.estruturas || [] : []).filter(x => x.tipo === "sala" && isFinite(x.x0) && isFinite(x.x1)).map((x, i) => ({ ...x, rot: x.nome || `Sala ${i + 1}${x.piso ? " · " + x.piso : ""}` }));
}
function painel(m) {
  const e = ler(m.id), nv = e.nevoa.ativa, salas = salasDe(m);
  const fb = (f, n, t) => `<button class="chip${ui.ferr === f ? " on" : ""}" data-act="mp-ferr" data-v="${f}"${t ? ` title="${esc(t)}"` : ""}>${n}</button>`;
  const t = tela();
  const calibrar = `projetor.html?mapa=${encodeURIComponent(m.id)}&calibrar=1`;
  let proj;
  if (!t) proj = `<div class="muted small" style="margin-bottom:4px">Projetor: <b>escala não calibrada</b> — o mapa aparece encaixado na tela e o tamanho do quadrado muda de mapa para mapa.</div>
    <div class="scroll-x"><a class="chip on" href="${calibrar}" target="dh-projetor">Calibrar escala dos tokens</a></div>`;
  else {
    const k = camera(e, m, t);
    proj = `<div class="muted small" style="margin-bottom:4px">Projetor: ${e.inteiro ? "<b>mapa inteiro</b> (fora de escala)" : `<b>escala real</b> (1 quadrado = 2,5 cm) · aparecem ${Math.floor(k.vw)}×${Math.floor(k.vh)} de ${m.grade[0]}×${m.grade[1]} quadrados — o retângulo tracejado no mapa`}</div>
    <div class="scroll-x"><button class="chip${e.inteiro ? "" : " on"}" data-act="mp-inteiro" data-v="0">Escala real</button><button class="chip${e.inteiro ? " on" : ""}" data-act="mp-inteiro" data-v="1">Mapa inteiro</button>
      ${e.inteiro ? "" : `${fb("cam", "Mover câmera", "Toque ou arraste no mapa para escolher o que o projetor mostra")}<button class="chip" data-act="mp-centro">Centralizar</button>`}
      <a class="chip" href="${calibrar}" target="dh-projetor">Recalibrar</a></div>`;
  }
  return `<details class="card" open style="margin:0 0 10px;padding:10px 12px"><summary style="cursor:pointer;font-weight:700">Mesa ao vivo <span class="muted small" style="font-weight:400">— o que você faz aqui aparece na janela do projetor</span></summary>
    <div style="margin-top:8px">${proj}</div>
    <div style="margin-top:10px">${secaoTokens(m, e)}</div>
    <div style="margin-top:10px"><div class="muted small" style="margin-bottom:4px">Névoa de guerra (esconde partes do mapa dos jogadores; você continua vendo, escurecido)</div>
    <div class="scroll-x"><button class="chip${nv ? " on" : ""}" aria-pressed="${nv}" data-act="mp-nv">Névoa ${nv ? "ligada" : "desligada"}</button>
      ${nv ? `<button class="chip" data-act="mp-tudo" data-v="1">Revelar tudo</button><button class="chip" data-act="mp-tudo" data-v="0">Esconder tudo</button>` : ""}</div>
    ${nv && salas.length ? `<div class="scroll-x" style="margin-top:6px"><span class="muted small" style="align-self:center">Salas:</span>${salas.map((s, i) => `<button class="chip" data-act="mp-sala" data-sala="${i}" data-i="${i}">${esc(s.rot)}</button>`).join("")}</div>` : ""}
    <div class="muted small" style="margin:8px 0 4px">Ferramenta</div>
    <div class="scroll-x">${fb("ver", "Só ver", "Rolar o mapa sem alterar nada")}${fb("tok", "Tokens", "Toque num token para escolher; arraste para mover (mostra a distância andada)")}${fb("medir", "Medir distância", "Arraste de um ponto ou token até outro: mostra quadrados e o alcance (aparece no projetor)")}${fb("area", "Marcar área", "Círculo ou retângulo na mesa: explosão, nuvem, zona perigosa")}${fb("rev", "Revelar", "Pinte em cima do mapa para mostrar")}${fb("esc", "Esconder", "Pinte em cima do mapa para esconder")}${fb("apagar", "Apagar marcador", "Clique num marcador para tirar")}</div>
    ${ui.ferr === "area" ? `<div class="scroll-x" style="margin-top:6px"><button class="chip${ui.areaF === "circ" ? " on" : ""}" data-act="mp-af" data-v="circ">Círculo</button><button class="chip${ui.areaF === "ret" ? " on" : ""}" data-act="mp-af" data-v="ret">Retângulo</button>
      ${ui.areaF === "circ" ? [[0, "Raio livre (arraste)"], [1, "Corpo a Corpo"], [3, "Muito Perto"], [6, "Perto"]].map(([q, n]) => `<button class="chip${ui.areaQ === q ? " on" : ""}" data-act="mp-aq" data-v="${q}">${n}</button>`).join("") : ""}</div>
      <div class="scroll-x" style="margin-top:6px"><span class="muted small" style="align-self:center">Cor:</span>${CORES.slice(0, 6).map((c, i) => `<button class="chip${ui.areaCor === i ? " on" : ""}" data-act="mp-acor" data-v="${i}" aria-label="cor ${i + 1}"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c}"></span></button>`).join("")}</div>` : ""}
    ${ui.ferr === "rev" || ui.ferr === "esc" ? `<div class="scroll-x" style="margin-top:6px"><span class="muted small" style="align-self:center">Pincel:</span>${[[0, "1×1"], [1, "3×3"], [2, "5×5"]].map(([r, n]) => `<button class="chip${ui.pincel === r ? " on" : ""}" data-act="mp-pincel" data-v="${r}">${n}</button>`).join("")}</div>` : ""}
    <div class="muted small" style="margin:8px 0 4px">Marcadores (escolha e toque no mapa)</div>
    <div class="scroll-x">${TIPOS.map(x => `<button class="chip${ui.ferr === "marc" && ui.tipo === x.t ? " on" : ""}" data-act="mp-tipo" data-v="${x.t}"><img class="mi" src="${imgMarc(x.t)}" alt="" width="22" height="22"> ${x.n}</button>`).join("")}</div>
    <div class="scroll-x" style="margin-top:6px"><span class="muted small" style="align-self:center">Tamanho:</span>${[1, 2, 3].map(t => `<button class="chip${ui.tam === t ? " on" : ""}" data-act="mp-tam" data-v="${t}">${t}×${t}</button>`).join("")}<button class="chip" data-act="mp-limpar">Limpar marcadores (${e.marc.length})</button></div></div></details>`;
}

// ---------- tokens digitais ----------
const HEX = /^#[0-9a-f]{6}$/i;
const iniciais = n => String(n || "?").trim().split(/\s+/).slice(0, 2).map(p => p[0]).join("").toUpperCase();
const batalhasRecentes = () => soBatalhas().filter(naMesaAtiva).sort((a, b) => (b.criadaEm || 0) - (a.criadaEm || 0)).slice(0, 8);

function secaoTokens(m, e) {
  const bs = batalhasRecentes();
  return `<div class="muted small" style="margin-bottom:4px">Tokens digitais (jogadores e adversários): ficam presos ao mapa quando a câmera anda</div>
    <div class="scroll-x">${bs.length ? `<span class="muted small" style="align-self:center">Trazer da batalha:</span>${bs.map(b => `<button class="chip" data-act="mp-tk-bat" data-id="${esc(b.id)}" title="Jogadores da mesa vinculada e adversários da batalha">${esc(b.nome || "Batalha")}</button>`).join("")}` : `<span class="muted small" style="align-self:center">Nenhuma batalha nesta mesa.</span>`}</div>
    <div class="scroll-x" style="margin-top:6px"><button class="chip" data-act="mp-tk-novo" data-v="pc">+ Jogador</button><button class="chip" data-act="mp-tk-novo" data-v="adv">+ Adversário</button>
      ${e.tok.length ? `<button class="chip" data-act="mp-tk-limpar">Tirar todos os tokens (${e.tok.length})</button>` : ""}
      ${e.area.length ? `<button class="chip" data-act="mp-area-limpar">Apagar áreas (${e.area.length})</button>` : ""}
      ${e.med ? `<button class="chip" data-act="mp-med-limpar">Apagar régua</button>` : ""}</div>`;
}

function painelToken(m) {
  const e = ler(m.id), t = ui.tokSel && e.tok.find(k => k.i === ui.tokSel);
  if (!t) return "";
  const u = vinculo(t), conds = t.cond || [];
  const ch = (act, on, txt, extra = "") => `<button class="chip${on ? " on" : ""}" data-act="${act}"${extra}>${txt}</button>`;
  const outros = e.tok.filter(k => k.i !== t.i && !k.oc).map(k => ({ k, q: distancia(t, k) })).sort((a, b) => a.q - b.q).slice(0, 6);
  return `<div class="card" style="margin:10px 0;padding:10px 12px;border-color:${esc(t.cor || "#5fd3ff")}">
    <div class="acts" style="margin:0 0 6px;justify-content:space-between;align-items:center"><b>${esc(t.n || "Token")}</b><span class="muted small">${t.k === "pc" ? "Jogador" : "Adversário"}${u ? " · ligado à " + (t.k === "pc" ? "ficha" : "batalha") : ""}</span></div>
    <div class="scroll-x"><span class="muted small" style="align-self:center">Condições:</span>${CONDS.map(c => ch("mp-tk-cond", conds.includes(c.n), `<span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:${c.c};margin-right:4px"></span>${esc(c.n)}`, ` data-v="${esc(c.n)}"`)).join("")}
      ${conds.filter(c => !CONDS.some(k => k.n === c)).map(c => ch("mp-tk-cond", true, esc(c), ` data-v="${esc(c)}"`)).join("")}<button class="chip" data-act="mp-tk-cond-outra">+ outra</button></div>
    ${(t.condF || []).length ? `<div class="muted small" style="margin-top:4px">Da ficha do jogador: ${t.condF.map(esc).join(", ")}</div>` : ""}
    <div class="scroll-x" style="margin-top:6px">${ch("mp-tk-foco", t.foco, "Holofote", ' title="Destaca quem está agindo agora"')}${ch("mp-tk-alc", e.alc === t.i, "Mostrar alcances", ' title="Anéis de Corpo a Corpo, Muito Perto, Perto e Longe"')}
      ${t.k === "adv" ? ch("mp-tk-fora", t.fora, "Derrotado", u ? ' title="Vem dos PV da batalha; marcar aqui só vale até a batalha mudar"' : "") : ""}${ch("mp-tk-oc", t.oc, "Escondido dos jogadores")}
      <button class="chip" data-act="mp-tk-cam">Câmera aqui</button><button class="chip" data-act="mp-tk-tirar">Tirar do mapa</button></div>
    <div class="scroll-x" style="margin-top:6px"><span class="muted small" style="align-self:center">Tamanho:</span>${[1, 2, 3].map(n => ch("mp-tk-tam", (t.s || 1) === n, `${n}×${n}`, ` data-v="${n}"`)).join("")}
      <span class="muted small" style="align-self:center;margin-left:8px">Cor:</span>${CORES.map(c => `<button class="chip${t.cor === c ? " on" : ""}" data-act="mp-tk-cor" data-v="${c}" aria-label="cor"><span style="display:inline-block;width:14px;height:14px;border-radius:50%;background:${c}"></span></button>`).join("")}</div>
    ${outros.length ? `<div class="muted small" style="margin-top:8px">Distâncias: ${outros.map(o => `<b>${esc(o.k.n)}</b> ${o.q} q (${faixa(o.q).n})`).join(" · ")}</div>` : ""}
  </div>`;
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
    const v = vinculo(t); if (!v) continue;
    if (t.k === "adv") {
      const fora = v.hp >= v.hpMax;
      if (fora !== !!t.fora || !igual(t.cond, v.cond) || v.name !== t.n) { t.fora = fora; t.cond = [...(v.cond || [])]; t.n = v.name; mudou = true; }
    } else {
      const c = (v.data && v.data.st && v.data.st.cond) || [];
      if (!igual(t.condF, c)) { t.condF = [...c]; mudou = true; }
    }
  }
  if (mudou) gravar(m.id, e);
}

// Casas livres perto de (cx, cy), em espiral, para não empilhar tokens novos.
function casasLivres(e, m, cx, cy, n) {
  const [cols, rows] = m.grade, ocup = new Set(e.tok.map(t => Math.floor(t.x) + ":" + Math.floor(t.y))), out = [];
  for (let r = 0; out.length < n && r < Math.max(cols, rows); r++)
    for (let dy = -r; dy <= r && out.length < n; dy++) for (let dx = -r; dx <= r && out.length < n; dx++) {
      if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
      const x = Math.floor(cx) + dx, y = Math.floor(cy) + dy, k = x + ":" + y;
      if (x < 0 || y < 0 || x >= cols || y >= rows || ocup.has(k)) continue;
      ocup.add(k); out.push([x + 0.5, y + 0.5]);
    }
  return out;
}
const centroVista = (e, m) => { const t = tela(); if (t && !e.inteiro) { const k = camera(e, m, t); return [k.x, k.y]; } return [m.grade[0] / 2, m.grade[1] / 2]; };
const tokenPc = (f, i) => { const pc = f.data || {}; return { i: uid(), k: "pc", ref: f.id, n: pc.nome || f.nome || "Jogador", ab: iniciais(pc.nome || f.nome), cl: pc.classe || "", cor: HEX.test(pc.cor || "") ? pc.cor : CORES[(i + 1) % CORES.length], s: 1, cond: [] }; };
const tokenAdv = (b, u) => ({ i: uid(), k: "adv", ref: u.id, bat: b.id, n: u.name, img: mkValido(u.mk) ? FIGURAS[u.mk.f].img : "", ab: mkValido(u.mk) ? String(u.mk.n) : iniciais(u.name), cor: CORES[0], s: 1, cond: [...(u.cond || [])], fora: u.hp >= u.hpMax });

function trazerBatalha(m, b) {
  const e = ler(m.id), [cx, cy] = centroVista(e, m);
  const tem = new Set(e.tok.map(t => t.ref).filter(Boolean));
  const pcs = (b.mesa ? fichasDaMesa(b.mesa) : []).filter(f => !tem.has(f.id)).map(tokenPc);
  const advs = b.unidades.filter(u => !tem.has(u.id)).map(u => tokenAdv(b, u));
  casasLivres(e, m, cx - 4, cy, pcs.length).forEach(([x, y], i) => Object.assign(pcs[i], { x, y }));
  casasLivres(e, m, cx + 4, cy, advs.length).forEach(([x, y], i) => Object.assign(advs[i], { x, y }));
  e.tok.push(...pcs.filter(t => isFinite(t.x)), ...advs.filter(t => isFinite(t.x)));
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
  const desenhar = () => {
    const e = ler(m.id); desenharNevoa(cv, e, cols, rows, 0.62); mk.innerHTML = marcadoresHtml(e, cols, rows); desenharCam();
    cmEl.innerHTML = camadasSvg(e, cols, rows, { mestre: true });
    tkEl.innerHTML = tokensHtml(e, cols, rows, { mestre: true, revelado: reveladoEm(e, cols, rows), sel: ui.tokSel });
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
  let pintando = false, camArrasto = false, gesto = null;
  el.addEventListener("pointerdown", ev => {
    if (ui.ferr === "ver" || ev.button > 0) return;
    const [x, y] = pos(ev), e = ler(m.id);
    if (ui.ferr === "tok") {
      const t = tokenEm(e, x, y);
      if (!t) { if (ui.tokSel) { ui.tokSel = null; app.render(true); } return; }
      gesto = { tipo: "tok", i: t.i, x0: t.x, y0: t.y, s: t.s || 1, mexeu: false };
      el.setPointerCapture(ev.pointerId);
      if (ui.tokSel !== t.i) { ui.tokSel = t.i; desenhar(); }
    } else if (ui.ferr === "medir") {
      const t = tokenEm(e, x, y), x0 = t ? t.x : encaixa(x, 1), y0 = t ? t.y : encaixa(y, 1);
      gesto = { tipo: "medir", x0, y0, s0: t ? t.s || 1 : 1 };
      e.med = { x0, y0, x1: x0, y1: y0, s0: gesto.s0, s1: 1 }; gravar(m.id, e); desenhar(); el.setPointerCapture(ev.pointerId);
    } else if (ui.ferr === "area") {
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
    } else if (ui.ferr === "cam") { camArrasto = true; el.setPointerCapture(ev.pointerId); apontarCam(x, y); }
    else if (ui.ferr === "rev" || ui.ferr === "esc") { pintando = true; el.setPointerCapture(ev.pointerId); pintar(x, y, ui.ferr === "rev"); }
    else if (ui.ferr === "marc") {
      const s = ui.tam, px = s % 2 ? Math.floor(x) + 0.5 : Math.round(x), py = s % 2 ? Math.floor(y) + 0.5 : Math.round(y);
      e.marc.push({ i: Date.now() + "-" + ++marcaId, t: ui.tipo, v: 1 + Math.floor(Math.random() * VARIANTES), x: px, y: py, s });
      gravar(m.id, e); desenhar();
    } else if (ui.ferr === "apagar") {
      let melhor = -1, d0 = Infinity;
      e.marc.forEach((k, i) => { const d = Math.hypot(k.x - x, k.y - y); if (d < d0 && d <= Math.max(0.7, (k.s || 1) / 2)) { d0 = d; melhor = i; } });
      if (melhor >= 0) { e.marc.splice(melhor, 1); gravar(m.id, e); desenhar(); app.render(true); }
      else { const k = areaEm(e, x, y); if (k >= 0) { e.area.splice(k, 1); gravar(m.id, e); desenhar(); app.render(true); } }
    }
    ev.preventDefault();
  });
  el.addEventListener("pointermove", ev => {
    if (gesto) {
      const [x, y] = pos(ev), e = ler(m.id);
      if (gesto.tipo === "tok") {
        const t = e.tok.find(k => k.i === gesto.i); if (!t) return;
        if (!gesto.mexeu && Math.hypot(x - gesto.x0, y - gesto.y0) < 0.3) return;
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
    if (camArrasto) { const [x, y] = pos(ev); apontarCam(x, y); return; } if (pintando) { const [x, y] = pos(ev); pintar(x, y, ui.ferr === "rev"); } });
  const fim = () => {
    pintando = false; camArrasto = false;
    const g = gesto; gesto = null; if (!g) return;
    const e = ler(m.id);
    if (g.tipo === "tok") {
      const t = e.tok.find(k => k.i === g.i);
      if (t && g.mexeu) { t.x = Math.min(cols - 0.5, Math.max(0.5, encaixa(t.x, t.s))); t.y = Math.min(rows - 0.5, Math.max(0.5, encaixa(t.y, t.s))); }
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

export function aba() {
  carregar();
  if (!ui.idx) return `<div class="loading"><div class="spin"></div></div>`;
  const m = ui.sel && achar(ui.sel);
  if (m) setTimeout(montarPalco, 0);
  return `${ui.erro ? `<div class="note info" style="margin-bottom:12px">Não consegui ler <code>mapas/index.json</code> (${esc(ui.erro)}). Gere um mapa primeiro.</div>` : ""}${m ? visor(m) : lista()}${m ? "" : gerar()}`;
}

export async function on(a, el) {
  switch (a) {
    case "mp-abrir": {
      ui.sel = el.dataset.id; ui.zoom = 1; ui.tokSel = null;
      const e = ler(ui.sel); ui.fase = e.fase; ui.grade = !!e.grade; ui.ferr = e.tok.length ? "tok" : "ver";
      const m = achar(ui.sel);
      if (m && !ui.salas[m.id]) fetch(m.spec, { cache: "no-store" }).then(r => r.json()).then(j => { ui.salas[m.id] = j; }).catch(() => { ui.salas[m.id] = {}; }).finally(() => app.render(true));
      break;
    }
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
      const m = achar(ui.sel), e = ler(m.id), [cx, cy] = centroVista(e, m), [[x, y] = [cx, cy]] = casasLivres(e, m, cx, cy, 1);
      const n = nome.trim() || (pc ? "Jogador" : "Adversário"), outros = e.tok.filter(t => t.k === (pc ? "pc" : "adv")).length;
      const t = { i: uid(), k: pc ? "pc" : "adv", n, ab: iniciais(n), cor: pc ? CORES[(outros + 1) % CORES.length] : CORES[0], s: 1, cond: [], x, y };
      e.tok.push(t); gravar(m.id, e); ui.tokSel = t.i; ui.ferr = "tok";
      break;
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

// Tela do projetor: mostra só o mapa, sem cabeçalho do site. Abre em outra janela (projetor.html?mapa=ID).
// Fase, grade, névoa, marcadores e câmera vêm do estado compartilhado com a aba Mapas (js/mapa-estado.js): o mestre controla de lá.
// ESCALA REAL: depois de calibrado (botão "Calibrar"), 1 quadrado do mapa = 2,5 cm na mesa, em qualquer mapa, para os tokens
// físicos caberem. Mapa maior que a tela vira uma câmera: arraste com o mouse, use as setas ou mova pela aba Mapas.
// "Mapa inteiro" encaixa tudo na tela (fora de escala), para mostrar o panorama.
// Tokens digitais, áreas e régua vêm da aba Mapas; aqui também dá para arrastar um token com o mouse (mostra a distância andada).
// Os controles somem após 3 s sem mexer o mouse. Atalhos: F tela cheia · G grade · setas movem · PgUp/PgDn fase · I inteiro · C calibrar.
import { ler, gravar, ouvir, desenharNevoa, marcadoresHtml, tela, gravarTela, camera, CM_TOKEN, TELA, reveladoEm } from "./mapa-estado.js";
import { camadasSvg, tokensHtml, tokenEm, encaixa } from "./mapa-camadas.js";

const $ = s => document.querySelector(s);
const q = new URLSearchParams(location.search);
let m = null, timer = null, calib = null; // calib = pxq em ajuste (null = fora da calibração)

const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const erro = t => { const e = $("#msg"); e.textContent = t; e.style.display = "flex"; $("#pal").style.display = "none"; };
const cheia = () => !!(document.fullscreenElement || document.webkitFullscreenElement);
const alternarCheia = () => {
  const d = document, el = d.documentElement;
  if (cheia()) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
  else { const f = el.requestFullscreen || el.webkitRequestFullscreen; if (f) f.call(el).catch(() => {}); }
};
const faseAtual = () => m.fases.find(x => x.id === ler(m.id).fase) || m.fases[0];
const emEscala = () => !!tela() && !ler(m.id).inteiro;

// Guarda o tamanho da janela junto com a calibração, para a aba Mapas desenhar o retângulo do que aparece aqui.
function anotarTela() {
  const t = tela(); if (!t) return;
  if (t.w !== innerWidth || t.h !== innerHeight) gravarTela({ ...t, w: innerWidth, h: innerHeight });
}

function barra() {
  const f = faseAtual(), e = ler(m.id), t = tela();
  let info = "";
  if (t && !e.inteiro) { const c = camera(e, m, t); info = `<small>escala real · cabem ${Math.floor(c.vw)}×${Math.floor(c.vh)} de ${m.grade[0]}×${m.grade[1]}</small>`; }
  $("#bar").innerHTML =
    `<b>${esc(m.nome)}</b>` +
    (m.fases.length > 1 ? m.fases.map(x => `<button data-f="${esc(x.id)}" class="${x.id === f.id ? "on" : ""}">${esc(x.nome)}</button>`).join("") : "") +
    `<button data-g class="${e.grade ? "on" : ""}" aria-pressed="${e.grade}">Grade</button>` +
    (t ? `<button data-i class="${e.inteiro ? "on" : ""}" aria-pressed="${e.inteiro}">Mapa inteiro</button>` : "") +
    `<button data-k class="${t ? "" : "alerta"}">${t ? "Calibrar" : "Calibrar escala (tokens)"}</button>` +
    `<button data-c>${cheia() ? "Sair da tela cheia" : "Tela cheia"}</button>` + info +
    `<small>F · G · setas · PgUp/PgDn · I · C</small>`;
}

// Redesenha tudo a partir do estado compartilhado.
function aplicar() {
  const e = ler(m.id), f = faseAtual(), [c, l] = m.grade, img = $("#img"), pal = $("#pal"), t = tela();
  if (!img.getAttribute("src") || img.dataset.fase !== f.id) { img.dataset.fase = f.id; img.src = f.imagem; }
  img.alt = m.nome;
  document.body.classList.toggle("com-grade", !!e.grade);
  const escala = !!t && !e.inteiro;
  document.body.classList.toggle("escala", escala);
  if (escala) {
    const k = camera(e, m, t);
    Object.assign(pal.style, { width: c * k.q + "px", height: l * k.q + "px", left: innerWidth / 2 - k.x * k.q + "px", top: innerHeight / 2 - k.y * k.q + "px" });
  } else pal.removeAttribute("style");
  $("#gr").style.backgroundSize = `calc(100% / ${c}) calc(100% / ${l})`;
  desenharNevoa($("#nv"), e, c, l, 1);
  $("#mk").innerHTML = marcadoresHtml(e, c, l);
  $("#cm").innerHTML = camadasSvg(e, c, l);
  $("#tk").innerHTML = tokensHtml(e, c, l, { revelado: reveladoEm(e, c, l) });
  document.title = m.nome + " · Projetor";
  barra();
}
function mudar(fn) { const e = ler(m.id); fn(e); gravar(m.id, e); aplicar(); }

// Move a câmera dx, dy quadrados (presa às bordas do mapa).
function mover(dx, dy) {
  const t = tela(); if (!t) return;
  mudar(e => { const k = camera(e, m, t); e.cam = { x: k.x + dx, y: k.y + dy }; const k2 = camera(e, m, t); e.cam = { x: k2.x, y: k2.y }; });
}

// ---------- calibração ----------
function abrirCalib() { calib = (tela() || {}).pxq || 40; desenharCalib(); acordar(); }
function desenharCalib() {
  const el = $("#cal");
  if (calib == null) { el.hidden = true; return; }
  const p = Math.round(calib), n = 4;
  el.hidden = false;
  el.innerHTML = `<div class="cal-caixa">
    <h2>Calibrar escala</h2>
    <p>Com o projetor já na posição e em <b>tela cheia</b>, ajuste até <b>cada quadrado ter 2,5 cm</b> na mesa: ponha um token em cima (deve encaixar no círculo) ou meça com uma régua — os ${n} quadrados juntos dão <b>${n * CM_TOKEN} cm</b>.</p>
    <div class="cal-grade" style="width:${n * p}px;height:${n * p}px;background-size:${p}px ${p}px"><span class="cal-token" style="width:${p}px;height:${p}px"></span></div>
    <div class="cal-bts"><button data-d="-0.05">−5%</button><button data-d="-0.01">−1%</button><span>${p} px por quadrado</span><button data-d="0.01">+1%</button><button data-d="0.05">+5%</button></div>
    <div class="cal-bts"><button data-cal="ok" class="on">Pronto</button><button data-cal="sair">Cancelar</button>${tela() ? `<button data-cal="tirar">Desligar escala real</button>` : ""}</div>
    <p class="cal-dica">Teclas: + e − ajustam 1% (com Shift, 5%) · Enter confirma · Esc cancela. Só precisa refazer se mudar o projetor de lugar ou o zoom dele.</p>
  </div>`;
}
function ajustar(fator) { calib = Math.max(8, Math.min(600, calib * (1 + fator))); desenharCalib(); }
function fecharCalib(acao) {
  if (acao === "ok") gravarTela({ pxq: Math.round(calib * 10) / 10, w: innerWidth, h: innerHeight });
  else if (acao === "tirar") { try { localStorage.removeItem(TELA); } catch { /* nada */ } }
  calib = null; desenharCalib(); if (m) aplicar();
}
$("#cal").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.d) ajustar(+b.dataset.d);
  else if (b.dataset.cal) fecharCalib(b.dataset.cal);
});

function acordar() {
  document.body.classList.remove("quieto");
  clearTimeout(timer);
  timer = setTimeout(() => document.body.classList.add("quieto"), 3000);
}
function passo(d) {
  const i = m.fases.findIndex(x => x.id === faseAtual().id);
  const j = Math.min(m.fases.length - 1, Math.max(0, i + d));
  if (j !== i) mudar(e => { e.fase = m.fases[j].id; });
}

// Arrastar com o mouse: em cima de um token move o token; fora dele move a câmera (só em escala real)
let arrasto = null, tkArr = null;
const noMapa = ev => { const r = $("#pal").getBoundingClientRect(); return [((ev.clientX - r.left) / r.width) * m.grade[0], ((ev.clientY - r.top) / r.height) * m.grade[1]]; };
addEventListener("pointerdown", ev => {
  acordar();
  if (!m || calib != null || ev.button > 0 || ev.target.closest("#bar")) return;
  const [x, y] = noMapa(ev), t = tokenEm(ler(m.id), x, y, { mestre: false });
  if (t) { tkArr = { i: t.i, x0: t.x, y0: t.y }; return; }
  if (emEscala()) arrasto = { x: ev.clientX, y: ev.clientY };
});
addEventListener("pointermove", ev => {
  acordar();
  if (tkArr) {
    const [x, y] = noMapa(ev);
    mudar(e => { const t = e.tok.find(k => k.i === tkArr.i); if (!t) return; t.x = x; t.y = y; e.med = { x0: tkArr.x0, y0: tkArr.y0, x1: x, y1: y, s0: 1, s1: 1 }; });
    return;
  }
  if (!arrasto) return;
  const k = camera(ler(m.id), m, tela()), dx = (arrasto.x - ev.clientX) / k.q, dy = (arrasto.y - ev.clientY) / k.q;
  if (Math.abs(dx) + Math.abs(dy) < 0.05) return;
  arrasto = { x: ev.clientX, y: ev.clientY };
  mover(dx, dy);
});
const soltar = () => {
  arrasto = null;
  if (!tkArr) return;
  const i = tkArr.i; tkArr = null;
  mudar(e => { const t = e.tok.find(k => k.i === i); if (t) { t.x = encaixa(t.x, t.s); t.y = encaixa(t.y, t.s); } e.med = null; });
};
addEventListener("pointerup", soltar);
addEventListener("pointercancel", soltar);

addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const k = e.key.toLowerCase(), passoCam = e.shiftKey ? 5 : 1;
  if (calib != null) {
    if (k === "+" || k === "=") ajustar(e.shiftKey ? 0.05 : 0.01);
    else if (k === "-" || k === "_") ajustar(e.shiftKey ? -0.05 : -0.01);
    else if (k === "enter") fecharCalib("ok");
    else if (k === "escape") fecharCalib("sair");
    else if (k === "f") alternarCheia();
    else return;
    e.preventDefault(); return;
  }
  if (!m) return;
  if (k === "f") alternarCheia();
  else if (k === "g") mudar(s => { s.grade = !s.grade; });
  else if (k === "c") abrirCalib();
  else if (k === "i" && tela()) mudar(s => { s.inteiro = !s.inteiro; });
  else if (e.key === "PageDown") passo(1);
  else if (e.key === "PageUp") passo(-1);
  else if (e.key.startsWith("Arrow") && !emEscala()) passo(e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1);
  else if (e.key === "ArrowRight") mover(passoCam, 0);
  else if (e.key === "ArrowLeft") mover(-passoCam, 0);
  else if (e.key === "ArrowDown") mover(0, passoCam);
  else if (e.key === "ArrowUp") mover(0, -passoCam);
  else return;
  e.preventDefault(); acordar();
});
const redimensionar = () => { anotarTela(); if (m) aplicar(); };
addEventListener("resize", redimensionar);
document.addEventListener("fullscreenchange", redimensionar);
document.addEventListener("webkitfullscreenchange", redimensionar);
addEventListener("dblclick", e => { if (!e.target.closest("#bar") && !e.target.closest("#cal")) alternarCheia(); });
$("#bar").addEventListener("click", e => {
  const b = e.target.closest("button"); if (!b) return;
  if (b.dataset.f) mudar(s => { s.fase = b.dataset.f; });
  else if ("g" in b.dataset) mudar(s => { s.grade = !s.grade; });
  else if ("i" in b.dataset) mudar(s => { s.inteiro = !s.inteiro; });
  else if ("k" in b.dataset) abrirCalib();
  else if ("c" in b.dataset) alternarCheia();
  acordar();
});
// Mudanças vindas da mesa do mestre
ouvir(id => { if (m && (id === m.id || id === TELA)) { aplicar(); acordar(); } });

const id = q.get("mapa");
if (q.get("calibrar") === "1") abrirCalib();
if (!id) { if (calib == null) erro("Nenhum mapa escolhido. Abra pela aba Mestre → Mapas, no botão “Projetar”."); }
else {
  fetch("mapas/index.json?_=" + Date.now(), { cache: "no-store" })
    .then(r => (r.ok ? r.json() : Promise.reject(new Error("HTTP " + r.status))))
    .then(j => {
      m = (j.mapas || []).find(x => x.id === id);
      if (!m) { erro("Mapa não encontrado: " + id); return; }
      anotarTela();
      if (q.get("fase") || q.get("grade") === "1") mudar(e => { if (q.get("fase")) e.fase = q.get("fase"); if (q.get("grade") === "1") e.grade = true; });
      else aplicar();
      acordar();
    })
    .catch(e => erro("Não consegui ler mapas/index.json (" + e.message + "). Abra o site por um servidor (não direto do arquivo)."));
}

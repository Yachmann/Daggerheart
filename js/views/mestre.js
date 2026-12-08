// Mestre: central de batalhas, biblioteca, geradores, notas e conexão com a IA
import { esc, md, mdBlock, icon, uid, toast, confirmar, openSheet, closeSheet, debounce, norm, store } from "../util.js";
import { list, loc, hfOn, nome, T, dmgPT } from "../data.js";
import { GM, gmStatus, salvarGM, emPT, adversarios, ambientes, achaBatalha, novaBatalha, salvarBatalha, orcamento, resumoBatalha, TIPOS, TIPO_PT, TIPO_DESC, CATS, COMPLICACOES, gerarAdversario, gerarBatalha, estiloAdv, ESTILO_PT, sortear, catalogoMD, instrucoesIA, EXEMPLO_JSON, EXEMPLO_CENA, soBatalhas, gmPronto, SEM_MESA, mesasDoMestre, mesaAtiva, setMesaAtiva, mesaPadrao, mesaDe, naMesaAtiva } from "../gm.js";
import { S, user, sb, fichasDaMesa, editar } from "../store.js";
import { tokens as tokensDe, hbCfg, gastarToken, devolverToken, reiniciarTokensMesa, mesasComTokens } from "../homebrew.js";
import { app } from "../main.js";
import * as Batalha from "./batalha.js";
import * as Editor from "./editor.js";
import * as Importar from "./importar.js";
import * as Cena from "./cena.js";
import { darItem } from "./dar.js";
import * as Locais from "./locais.js";
import * as Mapas from "./mapas.js";
import { ordenarRegistros } from "../cena.js";
import { statBlock, envBlock, tipoTag, fonteTag, escolherBatalha, barraOrc } from "./mestre-ui.js";
import { expTag } from "./common.js";
import { nomearBatalha, GRUPOS } from "../batalha-nomes.js";

const ui = { aba: "batalhas", ft: "", bq: "", q: "", tipo: "", tier: "", cat: "", fonte: "", livro: "adv", gt: "Standard", gp: 1, gen: null, rc: { tema: "qualquer", tier: 1, jog: 4, adj: 0, nomear: false, grupo: "gangue" }, rcRes: null, comp: "", compCat: "geral", it: null, itCat: "Arma", itTier: "" };
// Abas principais (o que se usa na mesa) e o resto num menu "Mais" que abre sob demanda.
const PRINC = [["batalhas", "Batalhas", "sword"], ["cenas", "Cenas", "book"], ["mapas", "Mapas", "map"]];
const MAIS = [["tokens", "Tokens de ação", "Gastar e reiniciar os tokens dos jogadores"], ["biblioteca", "Biblioteca", "Adversários e ambientes do livro"], ["geradores", "Geradores", "Sortear batalha, adversário, complicação, item"],
  ["locais", "Locais", "Lugares do mundo"], ["notas", "Notas", "Lore, facções, segredos"], ["ia", "Conectar IA", "Instruções para o seu projeto do Claude"]];
const ABAS = [...PRINC, ...MAIS];

function sub(p) { return p[0] || ""; }
function modulo(p) { const s = sub(p); return s === "batalha" ? Batalha : s === "adversario" ? Editor : s === "importar" ? Importar : s === "cena" ? Cena : null; }
export const ouve = m => { const mod = modulo(location.hash.replace(/^#\/?mestre\/?/, "").split("/")); return mod && mod.ouve ? mod.ouve(m) : false; };

export function html(p, q) {
  if (!gmPronto()) return `<div class="loading"><div class="spin"></div></div>`;
  const mod = modulo(p);
  if (mod) return mod.html(p, q);
  if (q.aba && ABAS.some(a => a[0] === q.aba)) ui.aba = q.aba;
  if (ui.aba === "mapas") Mapas.query(q);
  if (!user() && sb) { /* funciona local; avisa */ }
  window.__dhBatMapa = null; // a aba Mapas religa se houver batalha no mapa aberto
  const corpo = { batalhas: () => abaBatalhas("batalha"), cenas: () => abaBatalhas("cena"), biblioteca: abaBiblioteca, geradores: abaGeradores, locais: Locais.aba, mapas: () => Mapas.aba({ tokens: painelTokens }), notas: abaNotas, ia: abaIA, tokens: () => painelTokens(true) }[ui.aba]();
  const st = !sb ? "" : !user() ? `<div class="note info" style="margin-bottom:14px">Sem conta, suas batalhas ficam só neste aparelho. <a href="#/conta">Entre</a> para guardá-las na nuvem e abrir no celular.</div>` : gmStatus.erro === "tabela" ? `<div class="err" style="margin-bottom:14px">As tabelas do mestre ainda não existem no Supabase. Rode o arquivo <code>supabase/schema.sql</code> no SQL Editor.</div>` : "";
  if (ui.aba === "mapas" && Mapas.aberto()) return corpo; // mapa aberto = tela de batalha: sem cabeçalho, tudo na coluna ao lado
  return `${cabecalho()}<div style="margin-top:14px">${st}${corpo}</div>`;
}

// Cabeçalho do Mestre: título, mesa ativa, as 3 abas principais e o menu "Mais".
function cabecalho() {
  const noMais = MAIS.find(a => a[0] === ui.aba);
  return `<div class="mst-h">
    <h1>Mestre</h1>${seletorMesa()}
    <div class="mst-abas" role="tablist">${PRINC.map(([k, n, ic]) => `<button role="tab" class="${ui.aba === k ? "on" : ""}" aria-selected="${ui.aba === k}" data-act="aba" data-v="${k}">${icon(ic)}<span>${n}</span></button>`).join("")}
      <details class="mst-mais"${ui.maisAberto ? " open" : ""}><summary class="${noMais ? "on" : ""}" data-act="mst-mais">${noMais ? esc(noMais[1]) : "Mais"} <span aria-hidden="true">▾</span></summary>
        <div class="mst-menu">${MAIS.map(([k, n, d]) => `<button class="${ui.aba === k ? "on" : ""}" data-act="aba" data-v="${k}"><b>${n}</b><small>${d}</small></button>`).join("")}</div></details></div>
  </div>`;
}
function seletorMesa() {
  const ms = mesasDoMestre(); if (!ms.length) return "";
  const v = mesaAtiva() || "", n = f => GM.batalhas.filter(f).length, semMesa = n(r => !mesaDe(r));
  const op = (id, nome, q) => `<option value="${esc(id)}"${v === id ? " selected" : ""}>${esc(nome)} (${q})</option>`;
  return `<label class="mst-mesa" title="Batalhas, cenas e mapas mostram só a mesa escolhida">${icon("users")}<select data-ch="mesaat" aria-label="Mesa ativa">${op("", "Todas as mesas", GM.batalhas.length)}${ms.map(m => op(m.id, m.nome, n(r => mesaDe(r) === m.id))).join("")}${semMesa || v === SEM_MESA ? op(SEM_MESA, "Sem mesa", semMesa) : ""}</select></label>`;
}

// ---------- Mesa ativa: batalhas e cenas só aparecem para a mesa escolhida ----------
function barraMesa() {
  const ms = mesasDoMestre(); if (!ms.length) return "";
  const v = mesaAtiva(), n = f => GM.batalhas.filter(f).length, semMesa = n(r => !mesaDe(r));
  const chip = (id, nome, q) => `<button class="chip${(v || "") === id ? " on" : ""}" data-act="mesaat" data-v="${esc(id)}" aria-pressed="${(v || "") === id}">${esc(nome)}${q != null ? ` <span class="mb-n">${q}</span>` : ""}</button>`;
  return `<div class="mesa-bar" role="group" aria-label="Mesa ativa"><span class="mb-l">${icon("users")} Mesa ativa</span><div class="mb-chips">${chip("", "Todas", GM.batalhas.length)}${ms.map(m => chip(m.id, m.nome, n(r => mesaDe(r) === m.id))).join("")}${semMesa || v === SEM_MESA ? chip(SEM_MESA, "Sem mesa", semMesa) : ""}</div></div>`;
}
function moverRegistro(id) {
  const r = GM.batalhas.find(x => x.id === id); if (!r) return;
  const w = openSheet(`<p class="muted" style="margin-top:0">${esc(r.nome)}</p><label class="f">Mesa<select id="mvm"><option value="">Nenhuma</option>${mesasDoMestre().map(m => `<option value="${m.id}"${mesaDe(r) === m.id ? " selected" : ""}>${esc(m.nome)}</option>`).join("")}</select></label><div class="acts"><button class="btn hope" id="mvok">Mover</button></div>`, { title: r.tipo === "cena" ? "Mesa da cena" : "Mesa da batalha" });
  w.querySelector("#mvok").addEventListener("click", () => { r.mesa = w.querySelector("#mvm").value || null; salvarGM(); closeSheet(); app.render(true); toast("Movida"); });
}

// ---------- Tokens de ação [HOMEBREW] ----------
// Duas fontes: (1) as mesas com a homebrew ligada, ligadas às fichas reais (o que o jogador gasta no celular
// aparece aqui, e "Reiniciar" devolve os tokens no celular de todos); (2) uma lista manual para quem joga sem ficha no site.
const TK = () => (GM.tokens = Object.assign({ on: false, max: 3, aberto: true, jog: [] }, GM.tokens || {}));
const bolinhas = (max, resta) => { let b = ""; for (let k = 0; k < max; k++) b += `<span class="tok mini${k < resta ? " on" : ""}"></span>`; return `<span class="tokens" style="display:inline-flex;gap:4px;margin-left:8px">${b}</span>`; };
function painelTokens(cheio = false) {
  const t = TK(), uidAtual = user() && user().id;
  const ativa = mesaAtiva();
  const mesas = mesasComTokens(uidAtual).filter(m => !ativa || ativa === SEM_MESA || m.id === ativa);
  const blocoMesa = m => {
    const fs = fichasDaMesa(m.id).filter(x => !x.removida);
    const linhas = fs.map(f => {
      const k = tokensDe(f); if (!k) return "";
      return `<div class="inv-row"><div class="grow"><b>${esc(f.nome)}</b>${bolinhas(k.max, k.resta)}</div>
        <button class="btn sm hope" data-act="tkfgasta" data-id="${f.id}" ${k.resta ? "" : "disabled"}>Gastar</button><button class="btn sm ghost" data-act="tkfvolta" data-id="${f.id}" ${k.gasto ? "" : "disabled"}>Desfazer</button></div>`;
    }).join("");
    const com = fs.filter(f => { const k = tokensDe(f); return k && k.resta; }).length;
    return `<div style="margin-top:8px"><div class="row" style="align-items:center"><b class="grow">${esc(m.nome)} <span class="muted small">${com}/${fs.length} com tokens</span></b><button class="btn sm" data-act="tkmesa" data-id="${m.id}">Reiniciar tokens</button></div>
      ${linhas || `<p class="muted small">Nenhuma ficha vinculada a esta mesa.</p>`}</div>`;
  };
  const jog = t.jog.map(j => `<div class="inv-row"><div class="grow"><b>${esc(j.nome)}</b>${bolinhas(t.max, t.max - j.gasto)}</div>
      <button class="btn sm hope" data-act="tkgasta" data-id="${j.id}" ${j.gasto >= t.max ? "disabled" : ""}>Gastar</button><button class="btn sm ghost" data-act="tkvolta" data-id="${j.id}" ${j.gasto ? "" : "disabled"}>Desfazer</button><button class="btn sm ghost danger" data-act="tkdel" data-id="${j.id}" aria-label="Remover">×</button></div>`).join("");
  const resumo = mesas.length ? mesas.map(m => { const fs = fichasDaMesa(m.id); return `${fs.filter(f => { const k = tokensDe(f); return k && k.resta; }).length}/${fs.length}`; }).join(" · ") + " com tokens" : "";
  return `<details class="track fold" data-tk ${cheio || t.aberto ? "open" : ""}><summary><h3>Tokens de ação <span class="tag">HB</span> <span class="muted small">${resumo}</span></h3></summary>
    ${mesas.length ? mesas.map(blocoMesa).join("") : `<p class="muted small">Nenhuma mesa sua usa tokens. Ligue em <b>Mesas → (sua mesa) → Homebrews da mesa → Tokens de ação</b>: aí cada jogador gasta no próprio celular e o seu “Reiniciar” devolve os tokens de todos.</p>`}
    <div class="divider"></div>
    <label class="switch"><input type="checkbox" data-ch="tkon" ${t.on ? "checked" : ""}><span class="t"><b>Lista manual (jogadores sem ficha no site)</b><span>Para quem joga só no papel. Fica só com você; não aparece no celular de ninguém.</span></span></label>
    ${t.on ? `${jog || `<p class="muted small">Adicione os jogadores.</p>`}
    <div class="row" style="margin-top:10px"><label class="f">Novo jogador<input type="text" id="tkn" placeholder="Nome"></label><label class="f" style="max-width:120px">Tokens<input type="number" min="1" max="9" value="${t.max}" data-ch="tkmax"></label></div>
    <div class="acts"><button class="btn" data-act="tkadd">Adicionar</button><button class="btn ghost" data-act="tkreset">Reiniciar lista manual</button></div>` : ""}</details>`;
}
function tokensOn(a, el) {
  if (a === "tkmesa") { const m = S.mesas.find(x => x.id === el.dataset.id); if (m) reiniciarTokensMesa(m).then(() => { toast("Tokens reiniciados para todos"); app.render(true); }, e => toast(e.message, "err")); return true; }
  if (a === "tkfgasta" || a === "tkfvolta") {
    const f = S.fichas[el.dataset.id], k = f && tokensDe(f); if (!k) return true;
    const c = hbCfg(f);
    if (a === "tkfgasta" && k.resta) editar(f.id, pc => gastarToken(pc, c), { imediato: true });
    if (a === "tkfvolta" && k.gasto) editar(f.id, pc => devolverToken(pc, c), { imediato: true });
    app.render(true); return true;
  }
  const t = TK(), j = t.jog.find(x => x.id === el.dataset.id);
  if (a === "tkadd") { const n = (document.getElementById("tkn").value || "").trim(); if (!n) return true; t.jog.push({ id: uid(), nome: n, gasto: 0 }); }
  else if (a === "tkgasta" && j && j.gasto < t.max) j.gasto++;
  else if (a === "tkvolta" && j && j.gasto > 0) j.gasto--;
  else if (a === "tkdel") t.jog = t.jog.filter(x => x.id !== el.dataset.id);
  else if (a === "tkreset") t.jog.forEach(x => (x.gasto = 0));
  else return false;
  salvarGM(); app.render(true); return true;
}
export function mount(main, p, q) { const mod = modulo(p); if (mod && mod.mount) mod.mount(main, p, q); const d = main.querySelector("details[data-tk]"); if (d) d.addEventListener("toggle", () => { TK().aberto = d.open; }); }

// ---------- Batalhas ----------
const STATUS = { prep: ["Em preparação", ""], ativa: ["Em andamento", "hope"], fim: ["Encerrada", ""] };
const ordenar = ordenarRegistros;
const botaoMover = b => (mesasDoMestre().length ? `<button class="mv-btn" data-act="bmover" data-id="${b.id}" title="Mover para outra mesa" aria-label="Mover para outra mesa">${icon("users")}</button>` : "");
function cartaoRegistro(b) {
  const s = STATUS[b.status] || STATUS.prep, mesa = S.mesas.find(m => m.id === mesaDe(b));
  if (b.tipo === "cena") {
    const pend = b.alertas ? b.alertas.length : 0;
    return `<a class="pc-card" href="#/mestre/cena/${b.id}" style="--c1:var(--moss);--c2:var(--hope)"><span class="tag ${s[1]}" style="position:absolute;top:14px;right:14px">${s[0]}</span>
      <div class="eyebrow" style="margin-bottom:4px">Cena complexa</div><div class="nm" style="padding-right:110px">${esc(b.nome)}</div>
      <div class="meta">${b.contagens.map(k => `${esc(k.n)} ${k.val}/${k.size}`).join(" · ")}${b.status !== "prep" ? ` · rodada ${b.rodada}` : ""}</div>
      <div class="meta small">${b.origem === "ia" ? "Criada pela IA" : "Manual"}${pend ? ` · ${pend} gatilho${pend > 1 ? "s" : ""} pendente${pend > 1 ? "s" : ""}` : ""}</div>
      ${b.objetivo ? `<div class="meta small" style="margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(b.objetivo)}</div>` : ""}${botaoMover(b)}</a>`;
  }
  const o = orcamento(b), r = resumoBatalha(b);
  return `<a class="pc-card" href="#/mestre/batalha/${b.id}" style="--c1:var(--blood);--c2:var(--fear)"><span class="tag ${s[1]}" style="position:absolute;top:14px;right:14px">${s[0]}</span>
    <div class="eyebrow" style="margin-bottom:4px">Batalha</div><div class="nm" style="padding-right:110px">${esc(b.nome)}</div><div class="meta">${b.unidades.length} adversário${b.unidades.length === 1 ? "" : "s"}${b.status !== "prep" ? ` · ${r.vivos} de pé` : ""} · ${o.custo}/${o.total} pt</div>
    <div class="meta small">${b.origem === "ia" ? "Criada pela IA" : b.origem === "sorteio" ? "Sorteada" : "Manual"}${mesa ? " · " + esc(mesa.nome) : " · sem mesa"}</div>
    ${b.cena ? `<div class="meta small" style="margin-top:6px;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden">${esc(b.cena.replace(/[*_#>]/g, ""))}</div>` : ""}${botaoMover(b)}</a>`;
}
function listaRegistros(tipo = ui.tipoReg) {
  const q = norm(ui.bq);
  const l = ordenar(GM.batalhas.filter(x => naMesaAtiva(x) && (tipo === "cena" ? x.tipo === "cena" : x.tipo !== "cena") && (!q || norm(x.nome + " " + (x.objetivo || "") + " " + (x.cena || "")).includes(q))));
  return l.length ? `<div class="pcs">${l.map(cartaoRegistro).join("")}</div>` : `<div class="empty"><h3>Nada encontrado</h3><p>Ajuste a busca ou o filtro.</p></div>`;
}
function abaBatalhas(tipo) {
  ui.tipoReg = tipo;
  const cena = tipo === "cena", vis = GM.batalhas.filter(x => naMesaAtiva(x) && (cena ? x.tipo === "cena" : x.tipo !== "cena"));
  return `${antigoAviso()}<div class="acts" style="margin:0 0 14px">${cena ? `<a class="btn hope" href="#/mestre/importar">${icon("sparkle")} Importar cena da IA</a><button class="btn ghost" data-act="aba" data-v="ia">Como pedir uma cena à IA</button>` : `<button class="btn hope" data-act="nova">${icon("plus")} Nova batalha</button><a class="btn" href="#/mestre/importar">${icon("sparkle")} Importar da IA</a><a class="btn ghost" href="#/mestre/adversario/novo">Criar adversário</a>`}</div>
  ${vis.length ? `<div class="search"><span>${icon("search")}</span><input type="search" data-in="bq" data-k="bq" value="${esc(ui.bq)}" placeholder="${cena ? "Buscar cena…" : "Buscar batalha (ex.: Sessão 3)…"}" autocomplete="off"></div>
    <div style="height:12px"></div>
    <div id="lreg">${listaRegistros()}</div>`
    : cena ? `<div class="empty"><h3>Nenhuma cena ${mesaAtiva() ? "nesta mesa" : "ainda"}</h3><p>Cenas complexas (perseguições, rituais, fugas) vêm do seu projeto do Claude: peça uma cena e importe aqui.</p><div class="acts" style="justify-content:center"><a class="btn hope" href="#/mestre/importar">${icon("sparkle")} Importar da IA</a></div></div>`
    : GM.batalhas.length ? `<div class="empty"><h3>Nada nesta mesa ainda</h3><p>Esta mesa não tem batalhas nem cenas. Crie uma, importe da IA ou escolha “Todas” acima e use o botão no canto do cartão para mover algo para ela.</p><div class="acts" style="justify-content:center"><button class="btn hope" data-act="nova">Nova batalha</button><a class="btn" href="#/mestre/importar">${icon("sparkle")} Importar da IA</a></div></div>`
    : `<div class="empty"><h3>Nada preparado ainda</h3><p>Peça ao seu projeto do Claude uma batalha ou uma cena complexa e importe aqui, sorteie uma batalha na aba Geradores ou crie a sua do zero.</p><div class="acts" style="justify-content:center"><a class="btn hope" href="#/mestre/importar">${icon("sparkle")} Importar da IA</a><button class="btn" data-act="nova">Nova batalha</button></div></div>`}`;
}

// ---------- Biblioteca ----------
function abaBiblioteca() {
  const adv = ui.livro === "adv";
  return `<div class="chips" style="margin-bottom:10px"><button class="chip${adv ? " on" : ""}" data-act="livro" data-v="adv">Adversários</button><button class="chip${!adv ? " on" : ""}" data-act="livro" data-v="amb">Ambientes</button></div>
  <div class="search"><span>${icon("search")}</span><input type="search" data-in="q" data-k="lq" value="${esc(ui.q)}" placeholder="Buscar ${adv ? "adversário, tática ou habilidade" : "ambiente"}…" autocomplete="off"></div>
  ${adv ? `<div class="row" style="margin-top:10px"><label class="f">Tipo<select data-ch="f" data-f="tipo"><option value="">Todos</option>${TIPOS.map(t => `<option value="${t}"${ui.tipo === t ? " selected" : ""}>${TIPO_PT[t]}</option>`).join("")}</select></label>
    <label class="f">Patamar<select data-ch="f" data-f="tier"><option value="">Todos</option>${[1, 2, 3, 4].map(t => `<option${String(ui.tier) === String(t) ? " selected" : ""}>${t}</option>`).join("")}</select></label>
    <label class="f">Tema<select data-ch="f" data-f="cat"><option value="">Todos</option>${CATS.map(([k, n]) => `<option value="${k}"${ui.cat === k ? " selected" : ""}>${n}</option>`).join("")}</select></label>
    <label class="f">Fonte<select data-ch="f" data-f="fonte"><option value="">Todas</option><option value="custom"${ui.fonte === "custom" ? " selected" : ""}>Meus</option><option value="base"${ui.fonte === "base" ? " selected" : ""}>SRD</option>${hfOn() ? `<option value="hf"${ui.fonte === "hf" ? " selected" : ""}>Hope & Fear</option>` : ""}</select></label></div>
  <div class="acts" style="margin:12px 0 0"><a class="btn hope" href="#/mestre/adversario/novo">${icon("plus")} Criar adversário</a></div>` : ""}
  <div id="liv" style="margin-top:14px">${listaBib()}</div>`;
}
function listaBib() {
  const q = norm(ui.q);
  if (ui.livro === "amb") {
    const l = ambientes().filter(e => !q || norm(e.name + " " + (e.desc || "") + " " + (e.adv || "")).includes(q)).sort((a, b) => a.tier - b.tier || a.name.localeCompare(b.name));
    return `<p class="muted small">${l.length} ambiente${l.length === 1 ? "" : "s"}</p><div class="grid3">${l.map(e => `<button class="res" style="margin:0" data-act="verenv" data-n="${esc(e.name)}"><div class="k">Patamar ${e.tier} · ${esc(e.type || "")} ${e.src === "hf" ? `<span class="tag exp">H&F</span>` : ""}</div><div class="t">${esc(e.name)}</div><div class="s">${esc(e.desc || "")}</div></button>`).join("")}</div>`;
  }
  const txt = a => { const p = emPT(a); return norm(a.name + " " + (a.mot || "") + " " + (a.desc || "") + " " + (a.f || []).map(f => f.n).join(" ") + " " + (p !== a ? p.name + " " + p.mot + " " + p.desc + " " + p.f.map(f => f.n).join(" ") : "")); };
  const l = adversarios().filter(a => (!ui.tipo || a.type === ui.tipo) && (!ui.tier || a.tier === +ui.tier) && (!ui.cat || a.cat === ui.cat) && (!ui.fonte || a.src === ui.fonte) && (!q || txt(a).includes(q))).sort((a, b) => a.tier - b.tier || a.type.localeCompare(b.type) || emPT(a).name.localeCompare(emPT(b).name));
  return `<p class="muted small">${l.length} adversário${l.length === 1 ? "" : "s"}</p><div class="grid3">${l.slice(0, 150).map(a => { const p = emPT(a); return `<button class="res" style="margin:0" data-act="verladv" data-n="${esc(a.name)}" data-s="${a.src}"><div class="k">${esc(tipoTag(a))} ${fonteTag(a)}</div><div class="t">${esc(p.name)}</div><div class="s">Dif ${esc(a.dif)} · PV ${esc(a.hp)} · ${esc(p.wpn)} ${esc(dmgPT(a.dmg))}</div></button>`; }).join("")}</div>${l.length > 150 ? `<p class="muted">Mostrando 150. Use os filtros.</p>` : ""}`;
}
function verAdv(a) {
  const custom = a.src === "custom";
  const w = openSheet(statBlock(emPT(a), { acts: `<div class="acts"><button class="btn hope" data-x="add">${icon("plus")} Adicionar à batalha</button>${custom ? `<a class="btn" href="#/mestre/adversario/${a.id}" data-close>Editar</a>` : `<a class="btn" href="#/mestre/adversario/novo?base=${encodeURIComponent(a.name)}" data-close>Criar variação</a>`}</div>` }), { title: emPT(a).name, wide: true });
  w.querySelector('[data-x="add"]').addEventListener("click", () => { closeSheet(); escolherBatalha(a); });
}

// ---------- Geradores ----------
function abaGeradores() {
  const g = ui.gen, rc = ui.rc, it = ui.it;
  const temas = [["qualquer", "Qualquer tema"], ...CATS];
  const mesasMinhas = S.mesas.filter(m => user() && m.mestre === user().id);
  return `<section class="card"><h3>Batalha pronta</h3><p class="muted small" style="margin:2px 0 10px">Sorteia adversários dentro do orçamento de Pontos de Batalha do livro.</p>
    <div class="grid3"><label class="f">Tema<select data-ch="rc" data-f="tema">${temas.map(([k, n]) => `<option value="${k}"${k === rc.tema ? " selected" : ""}>${n}</option>`).join("")}</select></label>
      <label class="f">Patamar<select data-ch="rc" data-f="tier">${[1, 2, 3, 4].map(t => `<option${t === rc.tier ? " selected" : ""}>${t}</option>`).join("")}</select></label>
      <label class="f">Jogadores<input type="number" min="1" max="8" value="${rc.jog}" data-in="rc" data-f="jog" data-k="rcj"></label>
      <label class="f">Dificuldade<select data-ch="rc" data-f="adj"><option value="-1"${rc.adj === -1 ? " selected" : ""}>Mais fácil</option><option value="0"${rc.adj === 0 ? " selected" : ""}>Padrão</option><option value="2"${rc.adj === 2 ? " selected" : ""}>Mais difícil</option></select></label></div>
    <label class="f" style="flex-direction:row;align-items:center;gap:8px;margin-top:10px"><input type="checkbox" data-ch="rcn" data-f="nomear"${rc.nomear ? " checked" : ""}> Sugerir nome e descrição para cada um</label>
    ${rc.nomear ? `<label class="f">Quem são eles?<select data-ch="rcn" data-f="grupo">${GRUPOS.map(([k, n]) => `<option value="${k}"${k === rc.grupo ? " selected" : ""}>${n}</option>`).join("")}</select></label>` : ""}
    <div class="acts"><button class="btn hope" data-act="rcgen">Sortear batalha</button></div>
    ${ui.rcRes ? `<div style="margin-top:12px">${barraOrc(ui.rcRes)}${ui.rcNomeado ? ui.rcRes.unidades.map(u => `<div class="inv-row"><div class="grow"><b>${esc(u.name)}</b><div class="muted small">${esc(u.ref)} · ${esc(tipoTag(u))} · Dif ${esc(u.dif)} · PV ${u.hpMax}</div><div class="small">${esc(u.desc)}</div></div></div>`).join("") : agrupar(ui.rcRes).map(([n, k, u]) => `<div class="inv-row"><div class="grow"><b>${k > 1 ? k + "× " : ""}${esc(u.ref)}</b><div class="muted small">${esc(tipoTag(u))} · Dif ${esc(u.dif)} · PV ${u.hpMax}</div></div></div>`).join("")}
      <div class="acts"><button class="btn" data-act="rcgen">Sortear outra</button>${ui.rcNomeado ? `<button class="btn" data-act="rcnomes">Novos nomes</button>` : ""}<button class="btn hope" data-act="rcuse">${icon("sword")} Criar esta batalha</button></div></div>` : ""}</section>

  <section class="card"><h3>Adversário aleatório</h3><p class="muted small" style="margin:2px 0 10px">Números de um adversário do SRD do mesmo tipo e patamar, habilidades sorteadas só do mesmo estilo de combate (arqueiro recebe habilidade de arqueiro, não de corpo a corpo).</p>
    <div class="row"><label class="f">Tipo<select data-ch="gt">${TIPOS.map(t => `<option value="${t}"${t === ui.gt ? " selected" : ""}>${TIPO_PT[t]}</option>`).join("")}</select></label><label class="f">Patamar<select data-ch="gp">${[1, 2, 3, 4].map(t => `<option${t === ui.gp ? " selected" : ""}>${t}</option>`).join("")}</select></label><button class="btn hope" data-act="gen" style="align-self:end">Gerar</button></div>
    ${g ? `<div style="margin-top:12px"><p class="muted small" style="margin:0 0 8px">Estilo: <b>${ESTILO_PT[estiloAdv(g)]}</b></p>${statBlock({ ...g, src: "custom" }, { acts: `<div class="acts"><button class="btn hope" data-act="gsave">${icon("plus")} Salvar e editar</button><button class="btn" data-act="gadd">Adicionar a uma batalha</button></div>` })}</div>` : ""}</section>

  <section class="card"><h3>Complicação</h3><div class="row"><label class="f">Tema<select data-ch="cc">${[["geral", "Geral"], ...CATS].map(([k, n]) => `<option value="${k}"${k === ui.compCat ? " selected" : ""}>${n}</option>`).join("")}</select></label><button class="btn hope" data-act="comp" style="align-self:end">Sortear</button></div>
    ${ui.comp ? `<div class="note" style="margin-top:10px">${esc(ui.comp)}</div>` : ""}</section>

  <section class="card"><h3>Item de tesouro</h3><div class="row"><label class="f">Categoria<select data-ch="ic">${["Arma", "Armadura", "Consumível", "Item"].map(c => `<option${c === ui.itCat ? " selected" : ""}>${c}</option>`).join("")}</select></label>
    ${ui.itCat === "Arma" || ui.itCat === "Armadura" ? `<label class="f">Patamar<select data-ch="it"><option value="">Qualquer</option>${[1, 2, 3, 4].map(t => `<option${String(t) === String(ui.itTier) ? " selected" : ""}>${t}</option>`).join("")}</select></label>` : ""}
    <button class="btn hope" data-act="itgen" style="align-self:end">Sortear</button></div>
    ${it ? `<div class="card" style="margin-top:12px;background:var(--surface-2)">${itemHtml(it)}<div class="acts"><button class="btn sm hope" data-act="dar" data-k="${it.k}" data-id="${esc(it.x.id)}">Adicionar à ficha de um jogador</button></div></div>` : ""}</section>`;
}
function agrupar(b) { const g = []; b.unidades.forEach(u => { const x = g.find(y => y[2].ref === u.ref); x ? x[1]++ : g.push([u.ref, 1, u]); }); return g; }
function itemHtml(it) {
  const k = it.k, o = loc(k, it.x);
  if (k === "weapons") return `<div class="eyebrow">Arma · Patamar ${o.t}</div><h3>${esc(o.n)}</h3><div class="kv"><span><b>${esc(T(o.tr))}</b></span><span>${esc(T(o.rng))}</span><span><b>${esc(dmgPT(o.dmg))}</b></span><span>${esc(T(o.bur))}</span></div>${(o.f || []).map(f => `<p class="small"><b>${esc(f.n)}:</b> ${md(f.t)}</p>`).join("")}`;
  if (k === "armor") return `<div class="eyebrow">Armadura · Patamar ${o.t}</div><h3>${esc(o.n)}</h3><div class="kv"><span>Armadura <b>${esc(o.sc)}</b></span><span>Limiares <b>${esc(o.th)}</b></span></div>${(o.f || []).map(f => `<p class="small"><b>${esc(f.n)}:</b> ${md(f.t)}</p>`).join("")}`;
  return `<div class="eyebrow">${k === "consumables" ? "Consumível" : "Item"}</div><h3>${esc(o.n)}</h3><p class="small">${md(o.x)}</p>`;
}

// ---------- Notas ----------
function abaNotas() {
  return `<div class="acts" style="margin:0 0 14px"><button class="btn hope" data-act="notanova">${icon("plus")} Nova nota</button></div>
  ${GM.notas.length ? GM.notas.map(n => `<details class="track fold"><summary><h3>${esc(n.title || "Sem título")}</h3></summary><div class="tx">${mdBlock(n.body)}</div><div class="acts"><button class="btn sm" data-act="notaed" data-id="${n.id}">Editar</button><button class="btn sm ghost danger" data-act="notadel" data-id="${n.id}">Excluir</button></div></details>`).join("") : `<div class="empty"><h3>Sem notas</h3><p>Use para a visão geral do mundo, facções, linha do tempo e segredos do mestre.</p></div>`}`;
}
function editarNota(id) {
  const n = GM.notas.find(x => x.id === id) || { id: null, title: "", body: "" };
  const w = openSheet(`<label class="f">Título<input type="text" id="nt" value="${esc(n.title)}"></label><label class="f" style="margin-top:10px">Texto (aceita **negrito**, _itálico_ e listas com -)<textarea id="nb" style="min-height:220px">${esc(n.body)}</textarea></label><div class="acts"><button class="btn hope" id="nok">Salvar</button></div>`, { title: n.id ? "Editar nota" : "Nova nota", wide: true });
  w.querySelector("#nok").addEventListener("click", () => { const t = w.querySelector("#nt").value.trim() || "Sem título", b = w.querySelector("#nb").value; if (n.id) { n.title = t; n.body = b; } else GM.notas.unshift({ id: uid(), title: t, body: b }); salvarGM(); closeSheet(); app.render(true); });
}

// ---------- Ajuda: formato da cena complexa ----------
function ajudaCena() {
  const ex = EXEMPLO_CENA ? JSON.stringify(EXEMPLO_CENA, null, 2) : "";
  return `<section class="card" id="ajuda-cena" style="margin-top:12px"><h3>Cena complexa: o formato</h3>
    <p class="muted small" style="margin-top:2px">Para momentos de tensão que não são combate (perseguição, infiltração, ritual). A cena é movida por <b>Contadores em disputa</b> e por uma tabela de resultados ligada aos dados de dualidade. Adversários são opcionais. O <code>formato</code> continua sendo <code>daggerheart-batalha</code>; o tipo vem no campo <code>tipo</code>.</p>
    <ul class="small" style="padding-left:1.2em;margin:8px 0">
      <li><b>Cabeçalho:</b> <code>"versao": 2</code> e <code>"tipo": "cena"</code>. JSON de batalha (versão 1, ou sem <code>tipo</code>) continua funcionando igual.</li>
      <li><b>Obrigatórios:</b> <code>nome</code>, <code>objetivo</code>, <code>contagens</code> (pelo menos 1, com <code>nome</code>, <code>caixas</code> e <code>lado</code> “jogadores” ou “mestre”), <code>resultados</code> (as 5 chaves: <code>critico</code>, <code>sucesso_esperanca</code>, <code>sucesso_medo</code>, <code>falha_esperanca</code>, <code>falha_medo</code>, cada uma com <code>texto</code> e <code>efeitos</code>) e <code>fim.vitoria</code>.</li>
      <li><b>Efeitos:</b> <code>{ "contagem": "Fuga", "delta": 1 }</code>. Positivo marca caixas, negativo apaga; nunca passa do total nem fica abaixo de 0. Todo nome de contagem citado precisa existir em <code>contagens</code>.</li>
      <li><b>Opcionais:</b> <code>medo</code> (jogadas do mestre com <code>custo</code> e <code>limite</code> “rodada” ou “cena”), <code>jogadores_usos</code> (Esperança ou Estresse), <code>gatilhos</code> (<code>quando</code>, <code>uma_vez</code>), <code>fim.derrota</code>, <code>fim.empate</code>, <code>ambiente</code>, <code>adversarios</code> (mesmo formato da batalha), <code>ciclo</code>, <code>pressao</code>, <code>dificuldade_rolagem</code>, <code>notas</code>, <code>recompensas</code> e <code>lembretes</code> (o que não esquecer: <code>titulo</code>, <code>texto</code>, <code>tipo</code> “obrigatorio”, “condicao” ou “geral”, <code>adversario</code>).</li>
      <li><b>Pressão de Fim de Rodada (<code>pressao</code>, opcional):</b> homebrew. No fim de <i>toda</i> rodada, o PJ com o <b>pior resultado</b> (empate: o mestre escolhe) faz uma reação de <code>atributo</code> (padrão Agilidade) na <code>dificuldade</code> (omitida: usa <code>dificuldade_rolagem</code>). <b>Falha:</b> dano da faixa em que está o Contador do mestre (<code>contagem</code>, obrigatoriamente do lado “mestre”). <b>Sucesso:</b> marca 1 Estresse. <b>Crítico:</b> ignora o efeito. Não custa Medo, não altera Contadores e não substitui as jogadas de Medo, que continuam extras. <code>faixas</code> (<code>de</code>, <code>ate</code>, <code>dano</code> em dados + “fís” ou “mág”) não podem se sobrepor nem passar das caixas da contagem; omitidas, o site gera por terços das caixas com o dano do <code>patamar</code> (T1 1d6+2 / 1d8+3 / 1d10+4; T2 2d6+3 / 2d8+3 / 2d10+4; T3 3d8+3 / 3d10+4 / 3d12+5; T4 4d8+10 / 4d10+12 / 4d12+15). Também aceita <code>sucesso</code>, <code>critico</code> e <code>texto</code>. Veja o exemplo completo abaixo. Cenas sem <code>pressao</code> funcionam como sempre.</li>
      <li><b>Na mesa:</b> toque no resultado da rolagem para aplicar os efeitos. Resultados “com Medo” somam +1 ao Medo do mestre (dá para desligar nas opções da cena). Gatilhos viram alertas; o fim aparece quando a contagem de vitória ou de derrota enche. Ao tocar em “Próxima rodada”, a Pressão (se houver) pede o resultado: Falhou, Passou, Crítico ou Pular. Dá para desfazer a última ação e ver tudo no log.</li>
      <li><b>Nome:</b> use “Sessão N · Nome da sessão · Título” e a lista fica em ordem de sessão.</li>
      <li><b>Vários blocos:</b> cole a resposta inteira; cada bloco JSON vira uma batalha ou uma cena.</li></ul>
    ${ex ? `<details class="more"><summary>Ver o exemplo completo (Fuga pelos Telhados)</summary><pre class="code-block help-code">${esc(ex)}</pre></details>
    <div class="acts"><button class="btn sm" data-act="cpcena">${icon("copy")} Copiar exemplo</button><button class="btn sm ghost" data-act="tstcena">Testar no importador</button></div>` : ""}</section>`;
}

// ---------- Conectar IA ----------
function abaIA() {
  return `<section class="card"><h3>Como funciona</h3>
    <ol class="steps"><li><b>Configure o projeto uma vez.</b> Cole as instruções abaixo nas instruções do seu projeto do Claude e adicione o catálogo como arquivo do projeto.</li>
    <li><b>Peça a batalha.</b> Ex.: “Monte a emboscada na ponte para 4 jogadores de nível 2”. O Claude responde com a cena e um bloco JSON.</li>
    <li><b>Importe aqui.</b> Copie a resposta, abra <a href="#/mestre/importar">Importar da IA</a>, cole e confira. A batalha aparece pronta, com todos os adversários, inclusive os que o Claude inventou.</li></ol>
    <div class="acts"><a class="btn hope" href="#/mestre/importar">${icon("sparkle")} Importar da IA</a></div></section>
  <section class="card" style="margin-top:12px"><h3>1. Instruções do projeto</h3><p class="muted small">Explica o formato, as regras de orçamento e os parâmetros por patamar.</p>
    <div class="acts"><button class="btn" data-act="cpinst">${icon("copy")} Copiar instruções</button><button class="btn" data-act="dlinst">Baixar .md</button></div></section>
  <section class="card" style="margin-top:12px"><h3>2. Catálogo de adversários</h3><p class="muted small">Lista com nome, patamar, tipo e números de ${adversarios().filter(a => a.src !== "custom").length} adversários e ${ambientes().length} ambientes${hfOn() ? ", incluindo a expansão Hope & Fear" : ""}. Anexe ao projeto como conhecimento; se mudar a opção da expansão, baixe de novo.</p>
    <div class="acts"><button class="btn" data-act="dlcat">Baixar catálogo .md</button></div></section>
  <section class="card" style="margin-top:12px"><h3>Exemplo de resposta</h3><pre class="code-block">${esc(JSON.stringify(EXEMPLO_JSON, null, 2))}</pre><div class="acts"><button class="btn sm" data-act="cpex">${icon("copy")} Copiar exemplo</button><button class="btn sm ghost" data-act="tstex">Testar no importador</button></div></section>
  ${ajudaCena()}`;
}
function baixar(nome, txt, tipo = "text/markdown") { const b = new Blob([txt], { type: tipo + ";charset=utf-8" }), u = URL.createObjectURL(b), a = document.createElement("a"); a.href = u; a.download = nome; a.click(); setTimeout(() => URL.revokeObjectURL(u), 1500); }
const copiar = (t, m) => navigator.clipboard.writeText(t).then(() => toast(m), () => toast("O navegador bloqueou a cópia"));

// ---------- Migração do Mesa do Mestre antigo ----------
let antigoCache;
async function lerAntigo() {
  if (antigoCache !== undefined) return antigoCache;
  let S0 = store.get("mesa-mestre-dh-v1", null);
  if (sb && user()) { try { const { data } = await sb.from("estados").select("data").eq("user_id", user().id).maybeSingle(); const r = data && data.data && data.data.S; if (r && (!S0 || (r.ts || 0) > (S0.ts || 0))) S0 = r; } catch {} }
  antigoCache = S0 && S0.camps ? S0 : null;
  return antigoCache;
}
function resumoAntigo(o) { const bs = o.camps.filter(c => c.combat && c.combat.list && c.combat.list.length).length; return { cus: (o.custom || []).length, bat: bs, lore: o.camps.reduce((s, c) => s + (c.lore || []).length, 0) }; }
function antigoAviso() {
  if (GM.migrado || !antigoCache) return "";
  const r = resumoAntigo(antigoCache);
  if (!r.cus && !r.bat && !r.lore) return "";
  return `<div class="note" style="margin-bottom:14px"><b>Dados da versão antiga encontrados:</b> ${r.cus} adversário(s) criado(s), ${r.bat} combate(s) e ${r.lore} nota(s) de lore. <div class="acts" style="margin-top:8px"><button class="btn sm hope" data-act="migrar">Importar para cá</button><button class="btn sm ghost" data-act="ignorar">Ignorar</button></div></div>`;
}
function migrar() {
  const o = antigoCache; let c = 0, b = 0, n = 0;
  (o.custom || []).forEach(a => { if (!GM.custom.some(x => norm(x.name) === norm(a.name))) { GM.custom.push({ id: uid(), name: a.name, tier: a.tier, type: a.type, horde: a.horde || "", desc: a.desc || "", mot: a.mot || "", dif: String(a.dif), th: a.th, hp: String(a.hp), st: String(a.st), atk: a.atk, wpn: a.wpn, rng: a.rng, dmg: a.dmg, xp: a.xp || "", al: [a.name], f: (a.f || []).map(f => ({ n: f.n, k: f.k || "", t: f.pt || f.t })), cat: "" }); c++; } });
  o.camps.forEach(camp => {
    const cb = camp.combat;
    if (cb && cb.list && cb.list.length) {
      const bt = novaBatalha({ nome: camp.name + ": combate salvo", jogadores: cb.players || 4, ajuste: cb.adjust || 0, notas: cb.notes || "" });
      bt.medo = cb.fear || 0; bt.status = "ativa"; bt.proxNum = cb.nextNum || cb.list.length + 1;
      bt.unidades = cb.list.map(x => ({ ...x, ref: x.src || x.name, horde: x.horde || "" }));
      bt.contagens = (cb.cds || []).map(d => ({ id: d.id || uid(), n: d.n, size: d.size, val: d.val }));
      GM.batalhas.push(bt); b++;
    }
    (camp.lore || []).forEach(l => { GM.notas.push({ id: uid(), title: `${camp.name}: ${l.title}`, body: l.body || "" }); n++; });
  });
  GM.migrado = true; salvarGM(); toast(`Importado: ${c} adversário(s), ${b} combate(s), ${n} nota(s)`); app.render(true);
}

// ---------- Eventos ----------
export async function on(a, el, ev) {
  const mod = modulo(location.hash.replace(/^#\/?mestre\/?/, "").split("/").map(decodeURIComponent));
  if (mod) return mod.on(a, el, ev);
  const id = el.dataset.id;
  if (a.startsWith("tk") && tokensOn(a, el)) return;
  if (a.startsWith("lc-")) { await Locais.on(a, el); return; }
  if (a.startsWith("mp-")) { await Mapas.on(a, el); return; }
  if (ui.aba === "mapas" && /^u/.test(a) && Mapas.unidade(a, el)) return;
  switch (a) {
    case "aba": ui.aba = el.dataset.v; ui.maisAberto = false; history.replaceState(null, "", "#/mestre?aba=" + ui.aba); if (ui.aba === "batalhas") lerAntigo().then(() => app.render(true)); app.render(true); return;
    case "nova": {
      const mesas = mesasDoMestre(), mp = mesaPadrao();
      const w = openSheet(`<label class="f">Nome<input type="text" id="bn" placeholder="Ex.: Emboscada na ponte"></label><div class="grid2" style="margin-top:10px"><label class="f">Jogadores<input type="number" id="bj" min="1" max="8" value="${(mp && fichasDaMesa(mp).length) ? Math.min(8, fichasDaMesa(mp).length) : 4}"></label><label class="f">Mesa<select id="bm"><option value="">Nenhuma</option>${mesas.map(m => `<option value="${m.id}"${mp === m.id ? " selected" : ""}>${esc(m.nome)}</option>`).join("")}</select></label></div><div class="acts"><button class="btn hope" id="bok">Criar e abrir</button></div>`, { title: "Nova batalha" });
      w.querySelector("#bm").addEventListener("change", e => { if (e.target.value) { const n = fichasDaMesa(e.target.value).length; if (n) w.querySelector("#bj").value = Math.min(8, n); } });
      w.querySelector("#bok").addEventListener("click", () => { const b = novaBatalha({ nome: w.querySelector("#bn").value.trim() || "Nova batalha", jogadores: Math.max(1, parseInt(w.querySelector("#bj").value, 10) || 4), mesa: w.querySelector("#bm").value || null }); salvarBatalha(b); closeSheet(); location.hash = "#/mestre/batalha/" + b.id; });
      return;
    }
    case "ftipo": ui.ft = el.dataset.v; app.render(true); return;
    case "mesaat": setMesaAtiva(el.dataset.v); app.render(true); return;
    case "mst-mais": ui.maisAberto = !ui.maisAberto; app.render(true); return;
    case "bmover": ev && ev.preventDefault(); moverRegistro(id); return;
    case "migrar": migrar(); return;
    case "ignorar": GM.migrado = true; salvarGM(); app.render(true); return;
    case "livro": ui.livro = el.dataset.v; ui.q = ""; app.render(true); return;
    case "verladv": { const x = adversarios().find(y => y.name === el.dataset.n && y.src === el.dataset.s); if (x) verAdv(x); return; }
    case "verenv": { const e = ambientes().find(x => x.name === el.dataset.n); if (e) openSheet(envBlock(e), { title: e.name, wide: true }); return; }
    case "rcgen": ui.rcRes = gerarBatalha({ tema: ui.rc.tema, tier: ui.rc.tier, jogadores: ui.rc.jog, ajuste: ui.rc.adj }); ui.rcNomeado = !!ui.rc.nomear; if (ui.rc.nomear) nomearBatalha(ui.rcRes, ui.rc.grupo); break;
    case "rcnomes": if (ui.rcRes) nomearBatalha(ui.rcRes, ui.rc.grupo); break;
    case "rcuse": { const b = ui.rcRes; b.nome = `Batalha de patamar ${ui.rc.tier}`; salvarBatalha(b); ui.rcRes = null; location.hash = "#/mestre/batalha/" + b.id; return; }
    case "gen": ui.gen = gerarAdversario(ui.gt, ui.gp); break;
    case "gsave": { const x = { ...ui.gen, al: [ui.gen.name], src: undefined }; delete x.baseTier; GM.custom.unshift(x); salvarGM(); location.hash = "#/mestre/adversario/" + x.id; return; }
    case "gadd": escolherBatalha({ ...ui.gen, src: "custom" }); return;
    case "comp": ui.comp = sortear(COMPLICACOES[ui.compCat]); break;
    case "dar": darItem(el.dataset.k, el.dataset.id); return;
    case "itgen": { const k = { Arma: "weapons", Armadura: "armor", "Consumível": "consumables", Item: "items" }[ui.itCat]; let l = list(k); if (ui.itTier && (k === "weapons" || k === "armor")) l = l.filter(x => x.t === +ui.itTier); if (l.length) ui.it = { k, x: sortear(l) }; break; }
    case "notanova": editarNota(null); return;
    case "notaed": editarNota(id); return;
    case "notadel": if (await confirmar("Excluir esta nota?", { ok: "Excluir", perigo: true })) { GM.notas = GM.notas.filter(n => n.id !== id); salvarGM(); app.render(true); } return;
    case "cpinst": copiar(instrucoesIA(), "Instruções copiadas: cole no projeto do Claude"); return;
    case "dlinst": baixar("instrucoes-batalhas-daggerheart.md", instrucoesIA()); return;
    case "dlcat": baixar("catalogo-adversarios-daggerheart.md", catalogoMD()); return;
    case "cpex": copiar(JSON.stringify(EXEMPLO_JSON, null, 2), "Exemplo copiado"); return;
    case "cpcena": copiar(JSON.stringify(EXEMPLO_CENA, null, 2), "Exemplo copiado"); return;
    case "tstcena": Importar.preencher("```json\n" + JSON.stringify(EXEMPLO_CENA, null, 2) + "\n```"); location.hash = "#/mestre/importar"; return;
    case "tstex": Importar.preencher(JSON.stringify(EXEMPLO_JSON, null, 2)); location.hash = "#/mestre/importar"; return;
  }
  app.render(true);
}
export function input(k, el) {
  const mod = modulo(location.hash.replace(/^#\/?mestre\/?/, "").split("/"));
  if (mod) return mod.input(k, el);
  if (k.startsWith("mp-")) { Mapas.input(k, el); return; }
  if (k === "bq") { ui.bq = el.value; const l = document.getElementById("lreg"); if (l) l.innerHTML = listaRegistros(); return; }
  if (k === "q") { ui.q = el.value; atualiza(); }
  if (k === "rc") ui.rc[el.dataset.f] = parseInt(el.value, 10) || 1;
}
const atualiza = debounce(() => { const el = document.getElementById("liv"); if (el) el.innerHTML = listaBib(); }, 150);
export function change(k, el) {
  const mod = modulo(location.hash.replace(/^#\/?mestre\/?/, "").split("/"));
  if (mod) return mod.change(k, el);
  if (k.startsWith("mp-")) { Mapas.change(k, el); return; }
  if (k === "mesaat") { setMesaAtiva(el.value); app.render(true); return; }
  if (Locais.change(k, el)) return;
  if (k === "tkon") { TK().on = el.checked; salvarGM(); app.render(true); return; }
  if (k === "tkmax") { const t = TK(); t.max = Math.min(9, Math.max(1, parseInt(el.value, 10) || 3)); t.jog.forEach(j => (j.gasto = Math.min(j.gasto, t.max))); salvarGM(); app.render(true); return; }
  if (k === "f") ui[el.dataset.f] = el.value;
  else if (k === "rc") ui.rc[el.dataset.f] = el.dataset.f === "tema" ? el.value : parseInt(el.value, 10);
  else if (k === "rcn") ui.rc[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value;
  else if (k === "gt") ui.gt = el.value;
  else if (k === "gp") ui.gp = +el.value;
  else if (k === "cc") ui.compCat = el.value;
  else if (k === "ic") { ui.itCat = el.value; ui.it = null; }
  else if (k === "it") ui.itTier = el.value;
  app.render(true);
}
// carrega dados antigos ao abrir o hub
lerAntigo().then(() => { if (location.hash.startsWith("#/mestre")) app.render(true); });
// Fecha o menu "Mais" ao clicar fora dele
document.addEventListener("click", e => { if (ui.maisAberto && !e.target.closest(".mst-mais")) { ui.maisAberto = false; const d = document.querySelector(".mst-mais"); if (d) d.open = false; } });

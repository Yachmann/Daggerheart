// Mesa pedida pela IA: o JSON pode trazer "mesa": "Nome da mesa". O importador acha a mesa do mestre com esse nome
// (sem diferenciar maiúsculas e acentos) ou oferece criá-la ao salvar. Valor "+Nome" = mesa a criar.
import { esc, norm } from "./util.js";
import { S, user, criarMesa } from "./store.js";

const chave = s => norm(s).replace(/\s+/g, " ").trim();
export const mesaNoTexto = t => { const m = /"mesa"\s*:\s*"([^"\n]{1,80})"/.exec(t || ""); return m ? m[1].trim() : ""; };

// Id da mesa existente com esse nome (prefere as do próprio mestre) ou "+Nome" para criar.
export function resolverMesa(nome) {
  if (!nome) return "";
  const eu = user() && user().id, todas = S.mesas || [];
  const m = todas.find(x => x.mestre === eu && chave(x.nome) === chave(nome)) || todas.find(x => chave(x.nome) === chave(nome));
  return m ? m.id : user() ? "+" + nome : "";
}
export const ehNova = v => typeof v === "string" && v.startsWith("+");
// Opções extras do select: a mesa a criar (se houver) e "Nova mesa…".
export const opcoesNova = v => `${ehNova(v) ? `<option value="${esc(v)}" selected>＋ Criar a mesa “${esc(v.slice(1))}”</option>` : ""}${user() ? `<option value="+">＋ Nova mesa…</option>` : ""}`;
// Valor escolhido no select; "+" pergunta o nome. Devolve null se o mestre cancelar.
export function escolherMesa(v) {
  if (v !== "+") return v;
  const n = (prompt("Nome da nova mesa (ex.: o nome da one-shot):") || "").trim();
  return n ? resolverMesa(n) || "" : null;
}
// Garante que a mesa existe antes de salvar: cria "+Nome" e devolve o id (ou null).
export async function garantirMesa(v) {
  if (!v) return null;
  if (!ehNova(v)) return v;
  const m = await criarMesa(v.slice(1));
  return m.id;
}

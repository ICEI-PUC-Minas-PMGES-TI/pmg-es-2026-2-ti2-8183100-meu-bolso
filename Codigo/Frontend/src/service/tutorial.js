// Estado do tutorial/onboarding, guardado no localStorage por usuário.
//
// Guarda, por e-mail do usuário: se já viu o tour de boas-vindas e quais telas
// já mostraram a dica contextual. É só preferência de UI (não é dado
// financeiro), por isso não vai para o back-end.

import { obterUsuario } from "./Api";

const PREFIXO = "meubolso:tutorial:";

// Identificador do usuário atual (e-mail; cai em "anon" se não houver sessão).
function chaveUsuario() {
  const usuario = obterUsuario();
  const id = usuario?.email || usuario?.id || "anon";
  return `${PREFIXO}${id}`;
}

function lerEstado() {
  try {
    return JSON.parse(localStorage.getItem(chaveUsuario())) ?? {};
  } catch {
    return {};
  }
}

function gravarEstado(estado) {
  try {
    localStorage.setItem(chaveUsuario(), JSON.stringify(estado));
  } catch {
    // Sem localStorage (modo privado/cheio): o tutorial volta a aparecer, sem erro.
  }
}

/** true se o usuário ainda não viu o tour de boas-vindas. */
export function deveMostrarBoasVindas() {
  return lerEstado().boasVindas !== true;
}

/** Marca o tour de boas-vindas como visto. */
export function marcarBoasVindasVisto() {
  gravarEstado({ ...lerEstado(), boasVindas: true });
}

/** true se a dica contextual daquela tela ainda não foi mostrada. */
export function deveMostrarDica(tela) {
  const telas = lerEstado().telas ?? {};
  return telas[tela] !== true;
}

/** Marca a dica de uma tela como vista. */
export function marcarDicaVista(tela) {
  const estado = lerEstado();
  gravarEstado({ ...estado, telas: { ...(estado.telas ?? {}), [tela]: true } });
}

/** Zera tudo: o tour e as dicas voltam a aparecer (botão "Rever tutorial"). */
export function reiniciarTutorial() {
  try {
    localStorage.removeItem(chaveUsuario());
  } catch {
    // Ignora falhas de escrita.
  }
}

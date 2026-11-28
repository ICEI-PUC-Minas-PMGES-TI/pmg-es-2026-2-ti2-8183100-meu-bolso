// Cotações de moedas em reais.
//
// Usa a AwesomeAPI (https://economia.awesomeapi.com.br), uma API pública e
// gratuita: a chamada é feita sem chave e sem header de credenciais, para não
// enviar o token do usuário a terceiros. Por isso também não passa pelo wrapper
// de service/Api.js, que encerra a sessão no 401.

const URL_BASE = "https://economia.awesomeapi.com.br/json/last/";

// Tempo máximo de espera da requisição.
const TIMEOUT_MS = 8000;

// Guarda o último resultado válido em memória por um tempo, para evitar bater na
// API a cada abertura da tela. O cache é separado por combinação de códigos.
const CACHE_MS = 60_000;

// Catálogo de moedas disponíveis (código ISO + nome exibido).
export const MOEDAS_DISPONIVEIS = [
  { codigo: "USD", nome: "Dólar" },
  { codigo: "EUR", nome: "Euro" },
  { codigo: "GBP", nome: "Libra" },
  { codigo: "JPY", nome: "Iene" },
  { codigo: "CHF", nome: "Franco suíço" },
  { codigo: "CAD", nome: "Dólar canadense" },
  { codigo: "AUD", nome: "Dólar australiano" },
  { codigo: "ARS", nome: "Peso argentino" },
  { codigo: "CNY", nome: "Yuan" },
  { codigo: "BTC", nome: "Bitcoin" },
];

// Seleção padrão quando nada é informado (ou nada válido sobra).
export const MOEDAS_PADRAO = ["USD", "EUR", "GBP"];

// Entre 1 e 3 moedas por consulta.
const MAX_MOEDAS = 3;

// Nome de cada código, para montar a saída.
const NOME_POR_CODIGO = new Map(
  MOEDAS_DISPONIVEIS.map((m) => [m.codigo, m.nome]),
);

// Cache por combinação de códigos: chave "USD,EUR" -> { quando, dados }.
const cachePorChave = new Map();

// Converte para número e garante que é finito (rejeita "", null, NaN...).
function numero(valor, campo, codigo) {
  const n = Number(valor);
  if (!Number.isFinite(n)) {
    throw new Error(`Cotação do ${codigo} com ${campo} inválido.`);
  }
  return n;
}

// Normaliza a lista pedida: só códigos do catálogo, sem repetidos, no máximo 3.
// Sem nenhum válido, volta ao padrão.
function normalizarCodigos(codigos) {
  const vistos = new Set();
  const validos = [];
  for (const bruto of codigos ?? []) {
    const codigo = String(bruto ?? "").toUpperCase();
    if (NOME_POR_CODIGO.has(codigo) && !vistos.has(codigo)) {
      vistos.add(codigo);
      validos.push(codigo);
      if (validos.length === MAX_MOEDAS) break;
    }
  }
  return validos.length > 0 ? validos : MOEDAS_PADRAO;
}

// Chave da resposta da API para um código (ex.: "USD" -> "USDBRL").
function chaveResposta(codigo) {
  return `${codigo}BRL`;
}

/**
 * Busca as cotações em reais das moedas pedidas.
 * @param {string[]} codigos de 1 a 3 códigos do catálogo (sem repetidos);
 *   inválidos são ignorados e, sem nenhum válido, usa MOEDAS_PADRAO.
 * @returns {Promise<Array>} na ordem pedida, cada item
 *   { codigo, nome, valor, variacao }.
 *
 * Lança Error quando a resposta não é ok, falta alguma moeda, algum número é
 * inválido ou a requisição estoura o tempo limite.
 */
export async function obterCotacoes(codigos = MOEDAS_PADRAO) {
  const alvo = normalizarCodigos(codigos);
  const chaveCache = alvo.join(",");

  const emCache = cachePorChave.get(chaveCache);
  if (emCache && Date.now() - emCache.quando < CACHE_MS) {
    return emCache.dados;
  }

  const pares = alvo.map((c) => `${c}-BRL`).join(",");
  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), TIMEOUT_MS);

  let resposta;
  try {
    resposta = await fetch(`${URL_BASE}${pares}`, {
      signal: controlador.signal,
    });
  } catch (erro) {
    if (erro?.name === "AbortError") {
      throw new Error("Tempo esgotado ao buscar as cotações.");
    }
    throw new Error("Não foi possível buscar as cotações.");
  } finally {
    clearTimeout(limite);
  }

  if (!resposta.ok) {
    throw new Error("Não foi possível buscar as cotações.");
  }

  const dados = await resposta.json().catch(() => {
    throw new Error("Resposta de cotações inválida.");
  });

  const cotacoes = alvo.map((codigo) => {
    const item = dados[chaveResposta(codigo)];
    if (!item) {
      throw new Error(`Cotação do ${codigo} não encontrada.`);
    }
    return {
      codigo,
      nome: NOME_POR_CODIGO.get(codigo),
      valor: numero(item.bid, "valor", codigo),
      variacao: numero(item.pctChange, "variação", codigo),
    };
  });

  cachePorChave.set(chaveCache, { quando: Date.now(), dados: cotacoes });
  return cotacoes;
}

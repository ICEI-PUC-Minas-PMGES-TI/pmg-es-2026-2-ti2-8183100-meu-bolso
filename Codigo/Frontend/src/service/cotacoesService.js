// Cotações de moedas (Dólar, Euro e Libra) em reais.
//
// Usa a AwesomeAPI (https://economia.awesomeapi.com.br), uma API pública e
// gratuita: a chamada é feita sem chave e sem header de credenciais, para não
// enviar o token do usuário a terceiros. Por isso também não passa pelo wrapper
// de service/Api.js, que encerra a sessão no 401.

const URL_COTACOES =
  "https://economia.awesomeapi.com.br/json/last/USD-BRL,EUR-BRL,GBP-BRL";

// Tempo máximo de espera da requisição.
const TIMEOUT_MS = 8000;

// Guarda o último resultado válido em memória por um tempo, para evitar bater na
// API a cada abertura da tela.
const CACHE_MS = 60_000;

// Ordem e rótulos de saída. A chave é a usada na resposta da API (ex.: "USDBRL").
const MOEDAS = [
  { chave: "USDBRL", codigo: "USD", nome: "Dólar" },
  { chave: "EURBRL", codigo: "EUR", nome: "Euro" },
  { chave: "GBPBRL", codigo: "GBP", nome: "Libra" },
];

let cache = null; // { quando: number, dados: Array }

// Converte para número e garante que é finito (rejeita "", null, NaN...).
function numero(valor, campo, codigo) {
  const n = Number(valor);
  if (!Number.isFinite(n)) {
    throw new Error(`Cotação do ${codigo} com ${campo} inválido.`);
  }
  return n;
}

/**
 * Busca as cotações de Dólar, Euro e Libra em reais.
 * Devolve sempre um array nesta ordem: USD, EUR, GBP, onde cada item é
 * { codigo, nome, valor, variacao }.
 *
 * Lança Error quando a resposta não é ok, falta alguma moeda, algum número é
 * inválido ou a requisição estoura o tempo limite.
 */
export async function obterCotacoes() {
  if (cache && Date.now() - cache.quando < CACHE_MS) {
    return cache.dados;
  }

  const controlador = new AbortController();
  const limite = setTimeout(() => controlador.abort(), TIMEOUT_MS);

  let resposta;
  try {
    resposta = await fetch(URL_COTACOES, { signal: controlador.signal });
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

  const cotacoes = MOEDAS.map(({ chave, codigo, nome }) => {
    const item = dados[chave];
    if (!item) {
      throw new Error(`Cotação do ${codigo} não encontrada.`);
    }
    return {
      codigo,
      nome,
      valor: numero(item.bid, "valor", codigo),
      variacao: numero(item.pctChange, "variação", codigo),
    };
  });

  cache = { quando: Date.now(), dados: cotacoes };
  return cotacoes;
}

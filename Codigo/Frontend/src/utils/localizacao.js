/**
 * Helpers de localização: idioma/locale atuais e formatadores de data e número
 * sensíveis ao idioma, com cache e fuso fixo (America/Sao_Paulo).
 */
import i18n from "../i18n";
import { IDIOMA_PADRAO, LOCALES, FUSO_HORARIO, normalizar } from "../i18n";

/** Idioma atual ('pt' | 'en'), caindo no padrão se algo estranho vier. */
export function idiomaAtual() {
  return normalizar(i18n.language) || IDIOMA_PADRAO;
}

/** Locale completo atual ('pt-BR' | 'en-US'). */
export function localeAtual() {
  return LOCALES[idiomaAtual()];
}

// Cache de formatadores por locale+opções (criar Intl.* é caro).
const cacheData = new Map();
const cacheNumero = new Map();

function chaveCache(locale, opcoes) {
  return `${locale}|${JSON.stringify(opcoes || {})}`;
}

/** Intl.DateTimeFormat com cache e timeZone fixo. */
export function formatadorData(opcoes = {}) {
  const locale = localeAtual();
  const chave = chaveCache(locale, opcoes);
  if (!cacheData.has(chave)) {
    cacheData.set(
      chave,
      new Intl.DateTimeFormat(locale, { timeZone: FUSO_HORARIO, ...opcoes }),
    );
  }
  return cacheData.get(chave);
}

/** Intl.NumberFormat com cache. */
export function formatadorNumero(opcoes = {}) {
  const locale = localeAtual();
  const chave = chaveCache(locale, opcoes);
  if (!cacheNumero.has(chave)) {
    cacheNumero.set(chave, new Intl.NumberFormat(locale, opcoes));
  }
  return cacheNumero.get(chave);
}

/**
 * Abreviação do mês no idioma atual a partir da chave "AAAA-MM".
 * Ex.: "2026-11" -> "nov." (pt) / "Nov" (en). Primeira letra maiúscula e
 * sem ponto final, para caber nos eixos dos gráficos.
 */
export function mesCurto(chave) {
  const [ano, mes] = String(chave).split("-").map(Number);
  const data = new Date(ano, (mes || 1) - 1, 15);
  const texto = formatadorData({ month: "short" }).format(data).replace(/\.$/, "");
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/**
 * Mês por extenso com o ano, no idioma atual, a partir da chave "AAAA-MM".
 * Ex.: "2026-11" -> "novembro de 2026" (pt) / "November 2026" (en).
 */
export function mesExtenso(chave) {
  const [ano, mes] = String(chave).split("-").map(Number);
  const data = new Date(ano, (mes || 1) - 1, 15);
  return formatadorData({ month: "long", year: "numeric" }).format(data);
}

/**
 * Descritor de um dia a partir de "AAAA-MM-DD", no idioma atual.
 * Ex.: "sex., 21 de nov." (pt) / "Fri, Nov 21" (en). Usado por listas que
 * agrupam lançamentos por dia.
 */
export function diaCurto(dataISO) {
  const [ano, mes, dia] = String(dataISO).split("-").map(Number);
  const data = new Date(ano, (mes || 1) - 1, dia || 1);
  return formatadorData({ weekday: "short", day: "numeric", month: "short" }).format(data);
}

/** Mapeia a contagem para a categoria de plural simples (1 = singular). */
export const paraPlural = (n) => (n === 1 ? 1 : 2);

/** Garante que o valor seja tratado como lista (array vazio se não for). */
export const comoLista = (v) => (Array.isArray(v) ? v : []);

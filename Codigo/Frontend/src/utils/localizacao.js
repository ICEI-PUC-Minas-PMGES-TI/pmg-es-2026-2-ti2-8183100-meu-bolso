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

/** Mapeia a contagem para a categoria de plural simples (1 = singular). */
export const paraPlural = (n) => (n === 1 ? 1 : 2);

/** Garante que o valor seja tratado como lista (array vazio se não for). */
export const comoLista = (v) => (Array.isArray(v) ? v : []);

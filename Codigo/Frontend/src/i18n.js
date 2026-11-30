/**
 * Configuração da internacionalização (i18next + react-i18next).
 *
 * Importado uma vez no main.jsx, ANTES do App. Expõe as constantes de idioma,
 * helpers de leitura/gravação da escolha no localStorage e mantém o <html lang>,
 * a meta description e a sincronização entre abas sempre em dia.
 */
import i18n from "i18next";
import { initReactI18next } from "react-i18next";

import pt from "./locales/pt";
import en from "./locales/en";

export const IDIOMAS = ["pt", "en"];
export const IDIOMA_PADRAO = "pt";
export const CHAVE_IDIOMA = "meubolso-idioma";

// Mapa de cada idioma para o valor do atributo <html lang>.
export const LANG_HTML = { pt: "pt-BR", en: "en" };

// Mapa de cada idioma para o locale completo (usado no Accept-Language e no Intl).
export const LOCALES = { pt: "pt-BR", en: "en-US" };

export const FUSO_HORARIO = "America/Sao_Paulo";

/** 2 primeiras letras; só aceita idiomas suportados, senão null. */
export function normalizar(valor) {
  if (!valor || typeof valor !== "string") return null;
  const curto = valor.trim().slice(0, 2).toLowerCase();
  return IDIOMAS.includes(curto) ? curto : null;
}

/** Lê o idioma salvo no localStorage (null se não houver/for inválido). */
export function lerIdiomaSalvo() {
  try {
    return normalizar(localStorage.getItem(CHAVE_IDIOMA));
  } catch {
    return null;
  }
}

/** Salva a escolha de idioma no localStorage. */
export function salvarIdioma(idioma) {
  try {
    const normalizado = normalizar(idioma);
    if (normalizado) localStorage.setItem(CHAVE_IDIOMA, normalizado);
  } catch {
    // Ignora falhas de armazenamento (modo privado, cota, etc).
  }
}

// Atualiza o <html lang> e a meta description conforme o idioma atual.
function aplicarNoDocumento(idioma) {
  if (typeof document === "undefined") return;
  const lang = LANG_HTML[idioma] || LANG_HTML[IDIOMA_PADRAO];
  document.documentElement.setAttribute("lang", lang);

  const descricao = i18n.t("meta.descricao", { defaultValue: "" });
  if (descricao) {
    let meta = document.querySelector('meta[name="description"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.setAttribute("name", "description");
      document.head.appendChild(meta);
    }
    meta.setAttribute("content", descricao);
  }
}

i18n.use(initReactI18next).init({
  resources: {
    pt: { translation: pt },
    en: { translation: en },
  },
  lng: lerIdiomaSalvo() || IDIOMA_PADRAO,
  fallbackLng: IDIOMA_PADRAO,
  supportedLngs: IDIOMAS,
  interpolation: { escapeValue: false },
  returnNull: false,
});

// No início e a cada troca de idioma: salvar, atualizar <html lang> e a meta.
aplicarNoDocumento(i18n.language);
i18n.on("languageChanged", (idioma) => {
  const normalizado = normalizar(idioma) || IDIOMA_PADRAO;
  salvarIdioma(normalizado);
  aplicarNoDocumento(normalizado);
});

// Sincroniza o idioma entre abas: ao mudar o localStorage em outra aba, troca aqui.
if (typeof window !== "undefined") {
  window.addEventListener("storage", (evento) => {
    if (evento.key !== CHAVE_IDIOMA) return;
    const novo = normalizar(evento.newValue);
    if (novo && novo !== i18n.language) {
      i18n.changeLanguage(novo);
    }
  });
}

export default i18n;

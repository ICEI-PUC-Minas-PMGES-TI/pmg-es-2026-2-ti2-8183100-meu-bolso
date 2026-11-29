import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";

import i18n, { IDIOMAS } from "../i18n";
import { idiomaAtual } from "../utils/localizacao";
import styles from "./LanguageSwitcher.module.css";

/**
 * Seletor de idioma: um ícone de globo e um botão por idioma de IDIOMAS.
 * Fica num único lugar do layout (App.jsx). Troca o idioma via
 * i18n.changeLanguage, o que dispara a persistência e o <html lang> no i18n.js.
 */
export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const atual = idiomaAtual();

  return (
    <div
      className={styles.switcher}
      role="group"
      aria-label={t("idioma.titulo")}
    >
      <Globe size={16} aria-hidden="true" className={styles.globo} />
      {IDIOMAS.map((idioma) => {
        const ativo = idioma === atual;
        const nome = t(`idioma.${idioma}`);
        return (
          <button
            key={idioma}
            type="button"
            lang={idioma}
            className={`${styles.botao} ${ativo ? styles.ativo : ""}`}
            aria-pressed={ativo}
            aria-label={t("idioma.trocarPara", { idioma: nome })}
            title={t("idioma.trocarPara", { idioma: nome })}
            onClick={() => i18n.changeLanguage(idioma)}
          >
            {idioma.toUpperCase()}
          </button>
        );
      })}
    </div>
  );
}

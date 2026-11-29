import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";

import i18n, { IDIOMAS } from "../../i18n";
import { idiomaAtual } from "../../utils/localizacao";
import styles from "./LanguageSwitcher.module.css";

/**
 * Seletor de idioma (PT / EN). Vive dentro do .acoes do Header, ao lado do
 * botão de tema e da pílula do usuário, seguindo o mesmo visual (pílula que
 * acompanha o tema claro/escuro). Troca o idioma via i18n.changeLanguage, o
 * que persiste a escolha e atualiza <html lang> (ver i18n.js). Idioma e tema
 * são independentes.
 */
export default function LanguageSwitcher() {
  const { t } = useTranslation();
  const atual = idiomaAtual();

  return (
    <div className={styles.switcher} role="group" aria-label={t("idioma.grupo")}>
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

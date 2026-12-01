import { useTranslation } from "react-i18next";
import { X, Lightbulb } from "lucide-react";

import styles from "./Tutorial.module.css";

/**
 * Dica contextual de uma tela, mostrada uma vez na primeira visita. É um card
 * discreto no canto (não bloqueia a tela, diferente do tour de boas-vindas).
 * O título e o texto vêm de tutorial.telas.<tela>.*
 *
 * props:
 *  - tela: chave da tela (ex.: "metas")
 *  - onFechar: () => void  — marca a dica como vista
 */
export default function DicaTela({ tela, onFechar }) {
  const { t } = useTranslation();

  return (
    <div className={styles.dica} role="status">
      <span className={styles.dicaIcone}>
        <Lightbulb size={18} aria-hidden="true" />
      </span>

      <div className={styles.dicaCorpo}>
        <strong className={styles.dicaTitulo}>
          {t(`tutorial.telas.${tela}.titulo`)}
        </strong>
        <p className={styles.dicaTexto}>{t(`tutorial.telas.${tela}.texto`)}</p>
        <button type="button" className={styles.dicaBotao} onClick={onFechar}>
          {t("tutorial.entendi")}
        </button>
      </div>

      <button
        type="button"
        className={styles.dicaFechar}
        onClick={onFechar}
        aria-label={t("tutorial.entendi")}
      >
        <X size={16} />
      </button>
    </div>
  );
}

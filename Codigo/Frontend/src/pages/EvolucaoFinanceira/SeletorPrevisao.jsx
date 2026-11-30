import { useTranslation } from "react-i18next";

import styles from "./EvolucaoFinanceira.module.css";
import { OPCOES_PREVISAO } from "./dados";

// Filtro do horizonte da prospecção (3 meses, 6 meses ou 1 ano).
// Mesmo visual do SeletorGrafico, com texto no lugar dos ícones.
function SeletorPrevisao({ meses, aoMudar }) {
  const { t } = useTranslation();
  return (
    <div
      className={styles.seletor}
      role="radiogroup"
      aria-label={t("dashboard.periodoPrevisao")}
    >
      {OPCOES_PREVISAO.map((opcao) => {
        const rotulo = t(opcao.chaveRotulo);
        return (
          <button
            key={opcao.meses}
            type="button"
            role="radio"
            aria-checked={meses === opcao.meses}
            title={t("dashboard.previsaoProximos", { rotulo })}
            className={`${styles.seletorBotao} ${styles.seletorTexto} ${
              meses === opcao.meses ? styles.seletorBotaoAtivo : ""
            }`}
            onClick={() => aoMudar(opcao.meses)}
          >
            {rotulo}
          </button>
        );
      })}
    </div>
  );
}

export default SeletorPrevisao;

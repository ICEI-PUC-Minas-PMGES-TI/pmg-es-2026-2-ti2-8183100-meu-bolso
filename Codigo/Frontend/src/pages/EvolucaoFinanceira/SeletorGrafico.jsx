import { ChartLine, ChartColumnBig, PiggyBank } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./EvolucaoFinanceira.module.css";

// Opções do seletor: guardam CHAVES de tradução (rótulo e título), não o texto.
const OPCOES = [
  {
    valor: "mensal",
    Icone: ChartColumnBig,
    chaveRotulo: "dashboard.graficoBarrasAria",
    chaveTitulo: "dashboard.graficoBarrasTitulo",
  },
  {
    valor: "acumulado",
    Icone: ChartLine,
    chaveRotulo: "dashboard.graficoLinhaAria",
    chaveTitulo: "dashboard.graficoLinhaTitulo",
  },
  {
    valor: "investimento",
    Icone: PiggyBank,
    chaveRotulo: "dashboard.graficoInvestimentoAria",
    chaveTitulo: "dashboard.graficoInvestimentoTitulo",
  },
];

// Seletor de gráfico com ícones (fica no canto superior direito do card).
function SeletorGrafico({ ativo, aoMudar }) {
  const { t } = useTranslation();
  return (
    <div
      className={styles.seletor}
      role="tablist"
      aria-label={t("dashboard.escolhaGrafico")}
    >
      {OPCOES.map(({ valor, Icone, chaveRotulo, chaveTitulo }) => (
        <button
          key={valor}
          type="button"
          role="tab"
          aria-selected={ativo === valor}
          aria-label={t(chaveRotulo)}
          title={t(chaveTitulo)}
          className={`${styles.seletorBotao} ${
            ativo === valor ? styles.seletorBotaoAtivo : ""
          }`}
          onClick={() => aoMudar(valor)}
        >
          <Icone size={18} aria-hidden="true" />
        </button>
      ))}
    </div>
  );
}

export default SeletorGrafico;

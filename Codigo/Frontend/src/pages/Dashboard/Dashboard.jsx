import { useTranslation } from "react-i18next";

import styles from "./Dashboard.module.css";
import { obterUsuario } from "../../service/Api";
import { chaveSaudacaoAgora } from "./saudacao";
import EvolucaoFinanceira from "../EvolucaoFinanceira/EvolucaoFinanceira";
import MeusCartoes from "../EvolucaoFinanceira/MeusCartoes";
import Cotacoes from "../EvolucaoFinanceira/Cotacoes";
import ArvoreMeta from "../EvolucaoFinanceira/ArvoreMeta";

function Dashboard() {
  const { t } = useTranslation();
  const nome = obterUsuario()?.nome || t("dashboard.usuarioPadrao");

  return (
    <div className={styles.dashboard}>
      <div className={styles.saudacao}>
        <h1>
          {t(chaveSaudacaoAgora())},{" "}
          <span className={styles.nome}>{nome}</span>
        </h1>
        <p className="texto-secundario">{t("dashboard.subtitulo")}</p>
      </div>

      {/* Evolução financeira (gráficos de gastos x renda, saldo e investimentos) */}
      <EvolucaoFinanceira
        mostrarResumo
        lateral={
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <Cotacoes />
            <ArvoreMeta />
          </div>
        }
        abaixo={<MeusCartoes />}
      />
    </div>
  );
}

export default Dashboard;

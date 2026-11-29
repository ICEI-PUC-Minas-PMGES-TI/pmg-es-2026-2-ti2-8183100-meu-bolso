import styles from "./Dashboard.module.css";
import { obterUsuario } from "../../service/Api";
import { saudacaoAgora } from "./saudacao";
import EvolucaoFinanceira from "../EvolucaoFinanceira/EvolucaoFinanceira";
import MeusCartoes from "../EvolucaoFinanceira/MeusCartoes";
import Cotacoes from "../EvolucaoFinanceira/Cotacoes";
import ArvoreMeta from "../EvolucaoFinanceira/ArvoreMeta";

function Dashboard() {
  return (
    <div className={styles.dashboard}>
      <div className={styles.saudacao}>
        <h1>
          {saudacaoAgora()},{" "}
          <span className={styles.nome}>{obterUsuario()?.nome || "usuário"}</span>
        </h1>
        <p className="texto-secundario">
          Veja para onde seu dinheiro foi e o que ainda dá para fazer neste mês.
        </p>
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

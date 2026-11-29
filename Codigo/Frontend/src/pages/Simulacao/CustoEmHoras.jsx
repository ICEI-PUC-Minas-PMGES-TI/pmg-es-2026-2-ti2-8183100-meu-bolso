import { Clock } from "lucide-react";

import styles from "./Simulacao.module.css";
import { formatarHoras, HORAS_TRABALHO_MES } from "./calculoSimulacao";

// Card "Custo em horas de trabalho": traduz o valor da compra em
// quanto tempo de trabalho ele representa, com base no orçamento do mês
// (valor por hora = orçamento / 220h). Mostra estado vazio quando não
// há simulação ou quando o orçamento não está definido.
function CustoEmHoras({ resultado }) {
  const horas = resultado?.horasDeTrabalho;

  return (
    <div className={`card ${styles.horas}`}>
      <div className={styles.horasTopo}>
        <span className={styles.horasIcone}>
          <Clock size={18} aria-hidden="true" />
        </span>
        <h3>Custo em horas de trabalho</h3>
      </div>

      {!resultado ? (
        <p className={`texto-secundario ${styles.placeholder}`}>
          Simule uma compra para ver quanto tempo ela custa.
        </p>
      ) : horas == null ? (
        <p className="texto-secundario">
          Defina um orçamento mensal na página de Gastos para ver o custo em
          horas.
        </p>
      ) : (
        <>
          <strong className={styles.horasValor}>{formatarHoras(horas)}</strong>
          <span className="texto-secundario texto-pequeno">
            de trabalho, considerando {HORAS_TRABALHO_MES}h por mês
          </span>
        </>
      )}
    </div>
  );
}

export default CustoEmHoras;

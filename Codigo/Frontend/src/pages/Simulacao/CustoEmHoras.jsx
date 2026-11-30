
import { Clock } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./Simulacao.module.css";
import { formatarHoras, HORAS_TRABALHO_MES } from "./calculoSimulacao";

function CustoEmHoras({ resultado }) {
  const { t } = useTranslation();

  const horas = resultado?.horasDeTrabalho;

  return (
    <div className={`card ${styles.horas}`}>
      <div className={styles.horasTopo}>
        <span className={styles.horasIcone}>
          <Clock size={18} aria-hidden="true" />
        </span>

        <h3>{t("simulacao.custoHorasTitulo")}</h3>
      </div>

      {!resultado ? (
        <p className={`texto-secundario ${styles.placeholder}`}>
          {t("simulacao.custoHorasVazio")}
        </p>
      ) : horas == null ? (
        <p className="texto-secundario">
          {t("simulacao.custoHorasSemOrcamento")}
        </p>
      ) : (
        <>
          <strong className={styles.horasValor}>
            {formatarHoras(horas)}
          </strong>

          <span className="texto-secundario texto-pequeno">
            {t("simulacao.custoHorasTrabalho", {
              horas: HORAS_TRABALHO_MES,
            })}
          </span>
        </>
      )}
    </div>
  );
}

export default CustoEmHoras;

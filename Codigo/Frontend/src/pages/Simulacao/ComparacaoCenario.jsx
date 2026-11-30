import { ArrowRight } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./Simulacao.module.css";
import { formatarMoeda } from "./calculoSimulacao";

// Legenda abaixo do valor "depois", conforme o estado da simulação.
function legendaDepois(resultado, t) {
  if (!resultado) return t("simulacao.aguardando");
  if (resultado.parcelado) {
    return t("simulacao.nParcelas", {
      n: resultado.nParcelas,
      valor: formatarMoeda(resultado.valorParcela),
    });
  }
  return t("simulacao.pagamentoAVista");
}

// Card "Comparação do cenário": saldo antes x depois da compra.
function ComparacaoCenario({ saldoAtual, resultado }) {
  const { t } = useTranslation();

  return (
    <div className={`card ${styles.comparacao}`}>
      <h3>{t("simulacao.comparacao")}</h3>

      <div className={styles.cenario}>
        <div className={styles.cenarioBloco}>
          <span className={styles.cenarioRotulo}>{t("simulacao.antes")}</span>
          <strong className={styles.cenarioValor}>
            {formatarMoeda(saldoAtual)}
          </strong>
          <span className="texto-secundario texto-pequeno">
            {t("simulacao.saldoCarteira")}
          </span>
        </div>

        <ArrowRight size={20} className={styles.cenarioSeta} aria-hidden="true" />

        <div className={styles.cenarioBloco}>
          <span className={styles.cenarioRotulo}>{t("simulacao.depois")}</span>
          <strong
            className={`${styles.cenarioValor} ${
              resultado?.saldoNegativo ? styles.valorNegativo : ""
            }`}
          >
            {resultado ? formatarMoeda(resultado.saldoDepois) : "—"}
          </strong>
          <span className="texto-secundario texto-pequeno">
            {legendaDepois(resultado, t)}
          </span>
        </div>
      </div>

      {/* Resumo do parcelamento com juros: total pago e quanto foi juros */}
      {resultado?.temJuros && (
        <div className={styles.resumoJuros}>
          <div className={styles.resumoLinha}>
            <span className="texto-secundario texto-pequeno">
              {t("simulacao.totalComJuros", { n: resultado.nParcelas })}
            </span>
            <strong>{formatarMoeda(resultado.valorTotal)}</strong>
          </div>
          <div className={styles.resumoLinha}>
            <span className="texto-secundario texto-pequeno">
              {t("simulacao.jurosPagos", { taxa: resultado.taxaJuros })}
            </span>
            <strong className={styles.valorNegativo}>
              {formatarMoeda(resultado.totalJuros)}
            </strong>
          </div>
        </div>
      )}

      {resultado?.saldoNegativo && (
        <p className={`mensagem mensagem-alerta ${styles.aviso}`}>
          {t("simulacao.saldoNegativo")}
        </p>
      )}
    </div>
  );
}

export default ComparacaoCenario;
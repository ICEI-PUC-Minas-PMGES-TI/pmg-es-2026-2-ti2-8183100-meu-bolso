import { ArrowDownLeft, ArrowUpRight, Scale } from "lucide-react";
import { useTranslation } from "react-i18next";

import { formatarMoeda } from "../../utils/Gastosutils";
import { mesExtenso } from "../../utils/localizacao";
import g from "../../pages/Gastos/Gastos.module.css";
import styles from "../../pages/Movimentacoes/Movimentacoes.module.css";

function comSinal(valor) {
  if (valor > 0) return `+ ${formatarMoeda(valor)}`;
  if (valor < 0) return `− ${formatarMoeda(Math.abs(valor))}`;
  return formatarMoeda(0);
}

/**
 * Os detalhes que antes ficavam nos 4 cards de Gastos e nos 4 de Receitas
 * (maior lançamento, média por dia, quantidade e média por lançamento)
 * continuam aqui, como linhas dentro dos cards de Entradas e Saídas.
 */
function Detalhes({ resumo, chaveQtd, vazio, t }) {
  const { quantidade, maior, mediaDiaria, diasBase, ehMesAtual, ticketMedio } = resumo;

  if (!quantidade) {
    return <p className={styles["resumo-vazio"]}>{vazio}</p>;
  }

  return (
    <dl className={styles["resumo-detalhes"]}>
      <div>
        <dt>{t("movimentacoes.quantidade")}</dt>
        <dd>
          {t(chaveQtd, { count: quantidade })} ·{" "}
          {t("movimentacoes.emMedia", { valor: formatarMoeda(ticketMedio) })}
        </dd>
      </div>
      <div>
        <dt>{t("movimentacoes.maior")}</dt>
        <dd title={maior?.descricao}>
          {formatarMoeda(maior.valor)} · {maior.descricao}
        </dd>
      </div>
      <div>
        <dt>{t("movimentacoes.mediaPorDia")}</dt>
        <dd>
          {formatarMoeda(mediaDiaria)}{" "}
          {ehMesAtual
            ? t("movimentacoes.nosDiasAteHoje", { count: diasBase })
            : t("movimentacoes.emDias", { count: diasBase })}
        </dd>
      </div>
    </dl>
  );
}

export default function ResumoMovimentacoes({
  resumoGastos,
  resumoReceitas,
  saldo,
  mesSelecionado,
  carregando,
}) {
  const { t } = useTranslation();

  if (carregando) {
    return (
      <section className={styles.resumo} aria-label={t("movimentacoes.resumoMes")} aria-busy="true">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className={`${g["gastos-resumo-card"]} ${g["gastos-esqueleto"]}`}
            style={{ minHeight: 180 }}
          />
        ))}
      </section>
    );
  }

  return (
    <section className={styles.resumo} aria-label={t("movimentacoes.resumoMes")}>
      <div className={g["gastos-resumo-card"]} style={{ "--i": 0 }}>
        <span className={`${g["gastos-resumo-icone"]} ${styles["icone-entrada"]}`}>
          <ArrowDownLeft size={18} aria-hidden="true" />
        </span>
        <p className={g["gastos-resumo-rotulo"]}>{t("movimentacoes.entradas")}</p>
        <strong className={`${g["gastos-resumo-valor"]} ${styles["valor-entrada"]}`}>
          {formatarMoeda(resumoReceitas.total)}
        </strong>
        <Detalhes
          resumo={resumoReceitas}
          chaveQtd="movimentacoes.qtdReceitas"
          vazio={t("movimentacoes.semReceitas")}
          t={t}
        />
      </div>

      <div className={g["gastos-resumo-card"]} style={{ "--i": 1 }}>
        <span className={`${g["gastos-resumo-icone"]} ${styles["icone-saida"]}`}>
          <ArrowUpRight size={18} aria-hidden="true" />
        </span>
        <p className={g["gastos-resumo-rotulo"]}>{t("movimentacoes.saidas")}</p>
        <strong className={g["gastos-resumo-valor"]}>{formatarMoeda(resumoGastos.total)}</strong>
        <Detalhes
          resumo={resumoGastos}
          chaveQtd="movimentacoes.qtdGastos"
          vazio={t("movimentacoes.semGastos")}
          t={t}
        />
      </div>

      <div className={`${g["gastos-resumo-card"]} ${styles["resumo-saldo"]}`} style={{ "--i": 2 }}>
        <span className={`${g["gastos-resumo-icone"]} ${styles["icone-saldo"]}`}>
          <Scale size={18} aria-hidden="true" />
        </span>
        <p className={g["gastos-resumo-rotulo"]}>{t("movimentacoes.saldoMes")}</p>
        <strong className={g["gastos-resumo-valor"]}>{comSinal(saldo.total)}</strong>
        <p className={g["gastos-resumo-detalhe"]}>{mesExtenso(mesSelecionado)}</p>
        {saldo.temPrevistos && (
          <p className={styles["resumo-previsto"]}>
            {t("movimentacoes.incluiPrevistos", { valor: comSinal(saldo.semPrevistos) })}
          </p>
        )}
      </div>
    </section>
  );
}

import { Target } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./Simulacao.module.css";
import { formatarMoeda } from "./calculoSimulacao";

// Conteúdo do card conforme o estado (sem simulação, sem metas, ou lista).
function Conteudo({ resultado, temMetas }) {
  const { t } = useTranslation();

  if (!resultado) {
    return (
      <p className={`texto-secundario ${styles.placeholder}`}>
        {t("simulacao.preenchaDados")}
      </p>
    );
  }

  if (!temMetas) {
    return <p className="texto-secundario">{t("simulacao.semMetas")}</p>;
  }

  return (
    <ul className={styles.listaMetas}>
      {resultado.reflexoMetas.map((m) => (
        <li key={m.id} className={styles.itemMeta}>
          <span className={styles.metaIcone}>
            <Target size={18} aria-hidden="true" />
          </span>
          <div className={styles.metaInfo}>
            <strong>{m.nome}</strong>
            <span className="texto-secundario texto-pequeno">
              {t("simulacao.faltaGuardar", { valor: formatarMoeda(m.faltava) })}
            </span>
          </div>
          <span
            className={`${styles.metaStatus} ${
              m.compromete ? styles.statusRuim : styles.statusOk
            }`}
          >
            {m.compromete ? t("simulacao.compromete") : t("simulacao.semImpacto")}
          </span>
        </li>
      ))}
    </ul>
  );
}

// Card "Impacto no seu planejamento": reflexo da compra nas metas.
function ImpactoMetas({ resultado, temMetas }) {
  const { t } = useTranslation();

  return (
    <div className={`card ${styles.planejamento}`}>
      <h3>{t("simulacao.impacto")}</h3>
      <Conteudo resultado={resultado} temMetas={temMetas} />
    </div>
  );
}

export default ImpactoMetas;
import { AlertCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./Simulacao.module.css";

// Card de estado (carregando ou erro) exibido no lugar do conteúdo.
// Passe `erro` para o modo de erro; sem ele, mostra o carregamento.
function EstadoCard({ erro }) {
  const { t } = useTranslation();

  if (erro) {
    return (
      <div className={`card ${styles.estado}`}>
        <AlertCircle size={32} className={styles.iconeErro} aria-hidden="true" />
        <p className={styles.estadoTitulo}>{t("simulacao.naoCarregou")}</p>
        <p className="texto-secundario">{erro}</p>
      </div>
    );
  }

  return (
<<<<<<< HEAD
    <div className={`card ${styles.estado}`}>
      <p className="texto-secundario">{t("simulacao.carregando")}</p>
=======
    <div className={`grid grid-2 ${styles.conteudo}`} aria-busy="true">
      <div className="card skeleton" style={{ height: 420 }} />
      <div className={styles.resultado}>
        <div className="card skeleton" style={{ height: 150 }} />
        <div className="card skeleton" style={{ height: 120 }} />
        <div className="card skeleton" style={{ height: 180 }} />
      </div>
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
    </div>
  );
}

export default EstadoCard;
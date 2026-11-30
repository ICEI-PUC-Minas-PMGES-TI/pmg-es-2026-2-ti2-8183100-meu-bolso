import { PartyPopper } from "lucide-react";

import styles from "./ModalConclusaoMeta.module.css";

/**
 * Modal de parabéns, exibido quando uma meta atinge o valor-alvo.
 *
 * Pergunta se o usuário quer continuar juntando naquela meta:
 *  - "Marcar como concluída": a meta vai para a seção Concluídas (e vira uma
 *    árvore no Pomar). Chama onConcluir.
 *  - "Continuar juntando": a meta segue em andamento; o usuário pode concluir
 *    depois pelo aviso no cartão. Chama onContinuar.
 *
 * props:
 *  - aberto: boolean
 *  - meta: a meta que atingiu o alvo (usa o nome)
 *  - ocupado: desabilita os botões enquanto a conclusão está sendo salva
 *  - onConcluir: () => void
 *  - onContinuar: () => void
 */
function ModalConclusaoMeta({ aberto, meta, ocupado = false, onConcluir, onContinuar }) {
  if (!aberto || !meta) return null;

  return (
    <div className={styles.overlay} onClick={onContinuar}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Meta concluída"
        onClick={(e) => e.stopPropagation()}
      >
        <span className={styles.icone}>
          <PartyPopper size={30} aria-hidden="true" />
        </span>

        <h2 className={styles.titulo}>Parabéns!</h2>

        <p className={styles.descricao}>
          Você atingiu a meta <strong>{meta.nome}</strong>. Deseja continuar
          juntando dinheiro nela?
        </p>

        <div className={styles.acoes}>
          <button
            type="button"
            className={styles.btnContinuar}
            onClick={onContinuar}
            disabled={ocupado}
          >
            Continuar juntando
          </button>
          <button
            type="button"
            className={styles.btnConcluir}
            onClick={onConcluir}
            disabled={ocupado}
          >
            {ocupado ? "Concluindo..." : "Marcar como concluída"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalConclusaoMeta;

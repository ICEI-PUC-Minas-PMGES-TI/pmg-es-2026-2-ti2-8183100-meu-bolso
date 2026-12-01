import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  X,
  Sparkles,
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  Bot,
} from "lucide-react";

import styles from "./Tutorial.module.css";

// Passos do tour de boas-vindas. `titulo`/`texto` são chaves i18n em tutorial.boasVindas.*
const PASSOS = [
  { icone: Sparkles, chave: "intro" },
  { icone: LayoutDashboard, chave: "visaoGeral" },
  { icone: ArrowLeftRight, chave: "movimentacoes" },
  { icone: Target, chave: "metas" },
  { icone: Bot, chave: "assistente" },
];

/**
 * Tour de boas-vindas: uma sequência de slides mostrada uma vez, logo após o
 * primeiro login. Fechar/concluir/pular marca o tour como visto (no pai).
 */
export default function WelcomeTour({ onFechar }) {
  const { t } = useTranslation();
  const [passo, setPasso] = useState(0);

  const total = PASSOS.length;
  const atual = PASSOS[passo];
  const Icone = atual.icone;
  const ultimo = passo === total - 1;

  function avancar() {
    if (ultimo) onFechar();
    else setPasso((p) => p + 1);
  }
  function voltar() {
    setPasso((p) => Math.max(0, p - 1));
  }

  return (
    <div className={styles.overlay} onClick={onFechar}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={t("tutorial.boasVindas.rotulo")}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          className={styles.botaoFechar}
          onClick={onFechar}
          aria-label={t("tutorial.pular")}
        >
          <X size={20} />
        </button>

        <span className={styles.icone}>
          <Icone size={30} aria-hidden="true" />
        </span>

        <h2 className={styles.titulo}>
          {t(`tutorial.boasVindas.${atual.chave}.titulo`)}
        </h2>
        <p className={styles.texto}>
          {t(`tutorial.boasVindas.${atual.chave}.texto`)}
        </p>

        {/* Bolinhas de progresso */}
        <div className={styles.pontos} aria-hidden="true">
          {PASSOS.map((p, i) => (
            <span
              key={p.chave}
              className={`${styles.ponto} ${i === passo ? styles.pontoAtivo : ""}`}
            />
          ))}
        </div>

        <div className={styles.acoes}>
          <button type="button" className={styles.btnTexto} onClick={onFechar}>
            {t("tutorial.pular")}
          </button>
          <div className={styles.acoesDireita}>
            {passo > 0 && (
              <button type="button" className={styles.btnSecundario} onClick={voltar}>
                {t("tutorial.anterior")}
              </button>
            )}
            <button type="button" className={styles.btnPrimario} onClick={avancar}>
              {ultimo ? t("tutorial.comecar") : t("tutorial.proximo")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

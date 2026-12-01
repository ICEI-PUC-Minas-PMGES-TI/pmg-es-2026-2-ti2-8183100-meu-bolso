import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  X,
  Sparkles,
  LayoutDashboard,
  ArrowLeftRight,
  Target,
  Bot,
  MessageCircle,
} from "lucide-react";

import styles from "./Tutorial.module.css";

// Passos do tour de boas-vindas. `chave` aponta para tutorial.boasVindas.*;
// `rota`, quando presente, faz a tela ao fundo mudar ao chegar no passo.
const PASSOS = [
  { icone: Sparkles, chave: "intro", rota: "/dashboard" },
  { icone: LayoutDashboard, chave: "visaoGeral", rota: "/dashboard" },
  { icone: ArrowLeftRight, chave: "movimentacoes", rota: "/movimentacoes" },
  { icone: Target, chave: "metas", rota: "/metas" },
  { icone: Bot, chave: "assistente", rota: "/assistente" },
  { icone: MessageCircle, chave: "whatsapp", rota: "/whatsapp" },
];

/**
 * Tour de boas-vindas: uma sequência de slides mostrada uma vez, logo após o
 * primeiro login. A cada passo, a tela ao fundo navega para a rota daquele
 * passo, para o usuário ver a página real por trás do modal. Fechar/concluir/
 * pular marca o tour como visto (no pai).
 */
export default function WelcomeTour({ onFechar }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [passo, setPasso] = useState(0);

  const total = PASSOS.length;
  const atual = PASSOS[passo];
  const Icone = atual.icone;
  const ultimo = passo === total - 1;

  // Ao mudar de passo, troca a tela ao fundo para a rota daquele passo.
  // `replace` evita empilhar entradas no histórico durante o tour.
  const rotaDoPasso = atual.rota;
  const primeiroRender = useRef(true);
  useEffect(() => {
    // No primeiro render, só navega se o passo inicial tiver rota (tem).
    if (primeiroRender.current) primeiroRender.current = false;
    if (rotaDoPasso) navigate(rotaDoPasso, { replace: true });
  }, [rotaDoPasso, navigate]);

  // Ao terminar/pular, volta para a Visão geral para o usuário começar de lá.
  function encerrar() {
    navigate("/dashboard", { replace: true });
    onFechar();
  }

  function avancar() {
    if (ultimo) encerrar();
    else setPasso((p) => p + 1);
  }
  function voltar() {
    setPasso((p) => Math.max(0, p - 1));
  }

  return (
    <div className={styles.overlay} onClick={encerrar}>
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
          onClick={encerrar}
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
          <button type="button" className={styles.btnTexto} onClick={encerrar}>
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

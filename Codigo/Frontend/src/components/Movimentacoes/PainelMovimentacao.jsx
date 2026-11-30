import { useEffect, useId } from "react";
import { useTranslation } from "react-i18next";
import { MessageSquareText, Pencil, Repeat, Trash2, X } from "lucide-react";

import { formatarData, formatarMoeda } from "../../utils/Gastosutils";
import { TIPO_RECEITA } from "../../utils/Movimentacoesutils";
import IconeGasto from "../Gastos/IconeCategoria";
import IconeReceita from "../Receitas/IconeCategoria";
import styles from "../../pages/Movimentacoes/Movimentacoes.module.css";
import { nomeCategoria } from "../../utils/Categorias";

/**
 * Painel lateral com os detalhes de uma movimentação e as ações
 * (editar, comentário, excluir). Fecha com Esc ou clique fora.
 */
// escutarEsc=false enquanto um modal está aberto por cima, para o Esc fechar só o modal.
export default function PainelMovimentacao({
  item,
  escutarEsc = true,
  onFechar,
  onEditar,
  onComentario,
  onExcluir,
}) {
  const { t } = useTranslation();
  const idTitulo = useId();
  const receita = item.tipo === TIPO_RECEITA;
  const Icone = receita ? IconeReceita : IconeGasto;

  useEffect(() => {
    if (!escutarEsc) return undefined;
    function aoPressionarTecla(event) {
      if (event.key === "Escape") onFechar();
    }
    document.addEventListener("keydown", aoPressionarTecla);
    return () => document.removeEventListener("keydown", aoPressionarTecla);
  }, [escutarEsc, onFechar]);

  return (
    <div
      className={styles["painel-overlay"]}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onFechar();
      }}
    >
      <aside className={styles.painel} role="dialog" aria-modal="true" aria-labelledby={idTitulo}>
        <div className={styles["painel-topo"]}>
          <span className={`${styles["painel-tipo"]} ${receita ? styles["painel-tipo-entrada"] : ""}`}>
            {receita ? t("movimentacoes.receita") : t("movimentacoes.gasto")}
          </span>
          <button
            type="button"
            className={styles["painel-fechar"]}
            onClick={onFechar}
            aria-label={t("comum.fechar")}
            autoFocus
          >
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div className={styles["painel-cabecalho"]}>
          <span className={`${styles["linha-icone"]} ${receita ? styles["linha-icone-entrada"] : ""}`}>
            <Icone categoria={item.categoria} />
          </span>
          <div>
            <h2 id={idTitulo} className={styles["painel-titulo"]}>
              {item.descricao}
            </h2>
            <strong
              className={`${styles["painel-valor"]} ${receita ? styles["valor-entrada"] : styles["valor-saida"]}`}
            >
              {receita ? "+" : "−"} {formatarMoeda(item.valor)}
            </strong>
          </div>
        </div>

        {item.projetado && (
          <p className="mensagem mensagem-info">{t("movimentacoes.previstoAviso")}</p>
        )}

        <dl className={styles["painel-dados"]}>
          <div>
            <dt>{t("movimentacoes.categoria")}</dt>
            <dd>{nomeCategoria(item.categoria)}</dd>
          </div>
          <div>
            <dt>{t("movimentacoes.carteira")}</dt>
            <dd>{item.carteira}</dd>
          </div>
          <div>
            <dt>{t("movimentacoes.data")}</dt>
            <dd>{formatarData(item.data)}</dd>
          </div>
          <div>
            <dt>{t("movimentacoes.repeticao")}</dt>
            <dd>
              {item.recorrenciaId ? (
                <span className={styles["painel-recorrente"]}>
                  <Repeat size={14} aria-hidden="true" /> {t("movimentacoes.repeteTodoMes")}
                </span>
              ) : (
                t("movimentacoes.naoRepete")
              )}
            </dd>
          </div>
        </dl>

        {!item.projetado && (
          <section className={styles["painel-comentario"]}>
            <h3>{t("movimentacoes.comentario")}</h3>
            {item.comentario ? (
              <p>{item.comentario}</p>
            ) : (
              <p className="texto-secundario">{t("movimentacoes.semComentario")}</p>
            )}
          </section>
        )}

        <div className={styles["painel-acoes"]}>
          {!item.projetado && (
            <>
              <button type="button" className="btn btn-primario" onClick={() => onEditar(item)}>
                <Pencil size={16} aria-hidden="true" />
                {t("comum.editar")}
              </button>
              <button type="button" className="btn btn-secundario" onClick={() => onComentario(item)}>
                <MessageSquareText size={16} aria-hidden="true" />
                {item.comentario
                  ? t("movimentacoes.editarComentario")
                  : t("movimentacoes.adicionarComentario")}
              </button>
            </>
          )}
          <button
            type="button"
            className={`btn btn-secundario ${styles["painel-excluir"]}`}
            onClick={() => onExcluir(item)}
          >
            <Trash2 size={16} aria-hidden="true" />
            {item.projetado ? t("movimentacoes.removerRecorrencia") : t("comum.excluir")}
          </button>
        </div>
      </aside>
    </div>
  );
}

import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, MoreVertical, Pencil, Trash2, ArrowRight } from "lucide-react";
import CarteiraVisual from "../CarteiraVisual/CarteiraVisual";
import { formatarBRL } from "../../pages/Carteiras/carteirasMock";
import styles from "./PainelDetalhes.module.css";

/**
 * Painel lateral reutilizável (abre pela direita).
 * O conteúdo muda conforme o tipo do item; a estrutura permanece.
 *
 * props:
 *  - item: objeto selecionado (ou null = fechado)
 *  - movimentacoes: lista de movimentações do item
 *  - contaAssociada: conta vinculada (para cartões), opcional
 *  - onFechar: fecha o painel
 *  - onVerMovimentacoes, onEditar, onExcluir: callbacks (placeholders)
 */
function PainelDetalhes({
  item,
  movimentacoes = [],
  contaAssociada = null,
  onFechar,
  onVerMovimentacoes,
  onEditar,
  onExcluir,
}) {
  const { t } = useTranslation();
  const [menuAberto, setMenuAberto] = useState(false);
  const [confirmarExclusao, setConfirmarExclusao] = useState(false);

  // Esc fecha o diálogo de confirmação de exclusão sem apagar.
  useEffect(() => {
    if (!confirmarExclusao) return;
    const aoTeclar = (e) => {
      if (e.key === "Escape") setConfirmarExclusao(false);
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [confirmarExclusao]);
  const aberto = Boolean(item);

  return (
    <>
      {/* fundo escurecido */}
      <div
        className={`${styles.overlay} ${aberto ? styles.overlayVisivel : ""}`}
        onClick={onFechar}
        aria-hidden="true"
      />

      <aside
        className={`${styles.painel} ${aberto ? styles.painelAberto : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={
          item
            ? t("carteirasDetalhes.detalhesDe", { nome: item.apelido })
            : t("carteirasDetalhes.detalhes")
        }
      >
        {item && (
          <>
            {/* Cabeçalho */}
            <header className={styles.cabecalho}>
              <button
                className={styles.botaoFechar}
                type="button"
                onClick={onFechar}
                aria-label={t("carteirasDetalhes.fecharPainel")}
              >
                <X size={20} />
              </button>

              <div className={styles.cabecalhoTexto}>
                <strong className={styles.titulo}>{item.apelido}</strong>
                {item.instituicao ? (
                  <span className={styles.subtitulo}>{item.instituicao}</span>
                ) : null}
              </div>

              {item.tipo !== "dinheiro" && (
                <div className={styles.acoes}>
                  <button
                    className={styles.botaoMenu}
                    type="button"
                    onClick={() => setMenuAberto((v) => !v)}
                    aria-label={t("carteirasDetalhes.acoes")}
                  >
                    <MoreVertical size={20} />
                  </button>

                  {menuAberto && (
                    <div className={styles.menu}>
                      <button
                        type="button"
                        onClick={() => {
                          setMenuAberto(false);
                          onEditar?.();
                        }}
                      >
                        <Pencil size={16} />
                        {t("comum.editar")}
                      </button>
                      <button
                        type="button"
                        className={styles.menuPerigo}
                        onClick={() => {
                          setMenuAberto(false);
                          setConfirmarExclusao(true);
                        }}
                      >
                        <Trash2 size={16} />
                        {t("comum.excluir")}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </header>

            {/* Área visual compacta do item */}
            <div className={styles.visual}>
              <CarteiraVisual
                tipo={item.tipo}
                compacto
                apelido={item.apelido}
                banco={item.banco}
                instituicao={item.instituicao}
                bandeira={item.bandeira}
                tema={item.tema}
                subtipo={item.subtipo}
                ultimosDigitos={item.ultimosDigitos}
                validade={item.validade}
                contagem={item.contagem}
                valor={formatarBRL(item.saldo)}
              />
            </div>

            {/* Resumo financeiro (varia por tipo) */}
            <section className={styles.resumo}>
              <ResumoPorTipo item={item} contaAssociada={contaAssociada} />
            </section>

            {/* Movimentações recentes */}
            <section className={styles.movimentacoes}>
              <div className={styles.movTopo}>
                <h3>{t("carteirasDetalhes.movRecentes")}</h3>
              </div>

              {movimentacoes.length === 0 ? (
                <p className={styles.vazio}>
                  {t("carteirasDetalhes.nenhumaMov")}
                </p>
              ) : (
                <ul className={styles.listaMov}>
                  {movimentacoes.map((mov) => (
                    <li key={mov.id} className={styles.itemMov}>
                      <div className={styles.movInfo}>
                        <span className={styles.movDescricao}>
                          {mov.descricao}
                        </span>
                        <span className={styles.movMeta}>
                          {mov.categoria} · {mov.data}
                        </span>
                      </div>
                      <span
                        className={`${styles.movValor} ${
                          mov.entrada ? styles.movEntrada : styles.movSaida
                        }`}
                      >
                        {mov.entrada ? "+ " : "- "}
                        {formatarBRL(Math.abs(mov.valor))}
                      </span>
                    </li>
                  ))}
                </ul>
              )}

              <button
                className={styles.verTodas}
                type="button"
                onClick={onVerMovimentacoes}
              >
                {t("carteirasDetalhes.verTodasMov")}
                <ArrowRight size={16} />
              </button>
            </section>
          </>
        )}
      </aside>

      {/* Confirmação de exclusão (cartão) */}
      {confirmarExclusao && (
        <div
          className={styles.confirmOverlay}
          onClick={() => setConfirmarExclusao(false)}
        >
          <div
            className={styles.confirmModal}
            role="dialog"
            aria-modal="true"
            aria-label={t("carteirasDetalhes.excluirAria")}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className={styles.confirmTitulo}>
              {t("carteirasDetalhes.excluirTitulo")}
            </h3>
            <p className={styles.confirmTexto}>
              {t("carteirasDetalhes.irreversivel")}
            </p>
            <div className={styles.confirmAcoes}>
              <button
                type="button"
                className={styles.confirmCancelar}
                onClick={() => setConfirmarExclusao(false)}
              >
                {t("comum.cancelar")}
              </button>
              <button
                type="button"
                className={styles.confirmExcluir}
                onClick={() => {
                  setConfirmarExclusao(false);
                  onExcluir?.();
                }}
              >
                {t("comum.excluir")}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

/** Resumo financeiro específico por tipo de item. */
function ResumoPorTipo({ item, contaAssociada }) {
  const { t } = useTranslation();
  if (item.tipo === "conta") {
    return (
      <Linha rotulo={t("carteirasDetalhes.saldoRegistrado")} valor={formatarBRL(item.saldo)} destaque />
    );
  }

  if (item.tipo === "dinheiro") {
    return (
      <Linha rotulo={t("carteirasDetalhes.saldoRegistrado")} valor={formatarBRL(item.saldo)} destaque />
    );
  }

  if (item.tipo === "cartao") {
    // Crédito: fatura + limite. Débito: usa a conta associada (sem saldo próprio).
    if (item.subtipo === "credito") {
      return (
        <>
          <Linha rotulo={t("carteirasDetalhes.tipo")} valor={t("carteirasDetalhes.cartaoCredito")} />
          {item.faturaAtual != null ? (
            <Linha rotulo={t("carteirasDetalhes.faturaAtual")} valor={formatarBRL(item.faturaAtual)} destaque />
          ) : null}
          {item.limite != null ? (
            <Linha rotulo={t("carteirasDetalhes.limite")} valor={formatarBRL(item.limite)} />
          ) : null}
          {contaAssociada ? (
            <Linha rotulo={t("carteirasDetalhes.contaAssociada")} valor={contaAssociada.apelido} />
          ) : null}
        </>
      );
    }

    // débito
    return (
      <>
        <Linha rotulo={t("carteirasDetalhes.tipo")} valor={t("carteirasDetalhes.cartaoDebito")} />
        {contaAssociada ? (
          <Linha rotulo={t("carteirasDetalhes.contaAssociada")} valor={contaAssociada.apelido} />
        ) : null}
      </>
    );
  }

  return null;
}

function Linha({ rotulo, valor, destaque = false }) {
  return (
    <div className={styles.linha}>
      <span className={styles.linhaRotulo}>{rotulo}</span>
      <span className={`${styles.linhaValor} ${destaque ? styles.linhaDestaque : ""}`}>
        {valor}
      </span>
    </div>
  );
}

export default PainelDetalhes;
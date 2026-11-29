import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  MessageSquareText,
  Pencil,
  Repeat,
  SearchX,
  Trash2,
} from "lucide-react";

import { useTranslation } from "react-i18next";

import { DIRECAO_PADRAO, formatarData, formatarMoeda } from "../../utils/Gastosutils";
import { diaCurto } from "../../utils/localizacao";
import { nomeCategoria } from "../../utils/Categorias";
import {
  TIPO_RECEITA,
  agruparPorDia,
  totaisPorTipo,
} from "../../utils/Movimentacoesutils";
import IconeGasto from "../Gastos/IconeCategoria";
import IconeReceita from "../Receitas/IconeCategoria";
import g from "../../pages/Gastos/Gastos.module.css";
import styles from "../../pages/Movimentacoes/Movimentacoes.module.css";

// Campos de ordenação: guardam a CHAVE do rótulo, não o texto.
const CAMPOS_ORDENACAO = [
  { campo: "data", chave: "movimentacoes.colunaData" },
  { campo: "valor", chave: "movimentacoes.colunaValor" },
  { campo: "categoria", chave: "movimentacoes.colunaCategoria" },
  { campo: "carteira", chave: "movimentacoes.colunaCarteira" },
];

function comSinal(valor) {
  if (valor > 0) return `+ ${formatarMoeda(valor)}`;
  if (valor < 0) return `− ${formatarMoeda(Math.abs(valor))}`;
  return formatarMoeda(0);
}

// Texto do cabeçalho de um grupo de dia, a partir do descritor de rotuloDoDia.
function rotuloGrupo(grupo, t) {
  if (grupo.previsto) return t("movimentacoes.previstos");
  const r = grupo.rotulo;
  if (!r) return t("movimentacoes.agrupamento");
  if (r.tipo === "hoje") return t("movimentacoes.hoje");
  if (r.tipo === "ontem") return t("movimentacoes.ontem");
  if (r.tipo === "dia") return diaCurto(r.chave);
  return r.texto;
}

// Mesmo comportamento dos cabeçalhos clicáveis da tabela antiga:
// clicar de novo no campo ativo inverte a direção.
function BarraOrdenacao({ ordenacao, onOrdenar, t }) {
  return (
    <div className={styles.ordenacao} role="group" aria-label={t("movimentacoes.ordenarLista")}>
      <span className={styles["ordenacao-rotulo"]}>{t("movimentacoes.ordenar")}:</span>
      {CAMPOS_ORDENACAO.map(({ campo, chave }) => {
        const ativo = ordenacao.campo === campo;
        const Seta = !ativo ? ArrowUpDown : ordenacao.direcao === "asc" ? ArrowUp : ArrowDown;
        return (
          <button
            key={campo}
            type="button"
            className={`${styles["ordenacao-botao"]} ${ativo ? styles["ordenacao-ativa"] : ""}`}
            aria-pressed={ativo}
            onClick={() =>
              onOrdenar(
                ativo
                  ? { campo, direcao: ordenacao.direcao === "asc" ? "desc" : "asc" }
                  : { campo, direcao: DIRECAO_PADRAO[campo] },
              )
            }
          >
            {t(chave)}
            <Seta size={13} aria-hidden="true" />
          </button>
        );
      })}
    </div>
  );
}

function Linha({ item, indice, mostrarData, saindo, onAbrir, onEditar, onExcluir, onComentario, t }) {
  const receita = item.tipo === TIPO_RECEITA;
  const Icone = receita ? IconeReceita : IconeGasto;
  const nomeTipo = receita ? t("movimentacoes.receita") : t("movimentacoes.gasto");

  return (
    <li
      className={`${styles.linha} ${g["gastos-linha"]} ${item.projetado ? styles["linha-prevista"] : ""} ${
        saindo ? g["gastos-linha-saindo"] : ""
      }`}
      style={{ "--i": indice }}
    >
      <button
        type="button"
        className={styles["linha-principal"]}
        onClick={() => onAbrir(item)}
        aria-label={t("movimentacoes.verDetalhes", { descricao: item.descricao })}
      >
        <span className={`${styles["linha-icone"]} ${receita ? styles["linha-icone-entrada"] : ""}`}>
          <Icone categoria={item.categoria} />
        </span>

        <span className={styles["linha-meio"]}>
          <span className={styles["linha-titulo"]}>
            <span className={styles["linha-descricao"]}>{item.descricao}</span>
            <span className={styles["linha-selos"]}>
            {item.recorrenciaId && (
              <span
                className={g["gastos-selo-recorrente"]}
                title={receita ? t("movimentacoes.recorrenteReceitaTitulo") : t("movimentacoes.recorrenteGastoTitulo")}
              >
                <Repeat size={13} aria-hidden="true" />
                <span className={g["gastos-sr-only"]}>{t("movimentacoes.recorrente")}</span>
              </span>
            )}
            {item.projetado && (
              <span
                className={g["gastos-selo-previsto"]}
                title={t("movimentacoes.previstoTitulo")}
              >
                {t("movimentacoes.previsto")}
              </span>
            )}
            {(mostrarData || item.projetado) && (
              <span className={styles["linha-data"]}>{formatarData(item.data)}</span>
            )}
            {/* No celular o botão de comentário some; este selo avisa que existe um. */}
            {item.comentario && !item.projetado && (
              <span className={styles["linha-selo-comentario"]} title={t("movimentacoes.temComentario")}>
                <MessageSquareText size={12} aria-hidden="true" />
                <span className={g["gastos-sr-only"]}>{t("movimentacoes.temComentario")}</span>
              </span>
            )}
            </span>
          </span>
          <span className={styles["linha-sub"]}>
            {nomeCategoria(item.categoria)} · {item.carteira}
          </span>
        </span>

        <span className={`${styles["linha-valor"]} ${receita ? styles["valor-entrada"] : styles["valor-saida"]}`}>
          {receita ? "+" : "−"} {formatarMoeda(item.valor)}
        </span>
      </button>

      <span className={styles["linha-acoes"]}>
        {item.comentario && !item.projetado && (
          <button
            type="button"
            className={g["gastos-botao-comentario"]}
            onClick={() => onComentario(item)}
            aria-label={t("movimentacoes.verComentario", { descricao: item.descricao })}
            title={item.comentario}
          >
            <MessageSquareText size={16} aria-hidden="true" />
          </button>
        )}

        {/* Previstos ainda não existem: só permitem excluir (remover a recorrência). */}
        {!item.projetado && (
          <button
            type="button"
            className={g["gastos-botao-icone"]}
            onClick={() => onEditar(item)}
            aria-label={t("movimentacoes.editarItem", { tipo: nomeTipo, descricao: item.descricao })}
            title={t("comum.editar")}
          >
            <Pencil size={16} aria-hidden="true" />
          </button>
        )}

        <button
          type="button"
          className={`${g["gastos-botao-icone"]} ${g["gastos-botao-excluir"]}`}
          onClick={() => onExcluir(item)}
          aria-label={t("movimentacoes.excluirItem", { tipo: nomeTipo, descricao: item.descricao })}
          title={item.projetado ? t("movimentacoes.removerRecorrencia") : t("comum.excluir")}
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      </span>
    </li>
  );
}

export default function ListaMovimentacoes({
  itens,
  quantidadeDoMes,
  filtrando,
  carregando,
  removendo,
  ordenacao,
  onOrdenar,
  onAbrir,
  onEditar,
  onExcluir,
  onComentario,
  onLimparFiltros,
  mesExtenso,
}) {
  const { t } = useTranslation();

  if (carregando) {
    return (
      <div className={g["gastos-esqueleto-lista"]} aria-busy="true">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className={g["gastos-esqueleto"]} />
        ))}
      </div>
    );
  }

  if (quantidadeDoMes === 0) {
    return (
      <div className={g["gastos-vazio"]}>
        <span className={g["gastos-vazio-icone"]} aria-hidden="true">
          🧾
        </span>
        <h3>{t("movimentacoes.semMovimentacoesMes")}</h3>
        <p className="texto-secundario">
          {t("movimentacoes.semMovimentacoesMesDica", { mes: mesExtenso })}
        </p>
      </div>
    );
  }

  if (itens.length === 0) {
    return (
      <div className={g["gastos-vazio"]}>
        <SearchX size={36} aria-hidden="true" className={g["gastos-vazio-svg"]} />
        <h3>{t("movimentacoes.nenhumaEncontrada")}</h3>
        <p className="texto-secundario">
          {t("movimentacoes.nenhumaEncontradaDica", { mes: mesExtenso })}
        </p>
        <button type="button" className="btn btn-secundario" onClick={onLimparFiltros}>
          {t("movimentacoes.limparFiltros")}
        </button>
      </div>
    );
  }

  // Ordenado por data: agrupa por dia (com o total do dia). Nas outras
  // ordenações a lista é corrida, mostrando a data em cada linha.
  const porDia = ordenacao.campo === "data";
  const grupos = porDia
    ? agruparPorDia(itens, ordenacao.direcao)
    : [{ chave: "todos", itens, total: null }];

  const { entradas, saidas } = totaisPorTipo(itens);
  let indice = 0;

  return (
    <>
      <BarraOrdenacao ordenacao={ordenacao} onOrdenar={onOrdenar} t={t} />

      <div className={styles.lista}>
        {grupos.map((grupo) => {
          const rotulo = rotuloGrupo(grupo, t);
          const temCabecalho = grupo.previsto || grupo.rotulo;
          return (
            <section key={grupo.chave} aria-label={rotulo}>
              {temCabecalho && (
                <div className={styles.dia}>
                  <span>{rotulo}</span>
                  <span>{comSinal(grupo.total)}</span>
                </div>
              )}
              <ul className={styles["dia-itens"]}>
                {grupo.itens.map((item) => (
                  <Linha
                    key={item.chave}
                    item={item}
                    indice={indice++}
                    mostrarData={!porDia}
                    saindo={removendo.has(item.chave)}
                    onAbrir={onAbrir}
                    onEditar={onEditar}
                    onExcluir={onExcluir}
                    onComentario={onComentario}
                    t={t}
                  />
                ))}
              </ul>
            </section>
          );
        })}
      </div>

      <footer className={`${g["gastos-rodape"]} ${styles.rodape}`}>
        <span className="texto-secundario texto-pequeno" aria-live="polite">
          {filtrando
            ? t("movimentacoes.contagemFiltrada", { count: itens.length, total: quantidadeDoMes })
            : t("movimentacoes.contagem", { count: itens.length })}
        </span>

        <span className={g["gastos-total"]}>
          {filtrando ? t("movimentacoes.totalFiltrado") : t("movimentacoes.total")}{" "}
          <strong className={styles["valor-entrada"]}>+ {formatarMoeda(entradas)}</strong>
          {" · "}
          <strong className={styles["valor-saida"]}>− {formatarMoeda(saidas)}</strong>
        </span>
      </footer>
    </>
  );
}

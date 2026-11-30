import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  Plus,
  CreditCard,
  Landmark,
  Coins,
  ChevronRight,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import CarteiraVisual from "../../components/CarteiraVisual/CarteiraVisual";
import CartaoVisual from "../../components/CartaoVisual/CartaoVisual";
import CarteiraFisica from "../../components/CarteiraFisica/CarteiraFisica";
import PainelDetalhes from "../../components/PainelDetalhes/PainelDetalhes";
import PainelContas from "../../components/PainelContas/PainelContas";
import ModalAdicionar from "../../components/ModalAdicionar/ModalAdicionar";
import ModalCedulas from "../../components/ModalCedulas/ModalCedulas";

import { formatarBRL } from "./carteirasMock";
import { nomeCategoria } from "../../utils/Categorias";
import { formatadorData } from "../../utils/localizacao";
import i18n from "../../i18n";
import { BANCOS, bancoDe, chaveDoBanco, FUNDO_LOGO } from "../../data/bancos";
import { posicaoEfetiva, ORDEM_POSICAO } from "../../data/posicaoContas";
import { faturaAtualCartao, totalFaturasCartoes } from "../../data/faturaCartao";
import {
  normalizarDinheiro,
  saldoDaContagem,
  totalCentavos,
} from "../../data/denominacoes";
import { obterCarteiras, salvarCarteiras, obterMovimentacoes } from "../../service/Api";

import styles from "./Carteiras.module.css";


// Dia e mês curtos no idioma atual (ex.: "29 nov." / "Nov 29").
function formatarDiaMes(data) {
  return formatadorData({ day: "2-digit", month: "short" }).format(data);
}

// Movimentações de dinheiro em espécie são guardadas com descrição/categoria em
// português (valores estáveis). Aqui elas são traduzidas só para exibir.
function traduzirMovDinheiro(m) {
  const descricoes = {
    "Entrada em dinheiro": "carteiras.movEntradaDinheiro",
    "Retirada em dinheiro": "carteiras.movRetiradaDinheiro",
  };
  return {
    ...m,
    descricao: descricoes[m.descricao] ? i18n.t(descricoes[m.descricao]) : m.descricao,
    categoria: m.categoria === "Dinheiro" ? i18n.t("carteiras.categoriaDinheiro") : m.categoria,
    // movimentações novas trazem dataISO; as antigas mantêm o texto já salvo
    data: m.dataISO ? formatarDiaMes(new Date(m.dataISO)) : m.data,
  };
}
// Normaliza a lista de dinheiro em espécie (cada item ganha contagem/saldo).
// A lista da API ainda se chama `dinheiroEReservas`, mas o tipo "reserva" foi
// removido: itens antigos desse tipo (que nunca apareciam na tela) são
// descartados aqui, para o próximo salvamento não ser recusado pelo back-end.
function normalizarListaDinheiro(lista) {
  return (lista ?? [])
    .filter((item) => item.tipo === "dinheiro")
    .map(normalizarDinheiro);
}

function Carteiras() {
<<<<<<< HEAD
  const { t } = useTranslation();
=======
  const navigate = useNavigate();

>>>>>>> 8422118af854061fc0cce073369359fe266b3310
  const [itemSelecionado, setItemSelecionado] = useState(null);
  const [modalAberto, setModalAberto] = useState(false);
  const [painelContasAberto, setPainelContasAberto] = useState(false);
  // Quando preenchido, o modal abre direto no formulário desse tipo
  // (ex.: botão "Adicionar" exclusivo de cartões na seção da carteira).
  const [tipoAdicionar, setTipoAdicionar] = useState(null);

  // Estado inicial vazio; preenchido pela carteira do usuário via API.
  const [cartoes, setCartoes] = useState([]);
  const [contas, setContas] = useState([]);
  const [dinheiroEReservas, setDinheiroEReservas] = useState([]);

  // Movimentações do dinheiro em espécie (crescem a cada adicionar/retirar).
  const [movsDinheiro, setMovsDinheiro] = useState([]);

  // Histórico unificado (gastos, receitas, metas e transferências), usado para
  // derivar os extratos e a "última movimentação" de contas/cartões.
  const [historico, setHistorico] = useState([]);

  // Controle de carga/salvamento com a API.
  const [carregado, setCarregado] = useState(false);
  const [erroSalvar, setErroSalvar] = useState(false);
  const [erroCarga, setErroCarga] = useState(false);
  const versaoRef = useRef(0);
  const filaRef = useRef(Promise.resolve());
  const [conflito, setConflito] = useState(false);

  // Carrega o histórico primeiro (para os extratos) e depois a carteira do usuário.
  useEffect(() => {
    let ativo = true;
    (async () => {
      let lista = [];
      try { lista = await obterMovimentacoes(); } catch (e) { console.error("movimentações:", e); }
      try {
        const dados = await obterCarteiras();
        if (!ativo) return;
        setHistorico(lista ?? []);
        setCartoes(dados?.cartoes ?? []);
        setContas(dados?.contas ?? []);
        setDinheiroEReservas(normalizarListaDinheiro(dados?.dinheiroEReservas));
        setMovsDinheiro(dados?.movsDinheiro ?? []);
        versaoRef.current = dados?.versao ?? 0;
        setCarregado(true);
      } catch {
        if (ativo) setErroCarga(true);
      }
    })();
    return () => { ativo = false; };
  }, []);

  // Salva as listas na API quando mudarem, com debounce de 800ms.
  // Só roda depois que a carga inicial terminou (carregado=true).
  useEffect(() => {
    if (!carregado || conflito) return;
    const id = setTimeout(() => {
      filaRef.current = filaRef.current.then(() =>
        salvarCarteiras({
          cartoes, contas, dinheiroEReservas, movsDinheiro,
          versao: versaoRef.current,
        })
          .then((resp) => {
            versaoRef.current = resp?.versao ?? versaoRef.current;
            setErroSalvar(false);
          })
          .catch((e) => {
            if (e?.status === 409) setConflito(true);
            else setErroSalvar(true);
          })
      );
    }, 800);
    return () => clearTimeout(id);
  }, [carregado, conflito, cartoes, contas, dinheiroEReservas, movsDinheiro]);

  // Resumo recalculado a partir do estado atual.
  const saldoContas = contas.reduce((acc, c) => acc + (c.saldo || 0), 0); 

  const faturasCartoes = totalFaturasCartoes(cartoes);

  // Contas em destaque (principal, secundária, terciária) pela posição efetiva:
  // posições livres são preenchidas pelas contas sem posição salva.
  const contasEfetivas = posicaoEfetiva(contas);
  const contasDestaque = ORDEM_POSICAO.map((p) =>
    contasEfetivas.find((c) => c.posicaoEfetiva === p)
  ).filter(Boolean);

  // Todos os cartões, ordenados: classificados (principal→secundária→
  // terciária) primeiro e, em seguida, os sem posição.
  const cartoesClassificados = ORDEM_POSICAO.map((p) =>
    cartoes.find((c) => c.posicao === p)
  ).filter(Boolean);
  const cartoesRestantes = cartoes.filter((c) => !ORDEM_POSICAO.includes(c.posicao));
  const cartoesVisiveis = [...cartoesClassificados, ...cartoesRestantes];

  // Item em edição (null = modal em modo "adicionar").
  const [itemEditando, setItemEditando] = useState(null);

  // Modal de cédulas/moedas: { modo, item } ou null.
  const [modalCedulas, setModalCedulas] = useState(null);

  // Aplica uma contagem escolhida no modal ao item de dinheiro, somando
  // (adicionar) ou subtraindo (retirar) por denominação, e registra a
  // movimentação no extrato. Tudo em centavos inteiros.
  function confirmarCedulas(item, modo, escolhida) {
    const entrada = modo === "adicionar";
    const valor = saldoDaContagem(escolhida);
    if (totalCentavos(escolhida) === 0) return;

    setDinheiroEReservas((lista) =>
      lista.map((i) => {
        if (i.id !== item.id) return i;
        const atual = i.contagem || {};
        const nova = { ...atual };
        for (const chave of Object.keys(escolhida)) {
          const base = Number(nova[chave]) || 0;
          const delta = Number(escolhida[chave]) || 0;
          nova[chave] = entrada ? base + delta : Math.max(0, base - delta);
        }
        return { ...i, contagem: nova, saldo: saldoDaContagem(nova) };
      })
    );

    const mov = {
      id: Date.now(),
      descricao: entrada ? "Entrada em dinheiro" : "Retirada em dinheiro",
      categoria: "Dinheiro",
      data: formatarDiaMes(new Date()),
      dataISO: new Date().toISOString(),
      valor: entrada ? valor : -valor,
      entrada,
    };
    setMovsDinheiro((lista) => [mov, ...lista]);
  }

  function setListaPorTipo(tipo, atualizador) {
    if (tipo === "cartao") setCartoes(atualizador);
    else if (tipo === "conta") setContas(atualizador);
    else setDinheiroEReservas(atualizador); // dinheiro em espécie
  }

  // Troca de posição: a conta `alvoId` passa a ocupar `novaPosicao`. Quem já
  // ocupava essa posição (pela posição efetiva) assume a posição anterior da
  // conta alvo (ou null). Persiste a posição efetiva de todas as contas para
  // que nunca haja duas iguais e as demais não percam o destaque.
  function reatribuirPosicoes(lista, alvoId, novaPosicao) {
    const efetivas = posicaoEfetiva(lista);
    const alvo = efetivas.find((c) => c.id === alvoId);
    const posAnterior = alvo?.posicaoEfetiva ?? null;
    const ocupante =
      novaPosicao &&
      efetivas.find((c) => c.id !== alvoId && c.posicaoEfetiva === novaPosicao);

    return efetivas.map((c) => {
      const resto = { ...c };
      delete resto.posicaoEfetiva;
      if (c.id === alvoId) resto.posicao = novaPosicao || null;
      else if (ocupante && c.id === ocupante.id) resto.posicao = posAnterior;
      return resto;
    });
  }

  function salvarItem(dados) {
    if (dados.id) {
      setListaPorTipo(dados.tipo, (lista) => {
        let nova = lista.map((i) => (i.id === dados.id ? { ...i, ...dados } : i));
        if (dados.tipo === "conta" || dados.tipo === "cartao") {
          nova = reatribuirPosicoes(nova, dados.id, dados.posicao);
        }
        return nova;
      });
      setItemSelecionado((atual) =>
        atual && atual.id === dados.id ? { ...atual, ...dados } : atual
      );
    } else {
      const item = { ...dados, id: `${dados.tipo}-${Date.now()}` };
      setListaPorTipo(dados.tipo, (lista) => {
        const base = [...lista, item];
        return dados.tipo === "conta" || dados.tipo === "cartao"
          ? reatribuirPosicoes(base, item.id, item.posicao)
          : base;
      });
    }
    setItemEditando(null);
  }

  // Remove o vínculo contaId de itens que apontavam para uma conta excluída,
  // preservando todos os demais campos.
  function desvincularConta(contaId, lista) {
    return lista.map((i) => {
      if (i.contaId !== contaId) return i;
      const copia = { ...i };
      delete copia.contaId;
      return copia;
    });
  }

  function excluirItem(item) {
    setListaPorTipo(item.tipo, (lista) => lista.filter((i) => i.id !== item.id));

    // Ao excluir uma conta, limpa vínculos órfãos nos cartões.
    if (item.tipo === "conta") {
      setCartoes((lista) => desvincularConta(item.id, lista));
    }

    setItemSelecionado(null);
  }

  function abrirEdicao(item) {
    setItemEditando(item);
    setModalAberto(true);
  }

  // Conta associada ao cartão selecionado, quando houver.
  const contaAssociada =
    itemSelecionado?.contaId
      ? contas.find((c) => c.id === itemSelecionado.contaId) || null
      : null;

  // Item de dinheiro sempre na versão mais recente do estado (saldo/contagem).
  const dinheiroAtual =
    itemSelecionado?.tipo === "dinheiro"
      ? dinheiroEReservas.find((i) => i.id === itemSelecionado.id) || itemSelecionado
      : null;

  const itemPainel = dinheiroAtual ?? itemSelecionado;

  const movimentacoes =
    itemSelecionado?.tipo === "dinheiro"
      ? movsDinheiro.map(traduzirMovDinheiro)
      : movimentacoesDoItem(itemSelecionado, historico, cartoes).slice(0, 50);

  if (erroCarga) {
    return (
      <div className={styles.carteiras}>
        <p className="texto-secundario" role="alert">
          <p className="texto-secundario">{t("carteiras.carregando")}</p>
        </p>
      </div>
    );
  }

  if (!carregado) {
    return (
      <div className={styles.carteiras} aria-busy="true">
        <div className="card skeleton" style={{ height: 120 }} />
        <div className="grid grid-2" style={{ marginTop: 24 }}>
          <div className="card skeleton" style={{ height: 320 }} />
          <div className="card skeleton" style={{ height: 320 }} />
        </div>
      </div>
    );
  }

  return (
    <div className={styles.carteiras}>
      {conflito && (
        <p className="texto-secundario" role="alert">
            {t("carteiras.conflito")}
        </p>
      )}
      {erroSalvar && (
        <p className="texto-secundario" role="alert">
          {t("carteiras.erroSalvar")}
        </p>
      )}
      <div className={styles.topo}>
        <div>
          <span className={styles.rotulo}>{t("carteiras.rotulo")}</span>
          <h1>{t("carteiras.titulo")}</h1>
          <p className="texto-secundario">
            {t("carteiras.subtitulo")}
          </p>
        </div>

      </div>

      {/* Área principal em duas colunas:
          esquerda = carteira física | direita = resumos + contas */}
      <div className={styles.areaPrincipal}>
      {/* Seção: Cartões — porta-cartões físico (SVG) com cartões HTML */}
      <section className={`${styles.secao} ${styles.secaoCarteira}`}>
        <div className={styles.secaoTopo}>
          <div className={styles.secaoTitulo}>
            <CreditCard size={18} />
            <h2>{t("carteiras.suaCarteira")}</h2>
            <span className={styles.contador}>
              {t("carteiras.cartoes", { count: cartoes.length })}
            </span>
          </div>

          <button
            className={styles.botaoAdicionarCartao}
            type="button"
            onClick={() => {
              setItemEditando(null);
              setTipoAdicionar("cartao");
              setModalAberto(true);
            }}
          >
            <Plus size={16} />
            {t("comum.adicionar")}
          </button>
        </div>

        {cartoes.length === 0 ? (
          <div className={`card ${styles.vazio}`}>
            <p className="texto-secundario">{t("carteiras.nenhumCartao")}</p>
          </div>
        ) : (
          <CarteiraFisica
            manterAberta={cartoesVisiveis.some((c) => c.id === itemSelecionado?.id)}
            indiceSelecionado={cartoesVisiveis.findIndex((c) => c.id === itemSelecionado?.id)}
          >
            {cartoesVisiveis.map((item) => (
              <ItemCarteira
                key={item.id}
                item={item}
                selecionado={itemSelecionado?.id === item.id}
                onSelecionar={() => setItemSelecionado(item)}
                semRodape
              />
            ))}
          </CarteiraFisica>
        )}

        {cartoes.length > 0 && (
          <p className={styles.carteiraLegenda}>
            {t("carteiras.legenda")}
          </p>
        )}
      </section>

      <div className={styles.colunaDireita}>
        <div className={styles.resumo}>
          <div className={`card ${styles.cardResumo}`}>
            <span className={styles.resumoIcone}>
              <Coins size={22} />
            </span>
            <div className={styles.resumoInfo}>
            <span className={styles.resumoRotulo}>{t("carteiras.saldoContas")}</span>
              <strong className={styles.resumoValor}>
                {formatarBRL(saldoContas)}
              </strong>
            </div>
            <ChevronRight size={18} className={styles.resumoSeta} />
          </div>

          <div className={`card ${styles.cardResumo}`}>
            <span className={styles.resumoIcone}>
              <CreditCard size={22} />
            </span>
            <div className={styles.resumoInfo}>
              <span className={styles.resumoRotulo}>{t("carteiras.faturasCartoes")}</span>
              <strong className={styles.resumoValor}>
                {formatarBRL(faturasCartoes)}
              </strong>
            </div>
            <ChevronRight size={18} className={styles.resumoSeta} />
          </div>
        </div>

        <Secao
          titulo={t("carteiras.contas")}
          icone={Landmark}
          vazio={t("carteiras.nenhumaConta")}
          acao={
            <span
              className={styles.verTodas}
              role="button"
              tabIndex={0}
              onClick={() => setPainelContasAberto(true)}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  setPainelContasAberto(true);
                }
              }}
            >
              {t("carteiras.verTodas")} <ChevronRight size={14} />
            </span>
          }
        >
          {contasDestaque.map((item) => (
            <CardConta
              key={item.id}
              item={item}
              selecionado={itemSelecionado?.id === item.id}
              onSelecionar={() => setItemSelecionado(item)}
              ultimaMov={movimentacoesDoItem(item, historico, cartoes)[0] ?? null}
            />
          ))}
          <CardAdicionarConta
            onClick={() => {
              setItemEditando(null);
              setTipoAdicionar("conta");
              setModalAberto(true);
            }}
          />
        </Secao>

        {/* Seção: Dinheiro (em espécie) */}
        <Secao
          titulo={t("carteiras.dinheiro")}
          icone={Coins}
          vazio={t("carteiras.nenhumDinheiro")}
        >
          {dinheiroEReservas
            .filter((item) => item.tipo === "dinheiro")
            .map((item) => (
              <CardDinheiro
                key={item.id}
                item={item}
                onAdicionar={() => setModalCedulas({ modo: "adicionar", item })}
                onRetirar={() => setModalCedulas({ modo: "retirar", item })}
              />
            ))}
        </Secao>
      </div>
      </div>

      <PainelDetalhes
        item={itemPainel}
        movimentacoes={movimentacoes}
        contaAssociada={contaAssociada}
        onFechar={() => setItemSelecionado(null)}
        onVerMovimentacoes={() => {
          // Vai para a página de Movimentações já filtrada por esta conta/cartão.
          const id = itemSelecionado?.id;
          if (id) navigate(`/movimentacoes?carteira=${encodeURIComponent(id)}`);
        }}
        onEditar={() => abrirEdicao(itemSelecionado)}
        onExcluir={() => excluirItem(itemSelecionado)}
      />

      <PainelContas
        aberto={painelContasAberto}
        contas={contas}
        onFechar={() => setPainelContasAberto(false)}
        onEditar={(conta) => {
          setPainelContasAberto(false);
          abrirEdicao(conta);
        }}
        onAdicionar={() => {
          setPainelContasAberto(false);
          setItemEditando(null);
          setTipoAdicionar("conta");
          setModalAberto(true);
        }}
      />

      {/* Modal de adicionar / editar.
          A key remonta o modal ao alternar entre adicionar e editar,
          garantindo o estado inicial correto dos campos. */}
      <ModalAdicionar
        key={
          itemEditando
            ? `editar-${itemEditando.id}`
            : `adicionar-${tipoAdicionar ?? "geral"}`
        }
        aberto={modalAberto}
        onFechar={() => {
          setModalAberto(false);
          setItemEditando(null);
          setTipoAdicionar(null);
        }}
        onSalvar={salvarItem}
        contas={contas}
        cartoes={cartoes}
        itemEditando={itemEditando}
        tipoInicial={tipoAdicionar}
      />

      <ModalCedulas
        key={modalCedulas ? `${modalCedulas.modo}-${modalCedulas.item.id}` : "cedulas"}
        aberto={Boolean(modalCedulas)}
        modo={modalCedulas?.modo}
        disponivel={
          modalCedulas
            ? dinheiroEReservas.find((i) => i.id === modalCedulas.item.id)?.contagem || {}
            : {}
        }
        onFechar={() => setModalCedulas(null)}
        onConfirmar={(escolhida) =>
          confirmarCedulas(modalCedulas.item, modalCedulas.modo, escolhida)
        }
      />
    </div>
  );
}

/** Seção com título e grade de itens; mostra estado vazio quando não há filhos. */
function Secao({ titulo, icone: Icone, vazio, children, className = "", acao = null }) {
  const temItens = Array.isArray(children)
    ? children.length > 0
    : Boolean(children);

  return (
    <section className={`${styles.secao} ${className}`}>
      <div className={styles.secaoTopo}>
        <div className={styles.secaoTitulo}>
          {Icone ? <Icone size={18} /> : null}
          <h2>{titulo}</h2>
        </div>
        {acao}
      </div>

      {temItens ? (
        <div className={styles.grade}>{children}</div>
      ) : (
        <div className={`card ${styles.vazio}`}>
          <p className="texto-secundario">{vazio}</p>
        </div>
      )}
    </section>
  );
}

/** Item clicável da carteira: representação visual + rótulo e saldo.
 *  `semRodape` oculta o texto abaixo (usado dentro do corpo da carteira). */
function ItemCarteira({ item, selecionado, onSelecionar, semRodape = false }) {
  const { t } = useTranslation();
  const valorRodape =
    item.subtipo === "credito"
      ? t("carteiras.fatura", { valor: formatarBRL(faturaAtualCartao(item)) })
      : item.saldo != null
      ? formatarBRL(item.saldo)
      : "";

  return (
    <div
      className={`${styles.item} ${selecionado ? styles.itemSelecionado : ""}`}
      role="button"
      tabIndex={0}
      onClick={(e) => {
        // evita que o clique no cartão alterne a abertura da carteira
        e.stopPropagation();
        onSelecionar();
      }}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelecionar();
        }
      }}
      aria-label={t("carteiras.abrirDetalhes", { nome: item.apelido })}
    >
      <CartaoVisual cartao={item} />

      {!semRodape && (
        <div className={styles.itemRodape}>
          <span className={styles.itemNome}>{item.apelido}</span>
          {valorRodape ? (
            <span className={styles.itemValor}>{valorRodape}</span>
          ) : null}
        </div>
      )}
    </div>
  );
}

/** Normaliza o nome/banco da conta para a chave do mapa de bancos.
 *  Ex.: "Banco Inter" -> "inter", "Nubank" -> "nubank". */
function chaveBanco(item) {
  // conta.banco salvo e válido tem prioridade; senão deduz do texto (contas antigas)
  if (item.banco && BANCOS[item.banco]) return item.banco;
  return chaveDoBanco(item.instituicao || item.apelido);
}

// Converte uma movimentação da API (/api/movimentacoes) numa linha do extrato.
// O valor já vem com sinal (negativo = saída) e `entrada` indica a direção.
function paraLinhaDoExtrato(m) {
  return {
    id: m.id,
    descricao: m.descricao,
    categoria: nomeCategoria(m.categoria),
    data: formatarDiaMes(new Date(`${m.data}T00:00:00`)),
    valor: Number(m.valor),
    entrada: Boolean(m.entrada),
  };
}

// Movimentações que afetam o item: ele próprio e, para conta, seus cartões de
// débito. A lista da API já vem do mais recente para o mais antigo.
function movimentacoesDoItem(item, historico, cartoes) {
  if (!item) return [];
  let ids = [item.id];
  if (item.tipo === "conta") {
    ids = ids.concat(
      cartoes.filter((c) => c.subtipo === "debito" && c.contaId === item.id).map((c) => c.id)
    );
  } else if (item.tipo !== "cartao") {
    return [];
  }
  return historico.filter((m) => ids.includes(m.carteiraId)).map(paraLinhaDoExtrato);
}

/**
 * Card de conta no padrão da referência:
 * logo circular, nome, subtítulo, valor dentro, seta e rodapé
 * com a última movimentação. Apenas apresentação; não altera dados.
 */
function CardConta({ item, selecionado, onSelecionar, ultimaMov = null }) {
  const { t } = useTranslation();
  const chave = chaveBanco(item);
  const banco = bancoDe(chave);
  const nomeExibido = item.apelido || item.nome || banco?.nome || t("carteiras.conta");

  // Fundo do círculo da logo: exceções de contraste (BTG, Caixa) ou tom da cor.
  const fundoLogo = chave ? FUNDO_LOGO[chave] : null;
  const estiloLogoCirculo = fundoLogo
    ? {
        backgroundColor: fundoLogo.fundo,
        ...(fundoLogo.anel
          ? { boxShadow: `inset 0 0 0 1.5px ${fundoLogo.anel}` }
          : {}),
      }
    : { backgroundColor: `${banco?.cor}1A` };

  const rotuloPosicao = {
    principal: t("carteiras.contaPrincipal"),
    secundaria: t("carteiras.contaSecundaria"),
    terciaria: t("carteiras.contaTerciaria"),
  };
  const subtitulo = rotuloPosicao[item.posicaoEfetiva ?? item.posicao] || t("carteiras.conta");

  const valor = formatarBRL(item.saldo);

  const mov = ultimaMov;

  return (
    <div
      className={`${styles.contaCard} ${selecionado ? styles.contaCardSel : ""}`}
      role="button"
      tabIndex={0}
      onClick={onSelecionar}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onSelecionar();
        }
      }}
      aria-label={t("carteiras.abrirDetalhes", { nome: nomeExibido })}
    >
      {banco ? (
        <span
          className={styles.contaFaixa}
          style={{ backgroundColor: banco.cor }}
          aria-hidden="true"
        />
      ) : null}

      <div className={styles.contaTopo}>
        <span
          className={styles.contaLogo}
          style={estiloLogoCirculo}
        >
          <img
            src={banco.logo}
            alt={banco.nome}
            className={styles.contaLogoImg}
            onError={(e) => {
              if (!e.currentTarget.dataset.fallback) {
                e.currentTarget.dataset.fallback = "1";
                e.currentTarget.src = "/bancos/padrao.png";
              }
            }}
          />
        </span>
        <ChevronRight size={18} className={styles.contaSeta} />
      </div>

      <div className={styles.contaInfo}>
        <strong className={styles.contaNome}>{nomeExibido}</strong>
        <span className={styles.contaSub}>{subtitulo}</span>
        <strong className={styles.contaValor}>{valor}</strong>
      </div>

      {mov ? (
        <div className={styles.contaRodape}>
          <span className={styles.contaRodapeTexto}>
            {t("carteiras.ultimaMov")}
            <br />
            {mov.data} · {mov.entrada ? t("carteiras.entrada") : t("carteiras.saida")}
          </span>
          <ChevronRight size={16} className={styles.contaSeta} />
        </div>
      ) : null}
    </div>
  );
}

/**
 * Card "Dinheiro na carteira" (visual escuro, largura total da seção).
 * Os botões Adicionar/Retirar abrem o modal de contagem de cédulas/moedas.
 */
function CardDinheiro({ item, onAdicionar, onRetirar }) {
  const { t } = useTranslation();
  return (
    <div className={styles.cardDinheiro}>
      <CarteiraVisual
        tipo="dinheiro"
        apelido={item.apelido}
        valor={formatarBRL(item.saldo)}
        contagem={item.contagem}
      />

      <div className={styles.dinheiroAcoes}>
        <button
          type="button"
          className={`${styles.dinheiroBtn} ${styles.dinheiroBtnPreenchido}`}
          onClick={onAdicionar}
        >
          {t("comum.adicionar")}
        </button>
        <button
          type="button"
          className={`${styles.dinheiroBtn} ${styles.dinheiroBtnContorno}`}
          onClick={onRetirar}
        >
          {t("carteiras.retirar")}
        </button>
      </div>
    </div>
  );
}

/** Card "Adicionar conta" no padrão da referência. */
function CardAdicionarConta({ onClick }) {
  const { t } = useTranslation();
  return (
    <button
      type="button"
      className={`${styles.contaCard} ${styles.contaAdicionar}`}
      onClick={onClick}
    >
      <div className={styles.contaTopo}>
        <span className={styles.contaIcone}>
          <Plus size={22} />
        </span>
        <ChevronRight size={18} className={styles.contaSeta} />
      </div>
      <div className={styles.contaInfo}>
        <strong className={styles.contaNome}>{t("carteiras.adicionarConta")}</strong>
        <span className={styles.contaSub}>{t("carteiras.conecteBanco")}</span>
      </div>
    </button>
  );
}

export default Carteiras;

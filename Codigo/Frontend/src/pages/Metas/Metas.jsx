import { useEffect, useMemo, useRef, useState } from "react";
import {
  Plus,
  Target,
  PiggyBank,
  TrendingUp,
  Pencil,
  ArrowLeftRight,
  CheckCircle2,
  CalendarClock,
  Trash2,
  PartyPopper,
} from "lucide-react";

import ModalNovaMeta from "../../components/ModalNovaMeta/ModalNovaMeta";
import ModalMovimentarMeta from "../../components/ModalMovimentarMeta/ModalMovimentarMeta";
import ModalConclusaoMeta from "../../components/ModalConclusaoMeta/ModalConclusaoMeta";
import ModalExcluirMeta from "../../components/ModalExcluirMeta/ModalExcluirMeta";
import PainelDetalhesMeta from "../../components/PainelDetalhesMeta/PainelDetalhesMeta";
import CardReserva from "../../components/ReservaEmergencia/CardReserva";
import ConviteReserva from "../../components/ReservaEmergencia/ConviteReserva";
import ModalReserva from "../../components/ReservaEmergencia/ModalReserva";
import { ehReserva, textoCobertura } from "../../components/ReservaEmergencia/reserva";
import {
  listarMetas,
  criarMeta,
  atualizarMeta,
  excluirMeta as excluirMetaApi,
  movimentarMeta,
  listarMovimentacoesMeta,
  concluirMeta as concluirMetaApi,
} from "../../service/Api";

import {
  OPCOES_ORDENACAO_METAS,
  ORDENACAO_METAS_PADRAO,
  ROTULO_PRIORIDADE,
  descreverPrazo,
  ordenarMetas,
} from "./ordenacaoMetas";

import styles from "./Metas.module.css";

// Critério de ordenação escolhido fica salvo no navegador (só preferência
// de tela; não é dado financeiro).
const CHAVE_ORDENACAO = "meubolso:metas:ordenacao";

function lerOrdenacaoSalva() {
  try {
    const salvo = localStorage.getItem(CHAVE_ORDENACAO);
    return OPCOES_ORDENACAO_METAS.some((o) => o.valor === salvo)
      ? salvo
      : ORDENACAO_METAS_PADRAO;
  } catch {
    return ORDENACAO_METAS_PADRAO;
  }
}

// ============================================================
// METAS (RF-02 / RF-03 — F4: Metas e reserva)
// ------------------------------------------------------------
// As metas são carregadas e persistidas no back-end (MongoDB),
// vinculadas ao usuário autenticado (ver src/service/Api.js e
// Documentacao/ModeloDeDados.md, coleção "metas"). Cada meta tem:
// nome, valorAlvo, valorAtual, prazo e prioridade. O progresso é
// valorAtual / valorAlvo.
//
// A movimentação (depósito/retirada) é persistida no back-end: cada
// aporte/retirada vira uma transação (coleção "transacoes") que ajusta
// a carteira, atualiza o valorAtual da meta e alimenta o histórico de
// "Movimentações recentes". Tudo vinculado ao usuário autenticado.
// ============================================================

// O back-end usa "id"; o restante da página usa "_id". Normaliza para _id
// para não precisar mudar modal, painel e cartões.
function normalizarMeta(meta) {
  return { ...meta, _id: meta.id ?? meta._id };
}

// Data curta no padrão "05 out" a partir de um Date ou string ISO.
function dataCurta(d = new Date()) {
  const data = d instanceof Date ? d : new Date(d);
  return data
    .toLocaleDateString("pt-BR", { day: "2-digit", month: "short" })
    .replace(".", "");
}

// Converte uma movimentação vinda do back-end para o formato que o
// PainelDetalhesMeta espera (descricao, categoria, data curta, entrada).
function movParaPainel(mov) {
  const ehDeposito = mov.tipo === "deposito";
  return {
    id: mov.id,
    descricao: mov.titulo || (ehDeposito ? "Depósito" : "Retirada"),
    categoria: ehDeposito ? "Depósito" : "Retirada",
    data: dataCurta(mov.data),
    valor: Number(mov.valor ?? 0),
    entrada: ehDeposito,
  };
}

// Data por extenso curta "dd/mm/aaaa" a partir de um Date ou string ISO.
function dataCompleta(d) {
  const data = d instanceof Date ? d : new Date(d);
  return data.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

// Formata um número como moeda brasileira (R$).
function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor ?? 0);
}

// Calcula o percentual de progresso (0 a 100) de uma meta.
function calcularProgresso(valorAtual, valorAlvo) {
  if (!valorAlvo || valorAlvo <= 0) return 0;
  const percentual = (valorAtual / valorAlvo) * 100;
  return Math.min(Math.max(percentual, 0), 100);
}

function Metas() {
  // Metas vindas do back-end. Começa vazio e é preenchido no carregamento.
  const [metas, setMetas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erroCarregar, setErroCarregar] = useState("");

  // RF-03: a reserva de emergência (no máximo uma) fica fora da lista e da
  // ordenação: aparece sempre no topo, em destaque.
  const reserva = useMemo(() => metas.find(ehReserva) ?? null, [metas]);
  const objetivos = useMemo(() => metas.filter((m) => !ehReserva(m)), [metas]);

  // Uma meta é concluída quando o back-end preenche concluidaEm (não se
  // calcula pelo valor). A lista principal mostra só as ativas; as concluídas
  // vão para a seção própria mais abaixo.
  const ativas = useMemo(
    () => objetivos.filter((m) => !m.concluidaEm),
    [objetivos]
  );
  const concluidas = useMemo(
    () => objetivos.filter((m) => m.concluidaEm),
    [objetivos]
  );

  // RF-05: ordem da lista (prioridade, prazo ou progresso).
  const [ordenacao, setOrdenacao] = useState(lerOrdenacaoSalva);
  const metasOrdenadas = useMemo(
    () => ordenarMetas(ativas, ordenacao),
    [ativas, ordenacao]
  );

  function mudarOrdenacao(valor) {
    setOrdenacao(valor);
    try {
      localStorage.setItem(CHAVE_ORDENACAO, valor);
    } catch {
      // Sem localStorage: a escolha vale só nesta visita.
    }
  }

  // Histórico de movimentações por meta (indexado por _id).
  // Ainda local (depósito/retirada vira transação no back-end depois).
  const [movimentacoesPorMeta, setMovimentacoesPorMeta] = useState({});

  // Meta aberta no painel lateral de detalhes (null = painel fechado).
  const [metaSelecionada, setMetaSelecionada] = useState(null);

  // Ids de metas recém-concluídas (passaram de <100% para 100% agora),
  // para disparar a animação só na transição — não ao abrir a página com
  // metas já concluídas. Preenchido pela ação de movimentação.
  const [recemConcluidas, setRecemConcluidas] = useState(() => new Set());
  const timersConclusao = useRef(new Map());

  // Marca uma meta como recém-concluída e a remove após a animação (~1.2s).
  function celebrarConclusao(metaId) {
    setRecemConcluidas((atual) => new Set(atual).add(metaId));

    const timers = timersConclusao.current;
    if (timers.has(metaId)) clearTimeout(timers.get(metaId));
    timers.set(
      metaId,
      setTimeout(() => {
        setRecemConcluidas((atual) => {
          const prox = new Set(atual);
          prox.delete(metaId);
          return prox;
        });
        timers.delete(metaId);
      }, 1200)
    );
  }

  // Limpa timers pendentes ao desmontar.
  useEffect(() => {
    const timers = timersConclusao.current;
    return () => {
      timers.forEach((t) => clearTimeout(t));
      timers.clear();
    };
  }, []);

  // Carrega as metas do usuário ao abrir a página.
  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await listarMetas();
        if (ativo) setMetas(lista.map(normalizarMeta));
      } catch (e) {
        if (ativo) setErroCarregar(e.message || "Não foi possível carregar as metas.");
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  // Controle do modal. metaEmEdicao = null -> modo criação;
  // metaEmEdicao preenchida -> modo edição.
  const [modalAberto, setModalAberto] = useState(false);
  const [metaEmEdicao, setMetaEmEdicao] = useState(null);

  // Abre o modal em branco (criação).
  function abrirCriacao() {
    setMetaEmEdicao(null);
    setModalAberto(true);
  }

  // Abre o modal preenchido com a meta escolhida (edição).
  // A reserva de emergência tem o próprio modal (horizonte e valor mínimo).
  function abrirEdicao(meta) {
    if (ehReserva(meta)) {
      setModalReserva({ reserva: meta });
      return;
    }
    setMetaEmEdicao(meta);
    setModalAberto(true);
  }

  // Modal da reserva de emergência: null = fechado; { reserva: null } =
  // configuração; { reserva } = edição.
  const [modalReserva, setModalReserva] = useState(null);

  // Cria ou atualiza a reserva. Erros sobem para o modal mostrar.
  async function salvarReserva(corpo) {
    const atual = modalReserva?.reserva;
    const salva = normalizarMeta(
      atual ? await atualizarMeta(atual._id, corpo) : await criarMeta(corpo)
    );
    setMetas((lista) =>
      atual ? lista.map((m) => (m._id === salva._id ? salva : m)) : [...lista, salva]
    );
    setMetaSelecionada((sel) => (sel && sel._id === salva._id ? salva : sel));
    setModalReserva(null);
  }

  // Fecha o modal e limpa a meta em edição.
  function fecharModal() {
    setModalAberto(false);
    setMetaEmEdicao(null);
  }

  // Controle do modal de movimentação (depósito/retirada).
  const [metaEmMovimentacao, setMetaEmMovimentacao] = useState(null);

  function abrirMovimentacao(meta) {
    setMetaEmMovimentacao(meta);
  }

  function fecharMovimentacao() {
    setMetaEmMovimentacao(null);
  }

  // Modal de parabéns: aberto quando uma meta atinge o alvo. Guarda a meta que
  // disparou. `concluindoMeta` desabilita os botões enquanto o back-end grava.
  const [metaParabens, setMetaParabens] = useState(null);
  const [concluindoMeta, setConcluindoMeta] = useState(false);

  // Marca a meta como concluída no back-end (grava a conquista do Pomar) e a
  // move para a seção Concluídas. Usada tanto pelo modal de parabéns quanto
  // pelo aviso "clique aqui para marcar como concluída" no cartão.
  async function concluir(meta) {
    setConcluindoMeta(true);
    try {
      const concluida = normalizarMeta(await concluirMetaApi(meta._id));
      setMetas((lista) =>
        lista.map((m) => (m._id === meta._id ? { ...m, ...concluida } : m))
      );
      setMetaSelecionada((atual) =>
        atual && atual._id === meta._id ? { ...atual, ...concluida } : atual
      );
      setMetaParabens(null);
    } catch (e) {
      alert(e.message || "Não foi possível concluir a meta.");
    } finally {
      setConcluindoMeta(false);
    }
  }

  // Abre o painel de detalhes e carrega o histórico de movimentações da meta
  // a partir do back-end (persistido e isolado por usuário).
  async function abrirPainel(meta) {
    setMetaSelecionada(meta);
    try {
      const historico = await listarMovimentacoesMeta(meta._id);
      setMovimentacoesPorMeta((mapa) => ({
        ...mapa,
        [meta._id]: historico.map(movParaPainel),
      }));
    } catch {
      // Falha ao buscar histórico não impede ver o resumo da meta.
    }
  }

  // Aplica a movimentação chamando o back-end, que numa só operação ajusta a
  // carteira, atualiza o valorAtual da meta e grava o histórico (tudo
  // vinculado ao usuário). O estado local é atualizado a partir da resposta.
  //  - Depósito: sai da carteira e entra na meta.
  //  - Retirada: entra na carteira e sai da meta.
  async function confirmarMovimentacao(meta, { tipo, valor, titulo, carteiraId }) {
    // Retirada que deixa a reserva de emergência abaixo do mínimo: confirma antes.
    if (ehReserva(meta) && tipo === "retirada") {
      const minimo = Number(meta.valorMinimo ?? 0);
      const depois = Number(meta.valorAtual ?? 0) - Number(valor ?? 0);
      if (minimo > 0 && depois < minimo) {
        const cobertura = textoCobertura(depois, meta.custoMensal);
        const continuar = window.confirm(
          `Depois desta retirada sua reserva fica abaixo do mínimo (${formatarMoeda(minimo)})` +
            (cobertura
              ? ` e só cobre ${cobertura} de gastos`
              : depois <= 0
              ? " e fica vazia"
              : "") +
            ".\n\nContinuar mesmo assim?"
        );
        if (!continuar) return;
      }
    }

    let resposta;
    try {
      resposta = await movimentarMeta(meta._id, { tipo, valor, titulo, carteiraId });
    } catch (e) {
      alert(e.message || "Não foi possível registrar a movimentação.");
      return;
    }

    const novoValorAtual = Number(resposta.meta.valorAtual ?? 0);
    // A resposta traz a meta inteira já recalculada (na reserva: nível e meses cobertos).
    const metaAtualizada = normalizarMeta(resposta.meta);

    // Detecta a transição para 100% (cruzou de <100% para >=100% agora).
    // Atingir o alvo não conclui a meta sozinho: dispara a animação e abre o
    // modal de parabéns para o usuário decidir (só para objetivos, não reserva).
    const progressoAntes = calcularProgresso(meta.valorAtual, meta.valorAlvo);
    const progressoDepois = calcularProgresso(novoValorAtual, meta.valorAlvo);
    const atingiuAgora = progressoAntes < 100 && progressoDepois >= 100;
    if (atingiuAgora && !ehReserva(meta)) {
      celebrarConclusao(meta._id);
    }

    setMetas((lista) =>
      lista.map((m) => (m._id === meta._id ? { ...m, ...metaAtualizada } : m))
    );

    // Abre o modal de parabéns depois de atualizar a lista, já com a meta nova.
    if (atingiuAgora && !ehReserva(meta)) {
      setMetaParabens({ ...meta, ...metaAtualizada });
    }

    // Adiciona a movimentação recém-criada ao histórico (mais recente primeiro).
    const novaMov = movParaPainel(resposta.movimentacao);
    setMovimentacoesPorMeta((mapa) => ({
      ...mapa,
      [meta._id]: [novaMov, ...(mapa[meta._id] ?? [])],
    }));

    // Mantém o painel refletindo o novo valor guardado, se estiver aberto.
    setMetaSelecionada((atual) =>
      atual && atual._id === meta._id ? { ...atual, ...metaAtualizada } : atual
    );
  }

  // Monta o corpo que o back-end espera a partir da meta do formulário.
  function corpoParaApi(meta) {
    return {
      nome: meta.nome,
      valorAlvo: meta.valorAlvo,
      prazo: meta.prazo || null,
      prioridade: meta.prioridade,
      investimento: meta.investimento,
    };
  }

  // Recebe a meta salva pelo modal. Com _id, edita; sem _id, cria.
  // Persiste no back-end e atualiza a lista com a resposta.
  async function salvarMeta(meta) {
    try {
      if (meta._id) {
        const atualizada = normalizarMeta(await atualizarMeta(meta._id, corpoParaApi(meta)));
        setMetas((lista) =>
          lista.map((m) => (m._id === meta._id ? atualizada : m))
        );
        setMetaSelecionada((atual) =>
          atual && atual._id === meta._id ? atualizada : atual
        );
      } else {
        const criada = normalizarMeta(await criarMeta(corpoParaApi(meta)));
        setMetas((lista) => [...lista, criada]);
      }
    } catch (e) {
      // Mantém simples por enquanto: avisa o usuário sem derrubar a tela.
      alert(e.message || "Não foi possível salvar a meta.");
    }
  }

  // Remove a meta do estado local (lista, histórico e painel aberto).
  function removerMetaDoEstado(metaId) {
    setMetas((lista) => lista.filter((m) => m._id !== metaId));
    setMovimentacoesPorMeta((mapa) => {
      const copia = { ...mapa };
      delete copia[metaId];
      return copia;
    });
    setMetaSelecionada((atual) => (atual && atual._id === metaId ? null : atual));
  }

  // Meta em processo de exclusão que ainda tem dinheiro guardado: abre o modal
  // para escolher o destino do valor. `excluindoMeta` desabilita o modal.
  const [metaParaExcluir, setMetaParaExcluir] = useState(null);
  const [excluindoMeta, setExcluindoMeta] = useState(false);

  // Ponto de entrada da exclusão. Se a meta ainda tem dinheiro guardado, abre
  // o modal que pergunta o destino (devolver para conta ou registrar como
  // gasto). Sem saldo, exclui direto. A reserva de emergência segue o mesmo
  // caminho (também pode ter saldo).
  async function excluirMeta(meta) {
    if (Number(meta.valorAtual ?? 0) > 0) {
      setMetaParaExcluir(meta);
      return;
    }
    try {
      await excluirMetaApi(meta._id);
    } catch (e) {
      alert(e.message || "Não foi possível excluir a meta.");
      return;
    }
    removerMetaDoEstado(meta._id);
  }

  // Confirma a exclusão de uma meta com saldo, com o destino escolhido no
  // modal. O back-end devolve o valor à conta ou registra como gasto e então
  // exclui a meta. Em caso de devolução, o saldo da conta muda no servidor.
  async function confirmarExclusao({ destino, carteiraId }) {
    if (!metaParaExcluir) return;
    setExcluindoMeta(true);
    try {
      await excluirMetaApi(metaParaExcluir._id, { destino, carteiraId });
      removerMetaDoEstado(metaParaExcluir._id);
      setMetaParaExcluir(null);
    } catch (e) {
      alert(e.message || "Não foi possível excluir a meta.");
    } finally {
      setExcluindoMeta(false);
    }
  }

  // Resumo simples para os cartões de visão geral.
  // Number(...) protege caso os valores venham como string na serialização.
  // Os cartões consideram só metas não concluídas (sem concluidaEm); a
  // reserva de emergência, quando não concluída, continua entrando na conta.
  const metasAtivas = metas.filter((m) => !m.concluidaEm);
  const totalMetas = metasAtivas.length;
  const totalGuardado = metasAtivas.reduce((soma, meta) => soma + Number(meta.valorAtual ?? 0), 0);
  const totalAlvo = metasAtivas.reduce((soma, meta) => soma + Number(meta.valorAlvo ?? 0), 0);

  return (
    <div className={styles.metas}>
      {/* Cabeçalho da página */}
      <div className={styles.cabecalho}>
        <div>
          <h1>Metas</h1>
          <p className="texto-secundario">
            Defina objetivos, acompanhe o progresso e construa sua reserva.
          </p>
        </div>

        <button type="button" className="btn btn-verde" onClick={abrirCriacao}>
          <Plus size={18} aria-hidden="true" />
          Nova meta
        </button>
      </div>

      {/* Reserva de emergência (RF-03): sempre no topo, em destaque.
          Sem reserva configurada, aparece o convite. */}
      {!carregando && !erroCarregar && (
        <section className={styles.reserva} aria-label="Reserva de emergência">
          {reserva ? (
            <CardReserva
              reserva={reserva}
              onAbrir={() => abrirPainel(reserva)}
              onEditar={() => abrirEdicao(reserva)}
              onMovimentar={() => abrirMovimentacao(reserva)}
            />
          ) : (
            <ConviteReserva onConfigurar={() => setModalReserva({ reserva: null })} />
          )}
        </section>
      )}

      {/* Cartões de resumo */}
      <section className={`grid grid-3 ${styles.resumo}`}>
        <div className={`card ${styles.cardResumo}`}>
          <span className={styles.cardIcone}>
            <Target size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="texto-secundario texto-pequeno">Metas ativas</p>
            <strong className={styles.cardValor}>{totalMetas}</strong>
          </div>
        </div>

        <div className={`card ${styles.cardResumo}`}>
          <span className={styles.cardIcone}>
            <PiggyBank size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="texto-secundario texto-pequeno">Total guardado</p>
            <strong className={styles.cardValor}>
              {formatarMoeda(totalGuardado)}
            </strong>
          </div>
        </div>

        <div className={`card ${styles.cardResumo}`}>
          <span className={styles.cardIcone}>
            <TrendingUp size={20} aria-hidden="true" />
          </span>
          <div>
            <p className="texto-secundario texto-pequeno">Total das metas</p>
            <strong className={styles.cardValor}>
              {formatarMoeda(totalAlvo)}
            </strong>
          </div>
        </div>
      </section>

      {/* Lista de metas */}
      <section className={styles.lista}>
        <div className={styles.listaTopo}>
          <h2>Suas metas</h2>

          {/* RF-05: organizar os objetivos por importância e prazo */}
          {ativas.length > 1 && (
            <div className={styles.ordenacao}>
              <span id="rotulo-ordenacao" className="texto-secundario texto-pequeno">
                Ordenar por
              </span>
              <div
                className={styles.seletor}
                role="radiogroup"
                aria-labelledby="rotulo-ordenacao"
              >
                {OPCOES_ORDENACAO_METAS.map((opcao) => (
                  <button
                    key={opcao.valor}
                    type="button"
                    role="radio"
                    aria-checked={ordenacao === opcao.valor}
                    className={`${styles.seletorBotao} ${
                      ordenacao === opcao.valor ? styles.seletorBotaoAtivo : ""
                    }`}
                    onClick={() => mudarOrdenacao(opcao.valor)}
                  >
                    {opcao.rotulo}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {carregando ? (
          <div className={`grid grid-2 ${styles.gridMetas}`} aria-busy="true">
            {[0, 1, 2, 3].map((i) => (
              <div
                key={i}
                className="card skeleton"
                style={{ minHeight: 180 }}
              />
            ))}
          </div>
        ) : erroCarregar ? (
          <div className={`card ${styles.vazio}`}>
            <p className="texto-secundario">{erroCarregar}</p>
          </div>
        ) : ativas.length === 0 ? (
          <div className={`card ${styles.vazio}`}>
            <p className="texto-secundario">
              {concluidas.length > 0
                ? "Nenhuma meta ativa. Crie uma nova para continuar planejando."
                : "Você ainda não tem metas. Crie a primeira para começar a planejar."}
            </p>
          </div>
        ) : (
          <div className={`grid grid-2 ${styles.gridMetas}`}>
            {metasOrdenadas.map((meta) => {
              const progresso = calcularProgresso(
                meta.valorAtual,
                meta.valorAlvo
              );
              // "Alcançada" = atingiu o valor-alvo mas segue ativa (o usuário
              // escolheu continuar juntando). A conclusão formal (concluidaEm)
              // é feita à parte e move a meta para a seção "Concluídas".
              const alcancada = progresso >= 100;
              const animar = recemConcluidas.has(meta._id);
              const prazo = descreverPrazo(meta.prazo);

              return (
                <article
                  key={meta._id}
                  className={`card card-interativo ${styles.cardMeta} ${
                    alcancada ? styles.cardConcluida : ""
                  } ${animar ? styles.cardCelebrar : ""}`}
                  role="button"
                  tabIndex={0}
                  onClick={() => abrirPainel(meta)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      abrirPainel(meta);
                    }
                  }}
                  aria-label={`Abrir detalhes da meta ${meta.nome}${
                    alcancada ? " (alcançada)" : ""
                  }`}
                >
                  <header className={styles.metaTopo}>
                    <h3>{meta.nome}</h3>
                    {alcancada ? (
                      <span className={styles.badgeConcluida}>
                        <CheckCircle2 size={14} aria-hidden="true" />
                        Alcançada
                      </span>
                    ) : (
                      <span
                        className={`${styles.tag} ${
                          styles[`tag-${meta.prioridade}`]
                        }`}
                      >
                        {ROTULO_PRIORIDADE[meta.prioridade] ?? meta.prioridade}
                      </span>
                    )}
                  </header>

                  {/* Prazo da meta (vencido em destaque se ainda não alcançada) */}
                  {prazo && (
                    <p
                      className={`${styles.metaPrazo} ${
                        prazo.vencido && !alcancada ? styles.metaPrazoVencido : ""
                      }`}
                    >
                      <CalendarClock size={14} aria-hidden="true" />
                      {alcancada ? prazo.data : prazo.texto}
                    </p>
                  )}

                  {/* Barra de progresso */}
                  <div className={styles.progresso}>
                    <div
                      className={`${styles.progressoBarra} ${
                        alcancada ? styles.progressoBarraConcluida : ""
                      }`}
                      style={{ width: `${progresso}%` }}
                    />
                  </div>

                  <div className={styles.metaValores}>
                    <span>
                      <strong>{formatarMoeda(meta.valorAtual)}</strong>
                      <span className="texto-secundario texto-pequeno">
                        {" "}
                        de {formatarMoeda(meta.valorAlvo)}
                      </span>
                    </span>
                    <span className="texto-secundario texto-pequeno">
                      {Math.round(progresso)}%
                    </span>
                  </div>

                  {/* Meta que atingiu o alvo mas o usuário escolheu continuar
                      juntando: fica em andamento, com um aviso para marcar
                      como concluída quando quiser. */}
                  {alcancada && (
                    <button
                      type="button"
                      className={styles.avisoConcluir}
                      onClick={(e) => {
                        e.stopPropagation();
                        concluir(meta);
                      }}
                      disabled={concluindoMeta}
                    >
                      <PartyPopper size={15} aria-hidden="true" />
                      Você já concluiu a meta. Clique aqui para marcar como
                      concluída.
                    </button>
                  )}

                  <div className={styles.metaAcoes}>
                    <button
                      type="button"
                      className="btn btn-secundario"
                      onClick={(e) => {
                        e.stopPropagation();
                        abrirEdicao(meta);
                      }}
                    >
                      <Pencil size={16} aria-hidden="true" />
                      Editar
                    </button>

                    {/* Depósito ou retirada sobre o valor guardado da meta.
                        No back-end virará uma transação com metaId. */}
                    <button
                      type="button"
                      className="btn btn-secundario"
                      onClick={(e) => {
                        e.stopPropagation();
                        abrirMovimentacao(meta);
                      }}
                    >
                      <ArrowLeftRight size={16} aria-hidden="true" />
                      Movimentar
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Metas concluídas (concluidaEm preenchido pelo back-end): seção
          separada, só com a ação de excluir. Oculta quando não há nenhuma. */}
      {!carregando && !erroCarregar && concluidas.length > 0 && (
        <section className={styles.concluidas}>
          <div className={styles.listaTopo}>
            <h2>Concluídas ({concluidas.length})</h2>
          </div>

          <div className={`grid grid-2 ${styles.gridMetas}`}>
            {concluidas.map((meta) => (
              <article
                key={meta._id}
                className={`card ${styles.cardMeta} ${styles.cardConcluida}`}
              >
                <header className={styles.metaTopo}>
                  <h3>{meta.nome}</h3>
                  <span className={styles.badgeConcluida}>
                    <CheckCircle2 size={14} aria-hidden="true" />
                    Concluída
                  </span>
                </header>

                <p className={styles.metaPrazo}>
                  <CalendarClock size={14} aria-hidden="true" />
                  Concluída em {dataCompleta(meta.concluidaEm)}
                </p>

                <div className={styles.metaValores}>
                  <span>
                    <strong>{formatarMoeda(meta.valorAtual)}</strong>
                    <span className="texto-secundario texto-pequeno">
                      {" "}
                      guardados
                    </span>
                  </span>
                  <span className="texto-secundario texto-pequeno">
                    Meta de {formatarMoeda(meta.valorAlvo)}
                  </span>
                </div>

                <div className={styles.metaAcoes}>
                  {/* Meta concluída ainda tem o dinheiro guardado. Para poder
                      excluí-la é preciso retirar o valor antes (o back-end
                      bloqueia a exclusão com saldo > 0); por isso o botão
                      Movimentar também aparece aqui. */}
                  {Number(meta.valorAtual ?? 0) > 0 && (
                    <button
                      type="button"
                      className="btn btn-secundario"
                      onClick={() => abrirMovimentacao(meta)}
                    >
                      <ArrowLeftRight size={16} aria-hidden="true" />
                      Movimentar
                    </button>
                  )}

                  <button
                    type="button"
                    className="btn btn-secundario"
                    onClick={() => {
                      // Com saldo, excluirMeta abre o modal de destino do
                      // dinheiro. Sem saldo, confirma e exclui direto.
                      if (Number(meta.valorAtual ?? 0) > 0) {
                        excluirMeta(meta);
                        return;
                      }
                      const confirmado = window.confirm(
                        `Excluir a meta "${meta.nome}"? Esta ação não pode ser desfeita.`
                      );
                      if (confirmado) excluirMeta(meta);
                    }}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                    Excluir
                  </button>
                </div>
              </article>
            ))}
          </div>
        </section>
      )}

      {/* Modal de criação/edição de meta. A key muda conforme a meta em
          edição, remontando o modal com os valores corretos a cada abertura. */}
      <ModalNovaMeta
        key={modalAberto ? metaEmEdicao?._id ?? "nova-meta" : "fechado"}
        aberto={modalAberto}
        metaParaEditar={metaEmEdicao}
        onFechar={fecharModal}
        onSalvar={salvarMeta}
        onExcluir={excluirMeta}
      />

      {/* Configuração/edição da reserva de emergência. Montado só quando
          aberto, para buscar a sugestão do mínimo a cada abertura. */}
      {modalReserva && (
        <ModalReserva
          reserva={modalReserva.reserva}
          onFechar={() => setModalReserva(null)}
          onSalvar={salvarReserva}
          onExcluir={async (r) => {
            setModalReserva(null);
            await excluirMeta(r);
          }}
        />
      )}

      {/* Modal de movimentação (depósito/retirada) do valor guardado. */}
      <ModalMovimentarMeta
        key={metaEmMovimentacao?._id ?? "sem-movimentacao"}
        aberto={Boolean(metaEmMovimentacao)}
        meta={metaEmMovimentacao}
        onFechar={fecharMovimentacao}
        onConfirmar={confirmarMovimentacao}
      />

      {/* Parabéns ao atingir o alvo: concluir agora ou continuar juntando. */}
      <ModalConclusaoMeta
        aberto={Boolean(metaParabens)}
        meta={metaParabens}
        ocupado={concluindoMeta}
        onConcluir={() => metaParabens && concluir(metaParabens)}
        onContinuar={() => setMetaParabens(null)}
      />

      {/* Exclusão de meta com saldo: escolher o destino do dinheiro guardado. */}
      <ModalExcluirMeta
        key={metaParaExcluir?._id ?? "sem-exclusao"}
        aberto={Boolean(metaParaExcluir)}
        meta={metaParaExcluir}
        ocupado={excluindoMeta}
        onFechar={() => setMetaParaExcluir(null)}
        onConfirmar={confirmarExclusao}
      />

      {/* Painel lateral de detalhes da meta: resumo + movimentações.
          Fica sempre montado e anima pela classe interna (mesmo padrão do
          PainelDetalhes da página Carteiras), por isso não usa `key`. */}
      <PainelDetalhesMeta
        meta={metaSelecionada}
        movimentacoes={
          metaSelecionada ? movimentacoesPorMeta[metaSelecionada._id] ?? [] : []
        }
        onFechar={() => setMetaSelecionada(null)}
        onEditar={(meta) => {
          setMetaSelecionada(null);
          abrirEdicao(meta);
        }}
        onExcluir={excluirMeta}
      />
    </div>
  );
}

export default Metas;

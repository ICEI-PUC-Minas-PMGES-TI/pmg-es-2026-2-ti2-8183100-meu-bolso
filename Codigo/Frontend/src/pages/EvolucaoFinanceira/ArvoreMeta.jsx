import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Settings2 } from "lucide-react";

import styles from "./ArvoreMeta.module.css";
import { listarMetas, atualizarMeta } from "../../service/Api";
import { formatarReal } from "./formatacao";

// Importa os 8 estágios das 4 cores de uma vez. As chaves vêm como
// "../../assets/<cor>/<arquivo>.png"; organizamos em { cor: [8 urls] }
// ordenados pelo nome do arquivo (01-... a 08-...).
const MODULOS_ARVORE = import.meta.glob(
  "../../assets/{rosa,branca,amarela,verde}/*.png",
  { eager: true, import: "default" },
);

const COR_IMAGENS = {};
for (const [caminho, url] of Object.entries(MODULOS_ARVORE)) {
  const [, cor] = caminho.match(/assets\/([^/]+)\//);
  (COR_IMAGENS[cor] ??= []).push({ caminho, url });
}
for (const cor of Object.keys(COR_IMAGENS)) {
  COR_IMAGENS[cor] = COR_IMAGENS[cor]
    .sort((a, b) => a.caminho.localeCompare(b.caminho))
    .map((i) => i.url);
}

// Cores disponíveis (ordem de exibição) com rótulo e amostra.
const CORES = [
  { id: "rosa", nome: "Rosa", amostra: "#F48FB1" },
  { id: "branca", nome: "Branca", amostra: "#FFFDF5" },
  { id: "amarela", nome: "Amarela", amostra: "#F8E6A0" },
  { id: "verde", nome: "Verde", amostra: "#DCEBB0" },
];
const COR_PADRAO = "rosa";
const CORES_VALIDAS = new Set(CORES.map((c) => c.id));

// ============================================================
// MINHA ÁRVORE (bloco lateral do Dashboard, abaixo de "Cotações")
// ------------------------------------------------------------
// Uma árvore que cresce conforme o progresso de uma meta escolhida.
// As metas vêm de listarMetas() (mesmos campos da página Metas:
// nome, valorAlvo, valorAtual, _id). A cor da árvore é por meta.
// ============================================================

const CHAVE_STORAGE = "meubolso.arvoreMeta";
const CHAVE_CORES = "meubolso.arvoreCores";
const ROTA_METAS = "/metas";

// Progresso em % inteiro (piso), limitado a 0–100. Objetivo inválido = 0%.
function progressoMeta(meta) {
  const objetivo = Number(meta?.valorAlvo);
  if (!Number.isFinite(objetivo) || objetivo <= 0) return 0;
  const guardado = Number(meta?.valorAtual) || 0;
  const pct = Math.floor((guardado / objetivo) * 100);
  return Math.min(Math.max(pct, 0), 100);
}

// Índice do estágio (0 a 7) conforme o percentual.
function estagioPara(pct) {
  if (pct <= 0) return 0;
  if (pct <= 9) return 1;
  if (pct <= 24) return 2;
  if (pct <= 49) return 3;
  if (pct <= 74) return 4;
  if (pct <= 89) return 5;
  if (pct <= 99) return 6;
  return 7;
}

// Imagem do estágio na cor pedida (cai no padrão se a cor for inválida).
function imagemPara(pct, cor) {
  const imagens = COR_IMAGENS[CORES_VALIDAS.has(cor) ? cor : COR_PADRAO];
  return imagens[estagioPara(pct)];
}

function lerEscolha() {
  try {
    return localStorage.getItem(CHAVE_STORAGE);
  } catch {
    return null;
  }
}

function salvarEscolha(id) {
  try {
    localStorage.setItem(CHAVE_STORAGE, id);
  } catch {
    // Ignora falhas de escrita.
  }
}

// Cor efetiva da meta vinda do back-end (campo corArvore). Ausente/ inválida
// cai no padrão. A fonte da cor agora é a meta, não o localStorage.
function corDaMeta(meta) {
  const cor = meta?.corArvore;
  return CORES_VALIDAS.has(cor) ? cor : COR_PADRAO;
}

// Migração (uma vez): cores antigas do localStorage para o back-end.
// Lê o mapa { idDaMeta: cor } salvo antes desta mudança.
function lerCoresLocais() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_CORES));
    if (bruto && typeof bruto === "object") return bruto;
  } catch {
    // Ignora JSON corrompido / storage indisponível.
  }
  return {};
}

function gravarCoresLocais(mapa) {
  try {
    if (Object.keys(mapa).length === 0) localStorage.removeItem(CHAVE_CORES);
    else localStorage.setItem(CHAVE_CORES, JSON.stringify(mapa));
  } catch {
    // Ignora falhas de escrita.
  }
}

// Corpo de atualização da meta, igual ao usado pela página Metas, para não
// mexer em nome nem valores ao salvar só a cor.
function corpoComCor(meta, cor) {
  return {
    nome: meta.nome,
    valorAlvo: meta.valorAlvo,
    prazo: meta.prazo || null,
    prioridade: meta.prioridade,
    corArvore: cor,
  };
}

/**
 * Migração única: envia ao back-end as cores que ficaram só no localStorage.
 * Para cada meta NÃO concluída cuja cor local seja diferente de "rosa" e cuja
 * cor no back-end ainda seja "rosa", faz um PUT (relendo os valores da meta
 * para não sobrescrever nada). Remove do localStorage só o que salvou com
 * sucesso. Devolve a lista de metas atualizada com as cores migradas.
 */
async function migrarCoresLocais(metas) {
  const locais = lerCoresLocais();
  if (Object.keys(locais).length === 0) return metas;

  const restantes = { ...locais };
  let atual = metas;

  for (const meta of metas) {
    const corLocal = locais[meta._id];
    const migravel =
      CORES_VALIDAS.has(corLocal) &&
      corLocal !== COR_PADRAO &&
      !meta.concluidaEm &&
      corDaMeta(meta) === COR_PADRAO;

    if (!migravel) {
      // Nada a fazer: descarta a entrada local (já reflete o back-end ou inválida).
      delete restantes[meta._id];
      continue;
    }

    try {
      const atualizada = await atualizarMeta(meta._id, corpoComCor(meta, corLocal));
      const norm = { ...atualizada, _id: atualizada.id ?? atualizada._id };
      atual = atual.map((m) => (m._id === meta._id ? norm : m));
      delete restantes[meta._id]; // só remove o que salvou
    } catch {
      // Mantém no localStorage para tentar de novo numa próxima carga.
    }
  }

  gravarCoresLocais(restantes);
  return atual;
}

// Primeira meta ativa (sem concluidaEm). A árvore só considera ativas.
function metaInicial(ativas) {
  return ativas[0] ?? null;
}

function ArvoreMeta() {
  const [metas, setMetas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [selecionadoId, setSelecionadoId] = useState(null);

  // Modo de edição com rascunhos e estado do salvamento.
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(null);
  const [rascunhoCor, setRascunhoCor] = useState(COR_PADRAO);
  const [salvando, setSalvando] = useState(false);
  const [erroSalvar, setErroSalvar] = useState(false);

  // Carrega as metas e, uma vez, migra as cores antigas do localStorage.
  async function carregar() {
    const lista = await listarMetas();
    const normalizada = (lista ?? []).map((m) => ({ ...m, _id: m.id ?? m._id }));
    return normalizada;
  }

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        let normalizada = await carregar();
        if (!ativo) return;

        normalizada = await migrarCoresLocais(normalizada);
        if (!ativo) return;

        setMetas(normalizada);
        // Só metas ativas (sem concluidaEm) entram na árvore e no seletor.
        const ativas = normalizada.filter((m) => !m.concluidaEm);
        const salvo = lerEscolha();
        const existeAtiva = ativas.some((m) => m._id === salvo);
        setSelecionadoId(
          existeAtiva ? salvo : metaInicial(ativas)?._id ?? null,
        );
      } catch {
        if (ativo) setErro(true);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  // Só metas ativas (sem concluidaEm) aparecem no quadro e no seletor.
  const ativas = useMemo(() => metas.filter((m) => !m.concluidaEm), [metas]);

  const meta = useMemo(
    () => ativas.find((m) => m._id === selecionadoId) ?? null,
    [ativas, selecionadoId],
  );

  function abrirEdicao() {
    const alvo = metas.find((m) => m._id === selecionadoId) ?? null;
    setRascunho(selecionadoId);
    setRascunhoCor(corDaMeta(alvo));
    setErroSalvar(false);
    setEditando(true);
  }

  // Ao trocar a meta no rascunho, mostra a cor atual dela.
  function escolherMeta(id) {
    const alvo = metas.find((m) => m._id === id) ?? null;
    setRascunho(id);
    setRascunhoCor(corDaMeta(alvo));
  }

  async function salvar() {
    if (!rascunho) return;
    const alvo = metas.find((m) => m._id === rascunho);
    if (!alvo) return;

    setSalvando(true);
    setErroSalvar(false);
    try {
      const atualizada = await atualizarMeta(rascunho, corpoComCor(alvo, rascunhoCor));
      const norm = { ...atualizada, _id: atualizada.id ?? atualizada._id };
      setMetas((lista) => lista.map((m) => (m._id === rascunho ? norm : m)));
      setSelecionadoId(rascunho);
      salvarEscolha(rascunho);
      setEditando(false);
    } catch {
      setErroSalvar(true); // mantém o editor aberto
    } finally {
      setSalvando(false);
    }
  }

  // Sem metas ativas: pode ser que não exista nenhuma meta ou que todas já
  // estejam concluídas. Nos dois casos a árvore fica no estado de plantio.
  const semAtivas = !carregando && !erro && ativas.length === 0;
  const temConcluidas = metas.some((m) => m.concluidaEm);
  const pct = meta ? progressoMeta(meta) : 0;
  const cor = corDaMeta(meta);
  const rascunhoConcluida = Boolean(
    ativas.find((m) => m._id === rascunho)?.concluidaEm,
  );

  const mostrarBotao = !carregando && !erro && ativas.length > 0;

  return (
    <section className={`card ${styles.bloco}`} aria-labelledby="arvore-titulo">
      <div className={styles.cabecalho}>
        <div className={styles.tituloBox}>
          <h3 id="arvore-titulo">Minha árvore</h3>
          {meta && <span className={styles.metaAtual}>{meta.nome}</span>}
        </div>
        {mostrarBotao && (
          <button
            type="button"
            className={styles.botaoAjustes}
            onClick={abrirEdicao}
            aria-label="Escolher meta"
          >
            <Settings2 size={18} aria-hidden="true" />
          </button>
        )}
      </div>

      {editando ? (
        <div className={styles.editor}>
          <div className={styles.listaMetas}>
            {ativas.map((m) => (
              <label key={m._id} className={styles.opcao}>
                <input
                  type="radio"
                  name="arvore-meta"
                  checked={rascunho === m._id}
                  onChange={() => escolherMeta(m._id)}
                />
                <span className={styles.opcaoNome}>{m.nome}</span>
              </label>
            ))}
          </div>

          <fieldset className={styles.cores} disabled={rascunhoConcluida}>
            <legend className={styles.coresTitulo}>Cor da árvore</legend>
            <div className={styles.coresLista}>
              {CORES.map((c) => (
                <label
                  key={c.id}
                  className={`${styles.cor} ${rascunhoCor === c.id ? styles.corAtiva : ""}`}
                  style={{ background: c.amostra }}
                >
                  <input
                    className={styles.corInput}
                    type="radio"
                    name="arvore-cor"
                    checked={rascunhoCor === c.id}
                    onChange={() => setRascunhoCor(c.id)}
                    disabled={rascunhoConcluida}
                    aria-label={c.nome}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          {erroSalvar && (
            <p className={styles.erroSalvar} role="alert">
              Não foi possível salvar a cor
            </p>
          )}

          <div className={styles.acoes}>
            <button
              type="button"
              className="btn btn-secundario"
              onClick={() => setEditando(false)}
              disabled={salvando}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primario"
              onClick={salvar}
              disabled={!rascunho || salvando}
            >
              {salvando ? "Salvando..." : "Salvar"}
            </button>
          </div>
        </div>
      ) : carregando ? (
        <div className={styles.estado}>
          <p className="texto-secundario">Carregando árvore...</p>
        </div>
      ) : erro ? (
        <div className={styles.estado} role="alert">
          <p className="texto-secundario">Não foi possível carregar a meta.</p>
        </div>
      ) : semAtivas ? (
        <div className={styles.estado}>
          <img
            src={imagemPara(0, COR_PADRAO)}
            alt="Semente da árvore da meta"
            className={styles.imagem}
          />
          <p className="texto-secundario">
            {temConcluidas
              ? "Plante sua próxima meta"
              : "Crie uma meta para plantar sua árvore"}
          </p>
          <Link to={ROTA_METAS} className={styles.link}>
            Ir para Metas
          </Link>
        </div>
      ) : (
        <>
          <img
            key={`${cor}-${pct}`}
            src={imagemPara(pct, cor)}
            alt={`Árvore da meta ${meta?.nome}, ${pct}% concluída`}
            className={styles.imagem}
          />

          <div
            className={styles.barra}
            role="progressbar"
            aria-valuenow={pct}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <span
              className={styles.barraPreenchida}
              style={{ width: `${pct}%` }}
            />
          </div>

          <p className={styles.texto}>
            {formatarReal(Number(meta?.valorAtual) || 0)} de{" "}
            {formatarReal(Number(meta?.valorAlvo) || 0)} · {pct}%
          </p>
        </>
      )}
    </section>
  );
}

export default ArvoreMeta;

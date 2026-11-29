import { useState, useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { Settings2 } from "lucide-react";

import styles from "./ArvoreMeta.module.css";
import { listarMetas } from "../../service/Api";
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

// Mapa de cores por meta { idDaMeta: cor }. Ausente/corrompido = {}.
function lerCores() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_CORES));
    if (bruto && typeof bruto === "object") return bruto;
  } catch {
    // Ignora JSON corrompido / storage indisponível.
  }
  return {};
}

function salvarCores(mapa) {
  try {
    localStorage.setItem(CHAVE_CORES, JSON.stringify(mapa));
  } catch {
    // Ignora falhas de escrita.
  }
}

// Cor salva de uma meta; ausente/ inválida cai no padrão.
function corDaMeta(mapa, id) {
  const cor = mapa?.[id];
  return CORES_VALIDAS.has(cor) ? cor : COR_PADRAO;
}

// Primeira meta não concluída; se todas concluídas (ou vazio), a primeira.
function metaInicial(metas) {
  return metas.find((m) => progressoMeta(m) < 100) ?? metas[0] ?? null;
}

function ArvoreMeta() {
  const [metas, setMetas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);
  const [selecionadoId, setSelecionadoId] = useState(null);

  // Cores por meta (persistidas) e modo de edição com rascunhos.
  const [cores, setCores] = useState(lerCores);
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(null);
  const [rascunhoCor, setRascunhoCor] = useState(COR_PADRAO);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await listarMetas();
        if (!ativo) return;
        const normalizada = (lista ?? []).map((m) => ({
          ...m,
          _id: m.id ?? m._id,
        }));
        setMetas(normalizada);

        // Escolha salva, se ainda existir; senão a meta inicial.
        const salvo = lerEscolha();
        const existe = normalizada.some((m) => m._id === salvo);
        setSelecionadoId(existe ? salvo : metaInicial(normalizada)?._id ?? null);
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

  const meta = useMemo(
    () => metas.find((m) => m._id === selecionadoId) ?? null,
    [metas, selecionadoId],
  );

  function abrirEdicao() {
    setRascunho(selecionadoId);
    setRascunhoCor(corDaMeta(cores, selecionadoId));
    setEditando(true);
  }

  // Ao trocar a meta no rascunho, mostra a cor salva dela.
  function escolherMeta(id) {
    setRascunho(id);
    setRascunhoCor(corDaMeta(cores, id));
  }

  function salvar() {
    if (!rascunho) return;
    setSelecionadoId(rascunho);
    salvarEscolha(rascunho);
    // Grava só a cor desta meta, preservando as demais.
    const novasCores = { ...cores, [rascunho]: rascunhoCor };
    setCores(novasCores);
    salvarCores(novasCores);
    setEditando(false);
  }

  const semMetas = !carregando && !erro && metas.length === 0;
  const pct = meta ? progressoMeta(meta) : 0;
  const cor = corDaMeta(cores, selecionadoId);

  const mostrarBotao = !carregando && !erro && metas.length > 0;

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
            {metas.map((m) => (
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

          <fieldset className={styles.cores}>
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
                    aria-label={c.nome}
                  />
                </label>
              ))}
            </div>
          </fieldset>

          <div className={styles.acoes}>
            <button
              type="button"
              className="btn btn-secundario"
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
            <button
              type="button"
              className="btn btn-primario"
              onClick={salvar}
              disabled={!rascunho}
            >
              Salvar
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
      ) : semMetas ? (
        <div className={styles.estado}>
          <img
            src={imagemPara(0, COR_PADRAO)}
            alt="Semente da árvore da meta"
            className={styles.imagem}
          />
          <p className="texto-secundario">Crie uma meta para plantar sua árvore</p>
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

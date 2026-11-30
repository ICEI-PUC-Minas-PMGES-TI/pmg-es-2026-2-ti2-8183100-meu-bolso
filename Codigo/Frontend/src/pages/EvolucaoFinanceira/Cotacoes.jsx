import { useState, useEffect, useRef } from "react";
import { useTranslation } from "react-i18next";
import { ArrowUp, ArrowDown, Settings2 } from "lucide-react";

import styles from "./Cotacoes.module.css";
import { formatadorNumero, localeAtual } from "../../utils/localizacao";
import {
  obterCotacoes,
  MOEDAS_DISPONIVEIS,
  MOEDAS_PADRAO,
} from "../../service/cotacoesService";

// ============================================================
// COTAÇÕES (bloco lateral do Dashboard, abaixo de "Meus cartões")
// ------------------------------------------------------------
// Mostra até 3 moedas em reais, com a variação do dia. A escolha das
// moedas fica no localStorage e pode ser trocada pelo botão de ajustes.
// Os dados vêm da AwesomeAPI via service/cotacoesService.
// ============================================================

const CHAVE_STORAGE = "meubolso.cotacoes";
const MAX_MOEDAS = 3;
const CODIGOS_VALIDOS = new Set(MOEDAS_DISPONIVEIS.map((m) => m.codigo));

// Lê a escolha salva; valor ausente/inválido cai no padrão.
function lerEscolha() {
  try {
    const bruto = JSON.parse(localStorage.getItem(CHAVE_STORAGE));
    if (Array.isArray(bruto)) {
      const validos = bruto.filter((c) => CODIGOS_VALIDOS.has(c)).slice(0, MAX_MOEDAS);
      if (validos.length > 0) return validos;
    }
  } catch {
    // Ignora JSON corrompido / storage indisponível.
  }
  return MOEDAS_PADRAO;
}

function salvarEscolha(codigos) {
  try {
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(codigos));
  } catch {
    // Ignora falhas de escrita (modo privado, cota...).
  }
}

function formatarBRL(valor) {
  // Moedas que valem menos de R$ 1 (ex.: Iene, Peso) precisam de mais casas
  // para não exibir "R$ 0,00". Formato segue o idioma atual.
  const casas = Math.abs(valor) < 1 ? 4 : 2;
  return formatadorNumero({
    style: "currency",
    currency: "BRL",
    minimumFractionDigits: casas,
    maximumFractionDigits: casas,
  }).format(valor);
}

// Variação com 2 casas, sempre com sinal (ex.: +0,35% / -1,20%), no idioma atual.
function formatarVariacao(valor) {
  const texto = Math.abs(valor).toLocaleString(localeAtual(), {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sinal = valor > 0 ? "+" : valor < 0 ? "-" : "";
  return `${sinal}${texto}%`;
}

function Cotacoes() {
  const { t } = useTranslation();
  const [escolha, setEscolha] = useState(lerEscolha);
  const [cotacoes, setCotacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  // Modo de edição (lista de checkboxes) e seleção em rascunho.
  const [editando, setEditando] = useState(false);
  const [rascunho, setRascunho] = useState(escolha);

  // Descarta respostas antigas: só a busca mais recente pode gravar o estado.
  const buscaRef = useRef(0);

  useEffect(() => {
    const id = ++buscaRef.current;
    let ativo = true;
    setCarregando(true);
    setErro(false);
    (async () => {
      try {
        const dados = await obterCotacoes(escolha);
        if (ativo && id === buscaRef.current) setCotacoes(dados);
      } catch {
        if (ativo && id === buscaRef.current) setErro(true);
      } finally {
        if (ativo && id === buscaRef.current) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [escolha]);

  function abrirEdicao() {
    setRascunho(escolha);
    setEditando(true);
  }

  function alternar(codigo) {
    setRascunho((atual) =>
      atual.includes(codigo)
        ? atual.filter((c) => c !== codigo)
        : atual.length < MAX_MOEDAS
        ? [...atual, codigo]
        : atual,
    );
  }

  function salvar() {
    if (rascunho.length === 0) return;
    // Grava na ordem do catálogo (a saída já vem nessa ordem).
    const ordenada = MOEDAS_DISPONIVEIS.map((m) => m.codigo).filter((c) =>
      rascunho.includes(c),
    );
    salvarEscolha(ordenada);
    setEscolha(ordenada);
    setEditando(false);
  }

  return (
    <section className={`card ${styles.bloco}`} aria-labelledby="cotacoes-titulo">
      <div className={styles.cabecalho}>
        <h3 id="cotacoes-titulo">{t("dashboard.cotacoes")}</h3>
        <button
          type="button"
          className={styles.botaoAjustes}
          onClick={abrirEdicao}
          aria-label={t("dashboard.escolherMoedas")}
        >
          <Settings2 size={18} aria-hidden="true" />
        </button>
      </div>

      {editando ? (
        <div className={styles.editor}>
          <p className={styles.contador}>
            {t("dashboard.moedasSelecionadas", { atual: rascunho.length, max: MAX_MOEDAS })}
          </p>
          <div className={styles.grade}>
            {MOEDAS_DISPONIVEIS.map(({ codigo, nome }) => {
              const marcada = rascunho.includes(codigo);
              const bloqueada = !marcada && rascunho.length >= MAX_MOEDAS;
              return (
                <label
                  key={codigo}
                  className={`${styles.opcao} ${bloqueada ? styles.opcaoBloqueada : ""}`}
                >
                  <input
                    type="checkbox"
                    checked={marcada}
                    disabled={bloqueada}
                    onChange={() => alternar(codigo)}
                  />
                  <span className={styles.opcaoTexto}>
                    <span className={styles.nome}>{nome}</span>
                    <span className={styles.codigo}>{codigo}</span>
                  </span>
                </label>
              );
            })}
          </div>
          <div className={styles.acoes}>
            <button
              type="button"
              className="btn btn-secundario"
              onClick={() => setEditando(false)}
            >
              {t("comum.cancelar")}
            </button>
            <button
              type="button"
              className="btn btn-primario"
              onClick={salvar}
              disabled={rascunho.length === 0}
            >
              {t("comum.salvar")}
            </button>
          </div>
        </div>
      ) : carregando ? (
<<<<<<< HEAD
        <div className={styles.estado}>
          <p className="texto-secundario">{t("dashboard.carregandoCotacoes")}</p>
        </div>
=======
        <div className="skeleton" style={{ height: 120 }} aria-busy="true" />
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
      ) : erro ? (
        <div className={styles.estado} role="alert">
          <p className="texto-secundario">{t("dashboard.cotacoesIndisponiveis")}</p>
        </div>
      ) : (
        <ul className={styles.lista}>
          {cotacoes.map(({ codigo, nome, valor, variacao }) => {
            const tipo = variacao > 0 ? "alta" : variacao < 0 ? "baixa" : "neutro";
            return (
              <li key={codigo} className={styles.linha}>
                <div className={styles.moeda}>
                  <span className={styles.nome}>{nome}</span>
                  <span className={styles.codigo}>{codigo}</span>
                </div>
                <div className={styles.valores}>
                  <span className={styles.valor}>{formatarBRL(valor)}</span>
                  <span className={`${styles.variacao} ${styles[tipo]}`}>
                    {tipo === "alta" && <ArrowUp size={14} aria-hidden="true" />}
                    {tipo === "baixa" && <ArrowDown size={14} aria-hidden="true" />}
                    {formatarVariacao(variacao)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default Cotacoes;

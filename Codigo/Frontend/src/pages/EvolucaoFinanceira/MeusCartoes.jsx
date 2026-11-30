import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { ChevronRight } from "lucide-react";

import styles from "./MeusCartoes.module.css";
import { obterCarteiras } from "../../service/Api";
import { posicaoEfetiva, ORDEM_POSICAO } from "../../data/posicaoContas";
import { faturaAtualCartao } from "../../data/faturaCartao";
import { formatarReal } from "./formatacao";
import {
  bancoDe,
  chaveDoBanco,
  fundoCartao,
  filtroLogo,
  LOGO_ICONE,
} from "../../data/bancos";

// ============================================================
// MEUS CARTÕES (bloco lateral do Dashboard)
// ------------------------------------------------------------
// Lista os cartões classificados (principal, secundaria, terciaria) —
// o mesmo critério da página Carteiras —, uma linha por cartão, só com
// a logo do banco e o nome. A logo (origem, cor e nome) vem de data/bancos,
// a mesma usada pelo cartão visual de Carteiras.
// ============================================================

// Resolve a logo do banco do cartão, igual ao CarteiraVisual/Cartao:
//  1) chave salva no cartão; 2) cartões antigos sem banco deduzem do apelido.
function logoDoCartao(cartao) {
  const chaveSalva = cartao.banco ? chaveDoBanco(cartao.banco) : null;
  const chave = chaveSalva ?? (cartao.banco ? null : chaveDoBanco(cartao.apelido));
  const banco = bancoDe(chave);
  const reconhecido = chave != null;
  const ehIcone = reconhecido && LOGO_ICONE.has(chave);

  const estiloImg = !reconhecido
    ? undefined
    : ehIcone
    ? { borderRadius: "6px", boxShadow: "0 0 0 2px rgba(255,255,255,.9)" }
    : { filter: filtroLogo(banco.cor) };

  return { banco, cor: banco.cor, fundo: fundoCartao(banco.cor), estiloImg };
}

/** Número finito e positivo? (usado para validar fatura e limite). */
function numeroValido(n) {
  return typeof n === "number" && Number.isFinite(n) && n > 0;
}

// Chave de tradução do tipo do cartão. Subtipo ausente/desconhecido -> sem rótulo.
const CHAVE_SUBTIPO = { credito: "dashboard.credito", debito: "dashboard.debito" };

function aoErrarLogo(e) {
  if (!e.currentTarget.dataset.fallback) {
    e.currentTarget.dataset.fallback = "1";
    e.currentTarget.src = "/bancos/padrao.png";
  }
}

function MeusCartoes() {
  const { t } = useTranslation();
  const [cartoes, setCartoes] = useState([]);
  const [contas, setContas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const dados = await obterCarteiras();
        if (ativo) {
          setCartoes(dados?.cartoes ?? []);
          setContas(dados?.contas ?? []);
        }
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

  // Até 3 cartões, na ordem principal → secundaria → terciaria. Usa a posição
  // EFETIVA (posicaoEfetiva): cartões sem posição explícita são preenchidos
  // automaticamente nas posições livres, igual ao comportamento das contas.
  const efetivos = posicaoEfetiva(cartoes);
  const destaque = ORDEM_POSICAO.map((p) =>
    efetivos.find((c) => c.posicaoEfetiva === p),
  ).filter(Boolean);

  return (
    <section
      className={`card ${styles.bloco}`}
      aria-labelledby="meus-cartoes-titulo"
    >
      <div className={styles.cabecalho}>
        <h3 id="meus-cartoes-titulo">{t("dashboard.meusCartoes")}</h3>
        <Link to="/carteiras" className={styles.verTodos}>
          {t("dashboard.verTodos")} <ChevronRight size={14} aria-hidden="true" />
        </Link>
      </div>

      {carregando ? (
        <div className={styles.estado}>
          <p className="texto-secundario">{t("dashboard.carregandoCartoes")}</p>
        </div>
      ) : erro ? (
        <div className={styles.estado} role="alert">
          <p className="texto-secundario">{t("dashboard.naoCarregouCartoes")}</p>
        </div>
      ) : destaque.length === 0 ? (
        <div className={styles.estado}>
          <p className="texto-secundario">{t("dashboard.nenhumCartaoDestaque")}</p>
          <Link to="/carteiras" className={styles.verTodos}>
            {t("dashboard.irParaCarteiras")} <ChevronRight size={14} aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <ul className={styles.lista}>
          {destaque.map((cartao) => {
            const { banco, cor, fundo, estiloImg } = logoDoCartao(cartao);
            const credito = cartao.subtipo === "credito";

            // Débito: conta associada (pelo contaId) já carregada por
            // obterCarteiras(). O saldo mostrado é o mesmo de Carteiras
            // (conta.saldo). Sem conta vinculada/encontrada: não mostra nada.
            const contaVinculada =
              cartao.subtipo === "debito" && cartao.contaId
                ? contas.find((c) => c.id === cartao.contaId) || null
                : null;

            // Fatura ausente/ inválida vale 0; limite só conta se válido (>0).
            const faturaBruta = faturaAtualCartao(cartao);
            const fatura = numeroValido(faturaBruta) ? faturaBruta : 0;
            const limite = cartao.limite;
            const temLimite = credito && numeroValido(limite);

            // Porcentagem sem casas decimais; barra limitada a 100% de largura.
            const pct = temLimite ? Math.round((fatura / limite) * 100) : 0;
            const estourou = temLimite && pct > 100;
            const larguraBarra = Math.min(pct, 100);

            return (
              <li key={cartao.id} className={styles.linha}>
                <div className={styles.topo}>
                  <span className={styles.marca}>
                    <span className={styles.logoBox} style={{ background: fundo }}>
                      <img
                        src={banco.logo}
                        alt={banco.nome}
                        className={styles.logo}
                        style={estiloImg}
                        onError={aoErrarLogo}
                      />
                    </span>
                    {CHAVE_SUBTIPO[cartao.subtipo] && (
                      <span className={styles.tipo}>
                        {t(CHAVE_SUBTIPO[cartao.subtipo])}
                      </span>
                    )}
                  </span>
                  <span className={styles.nome}>{cartao.apelido}</span>
                  {credito && (
                    <span className={styles.fatura}>
                      <strong className={styles.faturaValor}>
                        {formatarReal(fatura)}
                      </strong>
                      <span className={styles.faturaRotulo}>{t("dashboard.faturaAtual")}</span>
                    </span>
                  )}
                  {contaVinculada && (
                    <span className={styles.fatura}>
                      <strong
                        className={styles.faturaValor}
                        style={
                          (contaVinculada.saldo ?? 0) < 0
                            ? { color: "var(--erro)" }
                            : undefined
                        }
                      >
                        {formatarReal(contaVinculada.saldo ?? 0)}
                      </strong>
                      <span className={styles.faturaRotulo}>
                        {t("dashboard.saldoConta", { conta: contaVinculada.apelido })}
                      </span>
                    </span>
                  )}
                </div>

                {temLimite && (
                  <div className={styles.limite}>
                    <div className={styles.limiteTopo}>
                      <span className={styles.limiteRotulo}>{t("dashboard.limiteUtilizado")}</span>
                      <span className={styles.limiteValor}>
                        {t("dashboard.limitePctValor", { pct, valor: formatarReal(limite) })}
                      </span>
                    </div>
                    <div
                      className={styles.barra}
                      role="progressbar"
                      aria-valuenow={pct}
                      aria-valuemin={0}
                      aria-valuemax={100}
                    >
                      <span
                        className={styles.barraPreenchida}
                        style={{
                          width: `${larguraBarra}%`,
                          background: estourou ? "var(--erro)" : cor,
                        }}
                      />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default MeusCartoes;

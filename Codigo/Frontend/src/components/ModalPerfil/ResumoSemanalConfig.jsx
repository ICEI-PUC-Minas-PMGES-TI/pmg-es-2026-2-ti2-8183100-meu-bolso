import { forwardRef, useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Mail, Eye, Send, CheckCircle2, Info } from "lucide-react";

import { resumoSemanalApi } from "../../service/Api";
import { USAR_API_GASTOS } from "../../service/modoDados";
import { formatarData, formatarMoeda } from "../../utils/Gastosutils";
import styles from "./ResumoSemanalConfig.module.css";

// O resumo reflete os gastos da API. Com localStorage, ele sairia vazio.
const SINCRONIZACAO_ATIVA = USAR_API_GASTOS;

function Previa({ resumo, t }) {
  const { orcamento } = resumo;
  return (
    <div className={styles.previa}>
      <p>
        <strong>{t("resumoSemanal.ultimos7Dias")}</strong>{" "}
        {t("resumoSemanal.resumoLancamentos", {
          valor: formatarMoeda(resumo.totalSemana),
          quantidade: resumo.quantidadeSemana,
        })}
      </p>

      <p>{t("resumoSemanal.categoriasQueMaisPesaram")}</p>
      {resumo.categorias.length === 0 ? (
        <p>{t("resumoSemanal.nenhumGastoSemana")}</p>
      ) : (
        <ul>
          {resumo.categorias.map((c) => (
            <li key={c.nome}>
              {c.nome}: {formatarMoeda(c.valor)}
            </li>
          ))}
        </ul>
      )}

      <p>
        <strong>{t("resumoSemanal.orcamentoDoMes")}</strong>{" "}
        {orcamento.limite > 0
          ? t("resumoSemanal.orcamentoDetalhe", {
              gasto: formatarMoeda(orcamento.gastoNoMes),
              limite: formatarMoeda(orcamento.limite),
              percentual: orcamento.percentual,
            })
          : t("resumoSemanal.orcamentoSemLimite")}
      </p>

      <p>{t("resumoSemanal.metas")}</p>
      {resumo.metas.length === 0 ? (
        <p>{t("resumoSemanal.nenhumaMeta")}</p>
      ) : (
        <ul>
          {resumo.metas.map((m) => (
            <li key={m.nome}>
              {t("resumoSemanal.metaDetalhe", {
                nome: m.nome,
                atual: formatarMoeda(m.valorAtual),
                alvo: formatarMoeda(m.valorAlvo),
                percentual: m.percentual,
              })}
            </li>
          ))}
        </ul>
      )}

      {resumo.reserva && (
        <>
          <p>{t("resumoSemanal.reservaEmergencia")}</p>
          <p>{resumo.reserva.mensagem}</p>
        </>
      )}

      <p>{t("resumoSemanal.contasAVencer")}</p>
      {resumo.contasAVencer.length === 0 ? (
        <p>{t("resumoSemanal.nenhumaContaAVencer")}</p>
      ) : (
        <ul>
          {resumo.contasAVencer.map((c) => (
            <li key={`${c.descricao}-${c.vencimento}`}>
              {t("resumoSemanal.contaDetalhe", {
                descricao: c.descricao,
                valor: formatarMoeda(c.valor),
                data: formatarData(c.vencimento),
              })}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

const ResumoSemanalConfig = forwardRef(function ResumoSemanalConfig(
  { destacado = false },
  ref,
) {
  const { t } = useTranslation();
  const [carregando, setCarregando] = useState(true);
  const [ativo, setAtivo] = useState(false);
  const [email, setEmail] = useState("");
  const [ultimoEnvio, setUltimoEnvio] = useState(null);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [previa, setPrevia] = useState(null);

  useEffect(() => {
    let ativoEfeito = true;
    resumoSemanalApi
      .obterPreferencia()
      .then((p) => {
        if (!ativoEfeito) return;
        setAtivo(p.ativo);
        setEmail(p.email ?? "");
        setUltimoEnvio(p.ultimoEnvio ?? null);
      })
      .catch((e) => {
        if (ativoEfeito) setErro(e.message || t("resumoSemanal.erroCarregar"));
      })
      .finally(() => {
        if (ativoEfeito) setCarregando(false);
      });
    return () => {
      ativoEfeito = false;
    };
  }, [t]);

  async function alternarEnvio() {
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      const p = await resumoSemanalApi.definirPreferencia(!ativo);
      setAtivo(p.ativo);
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function alternarPrevia() {
    if (previa) {
      setPrevia(null);
      return;
    }
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      setPrevia(await resumoSemanalApi.previa());
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  async function enviarAgora() {
    setErro("");
    setAviso("");
    setOcupado(true);
    try {
      const r = await resumoSemanalApi.enviarAgora();
      setAviso(r.mensagem);
      setUltimoEnvio(new Date().toISOString().slice(0, 10));
    } catch (e) {
      setErro(e.message);
    } finally {
      setOcupado(false);
    }
  }

  return (
    <section
      ref={ref}
      className={`${styles.cartao} ${destacado ? styles.cartaoDestacado : ""}`}
    >
      <div className={styles.cartaoCabecalho}>
        <span className={styles.cartaoIcone}>
          <Mail size={18} aria-hidden="true" />
        </span>
        <div>
          <h3 className={styles.cartaoTitulo}>{t("resumoSemanal.titulo")}</h3>
          <p className={styles.cartaoDescricao}>{t("resumoSemanal.descricao")}</p>
        </div>
      </div>

      {carregando ? (
        <div className={styles.esqueleto} aria-busy="true" />
      ) : (
        <div className={styles.cartaoCorpo}>
          {/* Linha do switch: estado + controle */}
          <div className={styles.switchLinha}>
            <div className={styles.switchInfo}>
              <span
                className={`${styles.badge} ${ativo ? styles.badgeAtivo : styles.badgeInativo}`}
              >
                {ativo ? t("resumoSemanal.ativado") : t("resumoSemanal.desativado")}
              </span>
              <span className={styles.switchTexto}>
                {ativo
                  ? t("resumoSemanal.proximoEnvio", { email: email ? ` · ${email}` : "" })
                  : t("resumoSemanal.naoRecebendo")}
              </span>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={ativo}
              aria-label={t("resumoSemanal.receberResumo")}
              className={`${styles.switch} ${ativo ? styles.switchOn : ""}`}
              onClick={alternarEnvio}
              disabled={ocupado}
            >
              <span className={styles.switchBolinha} />
            </button>
          </div>

          {ultimoEnvio && (
            <p className={styles.ultimoEnvio}>
              {t("resumoSemanal.ultimoEnvioEm", { data: formatarData(ultimoEnvio) })}
            </p>
          )}

          {!SINCRONIZACAO_ATIVA && (
            <p className={styles.aviso}>
              <Info size={15} aria-hidden="true" />
              <span>{t("resumoSemanal.semSincronizacao")}</span>
            </p>
          )}

          <div className={styles.acoes}>
            <button
              type="button"
              className={styles.botaoSecundario}
              onClick={alternarPrevia}
              disabled={ocupado}
            >
              <Eye size={15} aria-hidden="true" />
              {previa ? t("resumoSemanal.ocultarPrevia") : t("resumoSemanal.verPrevia")}
            </button>
            <button
              type="button"
              className={styles.botaoSecundario}
              onClick={enviarAgora}
              disabled={ocupado}
            >
              <Send size={15} aria-hidden="true" />
              {t("resumoSemanal.enviarAgora")}
            </button>
          </div>

          {erro && (
            <p className={styles.erro} role="alert">
              {erro}
            </p>
          )}
          {aviso && (
            <p className={styles.sucesso}>
              <CheckCircle2 size={15} aria-hidden="true" />
              {aviso}
            </p>
          )}
          {previa && <Previa resumo={previa} t={t} />}
        </div>
      )}
    </section>
  );
});

export default ResumoSemanalConfig;

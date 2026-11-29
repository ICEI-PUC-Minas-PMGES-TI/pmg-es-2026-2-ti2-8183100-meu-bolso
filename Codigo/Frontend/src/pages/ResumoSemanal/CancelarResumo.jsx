import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useTranslation } from "react-i18next";
import logoBranca from "/images/Logo_meu_bolso_branca.png";

import { resumoSemanalApi } from "../../service/Api";
import LanguageSwitcher from "../../components/LanguageSwitcher/LanguageSwitcher";
import styles from "../Login/Login.module.css";

/**
 * Página aberta pelo link do e-mail do resumo semanal. Não exige login.
 * O cancelamento só acontece quando a pessoa clica no botão (e não ao abrir
 * a página), para que robôs de segurança de e-mail não cancelem sozinhos.
 *
 * Reaproveita o layout em duas colunas das telas de login (painel de marca
 * à esquerda, card à direita), assim a página parece parte do mesmo produto.
 */
export default function CancelarResumo() {
  const { t } = useTranslation();

  const [params] = useSearchParams();
  const token = params.get("token") ?? "";

  const [enviando, setEnviando] = useState(false);
  const [concluido, setConcluido] = useState(false);
  const [mensagem, setMensagem] = useState("");
  const [erroApi, setErroApi] = useState("");
  // Sem token o link é inválido; calculado a cada render para seguir o idioma.
  const erro = token ? erroApi : t("resumoCancelar.linkInvalido");

  async function confirmar() {
    setErroApi("");
    setEnviando(true);
    try {
      const r = await resumoSemanalApi.cancelar(token);
      setMensagem(r.mensagem);
      setConcluido(true);
    } catch (e) {
      setErroApi(e.message || t("resumoCancelar.linkInvalido"));
    } finally {
      setEnviando(false);
    }
  }

  // Sem token (ou depois de um erro de link) não há o que confirmar.
  const podeConfirmar = !concluido && Boolean(token) && !erro;

  return (
    <div className={styles["login-page"]}>
      <div className={styles["login-split"]}>
        {/* PAINEL ESQUERDO (MARCA) */}
        <aside className={styles["login-marketing"]}>
          <div className={styles["login-marketing-topo"]}>
            <img
              src={logoBranca}
              alt={t("login.marca")}
              className={styles["login-marketing-logo"]}
            />
          </div>

          <div className={styles["login-marketing-centro"]}>
            <h2 className={styles["login-marketing-titulo"]}>
              {t("resumoCancelar.marketingTitulo")}
            </h2>
            <p className={styles["login-marketing-descricao"]}>
              {t("resumoCancelar.marketingDescricao")}
            </p>
          </div>

          <p className={styles["login-marketing-rodape"]}>
            {t("resumoCancelar.marketingRodape")}
          </p>
        </aside>

        {/* PAINEL DIREITO (CARD) */}
        <div className={styles["login-container"]}>
          <div className={styles["login-idioma"]}>
            <LanguageSwitcher />
          </div>

          <div className={styles["login-header"]}>
            <h1>
              {concluido
                ? t("resumoCancelar.tituloConcluido")
                : t("resumoCancelar.titulo")}
            </h1>
            <p>
              {concluido
                ? t("resumoCancelar.subtituloConcluido")
                : t("resumoCancelar.subtitulo")}
            </p>
          </div>

          <div className={styles["login-form"]}>
            {concluido && mensagem && (
              <p className={styles["login-sucesso"]}>{mensagem}</p>
            )}

            {erro && (
              <p className={styles["login-error"]} role="alert">
                {erro}
              </p>
            )}

            {podeConfirmar && (
              <button
                type="button"
                className={styles["login-button"]}
                onClick={confirmar}
                disabled={enviando}
              >
                {enviando
                  ? t("resumoCancelar.cancelando")
                  : t("resumoCancelar.confirmar")}
              </button>
            )}
          </div>

          <div className={styles["login-register"]}>
            {concluido
              ? t("resumoCancelar.mudouDeIdeia")
              : t("resumoCancelar.naoQuerCancelar")}{" "}
            <Link to="/">{t("resumoCancelar.voltarLogin")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
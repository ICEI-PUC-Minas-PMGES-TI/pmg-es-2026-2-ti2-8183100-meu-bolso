import { useState } from "react";
import { useTranslation } from "react-i18next";
import logoBranca from "/images/Logo_meu_bolso_branca.png";
import styles from "./Login.module.css";
import { Link } from "react-router-dom";
import { esqueciSenha } from "../../service/Api";
import LanguageSwitcher from "../../components/LanguageSwitcher/LanguageSwitcher";

function EsqueciSenha() {
  const { t } = useTranslation();

  const [email, setEmail] = useState("");
  const [erro, setErro] = useState("");
  const [enviado, setEnviado] = useState(false);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      await esqueciSenha(email.trim());
      setEnviado(true);
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className={styles["login-page"]}>
      <div className={styles["login-split"]}>
        {/* PAINEL ESQUERDO (APRESENTAÇÃO) */}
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
              {t("esqueciSenha.marketingTitulo")}
            </h2>
            <p className={styles["login-marketing-descricao"]}>
              {t("esqueciSenha.marketingDescricao")}
            </p>
          </div>

          <p className={styles["login-marketing-rodape"]}>
            {t("esqueciSenha.marketingRodape")}
          </p>
        </aside>

        {/* PAINEL DIREITO (FORMULÁRIO) */}
        <div className={styles["login-container"]}>
          <div className={styles["login-idioma"]}>
            <LanguageSwitcher />
          </div>

          <div className={styles["login-header"]}>
            <h1>{t("esqueciSenha.titulo")}</h1>
            <p>{t("esqueciSenha.subtitulo")}</p>
          </div>

          {enviado ? (
            <div className={styles["login-form"]}>
              <p className={styles["login-sucesso"]}>
                {t("esqueciSenha.enviado")}
              </p>
            </div>
          ) : (
            <form className={styles["login-form"]} onSubmit={handleSubmit}>
              <div className={styles["input-group"]}>
                <label htmlFor="email">{t("login.email")}</label>

                <input
                  id="email"
                  type="email"
                  placeholder={t("login.emailPlaceholder")}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />
              </div>

              {erro && <p className={styles["login-error"]}>{erro}</p>}

              <button
                className={styles["login-button"]}
                type="submit"
                disabled={carregando}
              >
                {carregando
                  ? t("esqueciSenha.enviando")
                  : t("esqueciSenha.enviar")}
              </button>
            </form>
          )}

          <div className={styles["login-register"]}>
            {t("esqueciSenha.lembrou")}{" "}
            <Link to="/">{t("esqueciSenha.entrar")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default EsqueciSenha;
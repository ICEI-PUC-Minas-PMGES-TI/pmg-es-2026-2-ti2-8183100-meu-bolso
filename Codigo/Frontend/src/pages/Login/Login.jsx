import { useState } from "react";
import { useTranslation } from "react-i18next";
import logoBranca from "/images/Logo_meu_bolso_branca.png";
import styles from "./Login.module.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { entrar } from "../../service/Api";
import LanguageSwitcher from "../../components/LanguageSwitcher/LanguageSwitcher";

function Login() {
  const { t } = useTranslation();

  const navigate = useNavigate();
  const location = useLocation();

  // Dados digitados pelo usuário
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [erro, setErro] = useState("");
  const [carregando, setCarregando] = useState(false);

  // Mensagem enviada pela tela de cadastro ("Cadastro realizado!...")
  const sucesso = location.state?.mensagemChave
    ? t(location.state.mensagemChave)
    : location.state?.mensagem;

  async function handleSubmit(event) {
    event.preventDefault();
    setErro("");
    setCarregando(true);

    try {
      await entrar(email.trim(), senha);
      navigate("/dashboard");
    } catch (e) {
      setErro(e.message);
    } finally {
      setCarregando(false);
    }
  }

  return (
    <div className={styles["login-page"]}>
      <div className={styles["login-split"]}>
        {/* PAINEL ESQUERDO (MARKETING) */}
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
              {t("login.marketingTitulo")}
            </h2>
            <p className={styles["login-marketing-descricao"]}>
              {t("login.marketingDescricao")}
            </p>
          </div>

          <ul className={styles["login-marketing-lista"]}>
            <li>{t("login.beneficio1")}</li>
            <li>{t("login.beneficio2")}</li>
            <li>{t("login.beneficio3")}</li>
          </ul>
        </aside>

        {/* PAINEL DIREITO (FORMULÁRIO) */}
        <div className={styles["login-container"]}>
          <div className={styles["login-idioma"]}>
            <LanguageSwitcher />
          </div>

          <div className={styles["login-header"]}>
            <h1>{t("login.titulo")}</h1>
            <p>{t("login.subtitulo")}</p>
          </div>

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

            <div className={styles["input-group"]}>
              <label htmlFor="senha">{t("login.senha")}</label>

              <input
                id="senha"
                type="password"
                placeholder={t("login.senhaPlaceholder")}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>

            <div className={styles["login-options"]}>
              <a href="/esqueci-senha" className={styles["esqueceu-senha"]}>
                {t("login.esqueciSenha")}
              </a>
            </div>

            {sucesso && !erro && (
              <p className={styles["login-sucesso"]}>{sucesso}</p>
            )}

            {erro && <p className={styles["login-error"]}>{erro}</p>}

            <button
              className={styles["login-button"]}
              type="submit"
              disabled={carregando}
            >
              {carregando ? t("login.entrando") : t("login.entrar")}
            </button>
          </form>

          <div className={styles["login-register"]}>
            {t("login.semConta")} <Link to="/cadastro">{t("login.criarConta")}</Link>
          </div>

          <p className={styles["login-lgpd"]}>{t("login.lgpd")}</p>
        </div>
      </div>
    </div>
  );
}

export default Login;
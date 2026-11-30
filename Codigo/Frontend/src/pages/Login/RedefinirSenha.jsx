import { useState } from "react";
import { useTranslation } from "react-i18next";
import logoBranca from "/images/Logo_meu_bolso_branca.png";
import styles from "./Login.module.css";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { redefinirSenha } from "../../service/Api";
import LanguageSwitcher from "../../components/LanguageSwitcher/LanguageSwitcher";

function RedefinirSenha() {
  const { t } = useTranslation();

  const navigate = useNavigate();

  // O token chega pelo link do e-mail: /redefinir-senha?token=...
  const [params] = useSearchParams();
  const token = params.get("token");

  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
  const [linkInvalido, setLinkInvalido] = useState(!token);
  const [carregando, setCarregando] = useState(false);

  async function handleSubmit(event) {
    event.preventDefault();
    setErro("");

    // Validações feitas antes de chamar o back (o back também valida)
    if (senha.length < 8) {
      setErro(t("cadastro.senhaCurta"));
      return;
    }
    if (senha !== confirmarSenha) {
      setErro(t("cadastro.senhasDiferentes"));
      return;
    }

    setCarregando(true);
    try {
      await redefinirSenha(token, senha);
      navigate("/", {
        state: {
          mensagemChave: "login.senhaRedefinida",
        },
      });
    } catch (e) {
      if (e.status === 400) {
        // Token inválido, expirado ou já usado
        setLinkInvalido(true);
      } else {
        setErro(e.message);
      }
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
              {t("redefinirSenha.marketingTitulo")}
            </h2>
            <p className={styles["login-marketing-descricao"]}>
              {t("redefinirSenha.marketingDescricao")}
            </p>
          </div>

          <p className={styles["login-marketing-rodape"]}>
            {t("redefinirSenha.marketingRodape")}
          </p>
        </aside>

        {/* PAINEL DIREITO (FORMULÁRIO) */}
        <div className={styles["login-container"]}>
          <div className={styles["login-idioma"]}>
            <LanguageSwitcher />
          </div>

          <div className={styles["login-header"]}>
            <h1>{t("redefinirSenha.titulo")}</h1>
            <p>{t("redefinirSenha.subtitulo")}</p>
          </div>

          {linkInvalido ? (
            <div className={styles["login-form"]}>
              <p className={styles["login-error"]}>
                {t("redefinirSenha.linkInvalido")}
              </p>
              <button
                className={styles["login-button"]}
                type="button"
                onClick={() => navigate("/esqueci-senha")}
              >
                {t("redefinirSenha.pedirNovoLink")}
              </button>
            </div>
          ) : (
            <form className={styles["login-form"]} onSubmit={handleSubmit}>
              <div className={styles["input-group"]}>
                <label htmlFor="senha">{t("redefinirSenha.novaSenha")}</label>
                <input
                  id="senha"
                  type="password"
                  placeholder={t("redefinirSenha.novaSenhaPlaceholder")}
                  value={senha}
                  onChange={(e) => setSenha(e.target.value)}
                  required
                />
              </div>

              <div className={styles["input-group"]}>
                <label htmlFor="confirmarSenha">
                  {t("redefinirSenha.confirmarNovaSenha")}
                </label>
                <input
                  id="confirmarSenha"
                  type="password"
                  placeholder={t("redefinirSenha.confirmarPlaceholder")}
                  value={confirmarSenha}
                  onChange={(e) => setConfirmarSenha(e.target.value)}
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
                  ? t("redefinirSenha.salvando")
                  : t("redefinirSenha.redefinir")}
              </button>
            </form>
          )}

          <div className={styles["login-register"]}>
            {t("redefinirSenha.voltarParaOLogin")}{" "}
            <Link to="/">{t("redefinirSenha.login")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default RedefinirSenha;
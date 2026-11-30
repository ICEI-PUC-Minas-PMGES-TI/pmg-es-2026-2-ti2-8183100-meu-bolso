import { useState } from "react";
import { useTranslation } from "react-i18next";
import logoBranca from "/images/Logo_meu_bolso_branca.png";
import styles from "./Login.module.css";
import { Link, useNavigate } from "react-router-dom";
import { cadastrar } from "../../service/Api";
import LanguageSwitcher from "../../components/LanguageSwitcher/LanguageSwitcher";

function Cadastro() {
  const { t } = useTranslation();

  const navigate = useNavigate();

  const [nome, setNome] = useState("");
  const [email, setEmail] = useState("");
  const [telefone, setTelefone] = useState("");
  const [senha, setSenha] = useState("");
  const [confirmarSenha, setConfirmarSenha] = useState("");
  const [erro, setErro] = useState("");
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
      await cadastrar({
        nome: nome.trim(),
        email: email.trim(),
        telefone: telefone.trim(),
        senha,
      });
      // Cadastro ok: vai para o login com uma mensagem de sucesso
      navigate("/", {
        state: { mensagemChave: "login.cadastroRealizado" },
      });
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
              {t("cadastro.marketingTitulo")}
            </h2>
            <p className={styles["login-marketing-descricao"]}>
              {t("cadastro.marketingDescricao")}
            </p>
          </div>

          <p className={styles["login-marketing-rodape"]}>
            {t("cadastro.marketingRodape")}
          </p>
        </aside>

        {/* PAINEL DIREITO (FORMULÁRIO) */}
        <div className={styles["login-container"]}>
          <div className={styles["login-idioma"]}>
            <LanguageSwitcher />
          </div>

          <div className={styles["login-header"]}>
            <h1>{t("cadastro.titulo")}</h1>
            <p>{t("cadastro.subtitulo")}</p>
          </div>

          <form className={styles["login-form"]} onSubmit={handleSubmit}>
            <div className={styles["input-group"]}>
              <label htmlFor="nome">{t("cadastro.nome")}</label>
              <input
                id="nome"
                type="text"
                placeholder={t("cadastro.nomePlaceholder")}
                value={nome}
                onChange={(e) => setNome(e.target.value)}
                required
              />
            </div>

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
              <label htmlFor="telefone">{t("cadastro.telefone")}</label>
              <input
                id="telefone"
                type="text"
                placeholder="(00) 00000-0000"
                value={telefone}
                onChange={(e) => setTelefone(e.target.value)}
                required
              />
              <p className={styles["input-ajuda"]}>
                {t("cadastro.telefoneAjuda")}
              </p>
            </div>

            <div className={styles["input-group"]}>
              <label htmlFor="senha">{t("login.senha")}</label>
              <input
                id="senha"
                type="password"
                placeholder={t("cadastro.senhaPlaceholder")}
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                required
              />
            </div>

            <div className={styles["input-group"]}>
              <label htmlFor="confirmarSenha">{t("cadastro.confirmarSenha")}</label>
              <input
                id="confirmarSenha"
                type="password"
                placeholder={t("cadastro.confirmarSenhaPlaceholder")}
                value={confirmarSenha}
                onChange={(e) => setConfirmarSenha(e.target.value)}
                required
              />
            </div>

            <label className={styles["login-termos"]}>
              <input type="checkbox" required />
              <span>{t("cadastro.termos")}</span>
            </label>

            {erro && <p className={styles["login-error"]}>{erro}</p>}

            <button
              className={styles["login-button"]}
              type="submit"
              disabled={carregando}
            >
              {carregando ? t("cadastro.criandoConta") : t("cadastro.criarConta")}
            </button>
          </form>

          <div className={styles["login-register"]}>
            {t("cadastro.jaTemConta")} <Link to="/">{t("cadastro.entrar")}</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default Cadastro;
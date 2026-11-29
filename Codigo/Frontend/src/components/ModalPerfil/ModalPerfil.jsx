import { useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  X,
  Pencil,
  KeyRound,
  User,
  Mail,
  Phone,
  Check,
  ShieldCheck,
  Trash2,
  AlertCircle,
} from "lucide-react";

import {
  buscarPerfil,
  atualizarPerfil,
  atualizarFoto,
  trocarSenha,
  obterUsuario,
} from "../../service/Api";
import styles from "./ModalPerfil.module.css";
import ResumoSemanalConfig from "./ResumoSemanalConfig";
import AvatarUsuario from "../AvatarUsuario/AvatarUsuario";

/**
 * Modal de edição de perfil (sobrepõe a tela atual, sem mudar de rota).
 *
 * Edita nome, telefone e e-mail e, opcionalmente, troca a senha
 * (exige a senha atual). Ao salvar, persiste no back-end via Api.js,
 * que também atualiza o token/sessão local (o e-mail é a identidade
 * no JWT, então o back-end reemite o token).
 *
 * O avatar permite trocar a foto (upload com recorte/redimensionamento)
 * e removê-la; o estado é refletido na hora via onAtualizado.
 *
 * props:
 *  - aberto: boolean
 *  - onFechar: fecha o modal
 *  - onAtualizado: (perfil) => void — avisa o pai que o perfil mudou
 *  - focarResumo: abre já rolado e com destaque na seção "Resumo semanal
 *    por e-mail" (usado pelo atalho do menu do perfil)
 */
function ModalPerfil({ aberto, onFechar, onAtualizado, focarResumo = false }) {
  const { t } = useTranslation();
  const [form, setForm] = useState({
    nome: "",
    email: "",
    telefone: "",
    senhaAtual: "",
    novaSenha: "",
    confirmarSenha: "",
  });
  const [carregando, setCarregando] = useState(true);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState("");
  // Erro específico da troca de senha: exibido dentro do cartão de
  // segurança, junto dos campos, para o usuário ver sem rolar a tela.
  const [erroSenha, setErroSenha] = useState("");
  // Campos de senha ficam ocultos até o usuário clicar em "Alterar senha".
  const [mostrarSenha, setMostrarSenha] = useState(false);
  // Foto de perfil atual e estado de envio do upload.
  const [foto, setFoto] = useState(() => obterUsuario()?.foto ?? null);
  const [enviandoFoto, setEnviandoFoto] = useState(false);
  const inputFotoRef = useRef(null);
  // Seção do resumo semanal: o atalho do menu rola até ela e a destaca.
  const resumoRef = useRef(null);
  const [resumoDestacado, setResumoDestacado] = useState(false);

  // Busca o perfil completo (inclui telefone, que não está no localStorage).
  useEffect(() => {
    if (!aberto) return;
    let ativo = true;
    (async () => {
      setCarregando(true);
      setErro("");
      setErroSenha("");
      // Toda abertura começa limpa: senha recolhida e campos zerados.
      setMostrarSenha(false);
      try {
        const p = await buscarPerfil();
        if (ativo) {
          setForm({
            nome: p.nome ?? "",
            email: p.email ?? "",
            telefone: p.telefone ?? "",
            senhaAtual: "",
            novaSenha: "",
            confirmarSenha: "",
          });
          setFoto(p.foto ?? null);
        }
      } catch (e) {
        if (ativo) setErro(e.message || t("perfil.erroCarregar"));
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, [aberto, t]);

  // Quando o modal abre pelo atalho "Resumo por e-mail", rola até a seção e
  // aplica um realce breve para o usuário localizar o controle de imediato.
  useEffect(() => {
    if (!aberto || !focarResumo) {
      // Garante que o realce não fique "preso" ao reabrir sem foco. O reset
      // vai para um timeout para não chamar setState no corpo do efeito.
      const resetId = window.setTimeout(() => setResumoDestacado(false), 0);
      return () => window.clearTimeout(resetId);
    }
    const rolaId = window.setTimeout(() => {
      resumoRef.current?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
      setResumoDestacado(true);
    }, 120);
    const limpaId = window.setTimeout(() => setResumoDestacado(false), 2000);
    return () => {
      window.clearTimeout(rolaId);
      window.clearTimeout(limpaId);
    };
  }, [aberto, focarResumo]);

  if (!aberto) return null;

  function atualizar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setErro("");
    setErroSenha("");

    const nome = form.nome.trim();
    const email = form.email.trim();
    const telefone = form.telefone.trim();

    if (!nome) return setErro(t("perfil.informeNome"));
    if (!email) return setErro(t("perfil.informeEmail"));
    if (!telefone) return setErro(t("perfil.informeTelefone"));

    // A troca de senha só acontece se a seção estiver aberta e preenchida.
    const querTrocarSenha =
      mostrarSenha &&
      (form.senhaAtual || form.novaSenha || form.confirmarSenha);

    // Erros de senha vão para o cartão de segurança (erroSenha), junto
    // dos campos, em vez do rodapé do modal.
    if (querTrocarSenha) {
      if (!form.senhaAtual) return setErroSenha(t("perfil.informeSenhaAtual"));
      if (form.novaSenha.length < 8)
        return setErroSenha(t("perfil.senhaMinima"));
      if (form.novaSenha !== form.confirmarSenha)
        return setErroSenha(t("perfil.senhaNaoConfere"));
    }

    setSalvando(true);
    try {
      // 1) Dados básicos (também reemite o token se o e-mail mudou).
      const perfil = await atualizarPerfil({ nome, email, telefone });

      // 2) Senha, se solicitado.
      if (querTrocarSenha) {
        await trocarSenha({
          senhaAtual: form.senhaAtual,
          novaSenha: form.novaSenha,
        });
      }

      if (onAtualizado) onAtualizado(perfil);
      onFechar();
    } catch (e2) {
      const mensagem = e2.message || t("perfil.erroSalvar");
      // Se a falha veio da troca de senha, mostra no cartão de segurança.
      if (querTrocarSenha) setErroSenha(mensagem);
      else setErro(mensagem);
    } finally {
      setSalvando(false);
    }
  }

  // Recorta o quadrado central da imagem e redimensiona para 256x256,
  // exportando JPEG (qualidade 0.85). Devolve uma data URL.
  function processarImagem(file) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        try {
          const lado = Math.min(img.width, img.height);
          const sx = (img.width - lado) / 2;
          const sy = (img.height - lado) / 2;
          const canvas = document.createElement("canvas");
          canvas.width = 256;
          canvas.height = 256;
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, sx, sy, lado, lado, 0, 0, 256, 256);
          resolve(canvas.toDataURL("image/jpeg", 0.85));
        } catch (e) {
          reject(e);
        }
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        reject(new Error(t("perfil.naoLerImagem")));
      };
      img.src = url;
    });
  }

  async function aoEscolherFoto(ev) {
    const file = ev.target.files?.[0];
    ev.target.value = ""; // permite reescolher o mesmo arquivo
    if (!file) return;

    setErro("");
    if (!file.type.startsWith("image/")) {
      setErro(t("perfil.escolhaImagem"));
      return;
    }

    setEnviandoFoto(true);
    try {
      const dataUrl = await processarImagem(file);
      const resposta = await atualizarFoto(dataUrl);
      setFoto(resposta?.foto ?? null);
      if (onAtualizado) onAtualizado();
    } catch (e) {
      setErro(e.message || t("perfil.erroFotoAtualizar"));
    } finally {
      setEnviandoFoto(false);
    }
  }

  async function removerFoto() {
    setErro("");
    setEnviandoFoto(true);
    try {
      await atualizarFoto(null);
      setFoto(null);
      if (onAtualizado) onAtualizado();
    } catch (e) {
      setErro(e.message || t("perfil.erroFotoRemover"));
    } finally {
      setEnviandoFoto(false);
    }
  }

  const nomeExibido = form.nome?.trim() || t("perfil.seuPerfil");

  return (
    <div className={styles.overlay} onClick={onFechar}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={t("perfil.titulo")}
        onClick={(ev) => ev.stopPropagation()}
      >
        {/* Cabeçalho com avatar e identidade do usuário */}
        <header className={styles.cabecalho}>
          <div className={styles.cabecalhoIdentidade}>
            {/* Avatar: clique abre o seletor de arquivo e envia a nova foto. */}
            <div className={styles.avatarArea}>
              <button
                type="button"
                className={styles.avatarBotao}
                title={t("perfil.alterarFoto")}
                aria-label={t("perfil.alterarFoto")}
                onClick={() => inputFotoRef.current?.click()}
                disabled={enviandoFoto}
              >
                <AvatarUsuario
                  foto={foto}
                  nome={form.nome}
                  tamanho={72}
                  className={styles.avatarImg}
                />
                <span className={styles.avatarOverlay}>
                  <Pencil size={18} aria-hidden="true" />
                </span>
              </button>
              <input
                ref={inputFotoRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                hidden
                onChange={aoEscolherFoto}
              />
            </div>

            <div className={styles.cabecalhoTexto}>
              <h2>{t("perfil.titulo")}</h2>
              <p className={styles.cabecalhoNome}>{nomeExibido}</p>
              <div className={styles.fotoAcoes}>
                <button
                  type="button"
                  className={styles.fotoLink}
                  onClick={() => inputFotoRef.current?.click()}
                  disabled={enviandoFoto}
                >
                  {enviandoFoto ? t("perfil.enviando") : t("perfil.alterarFoto")}
                </button>
                {foto && !enviandoFoto && (
                  <button
                    type="button"
                    className={styles.fotoLinkRemover}
                    onClick={removerFoto}
                  >
                    <Trash2 size={13} aria-hidden="true" />
                    {t("perfil.remover")}
                  </button>
                )}
              </div>
            </div>
          </div>

          <button
            className={styles.botaoFechar}
            type="button"
            onClick={onFechar}
            aria-label={t("comum.fechar")}
          >
            <X size={20} />
          </button>
        </header>

        <form className={styles.form} onSubmit={handleSubmit} id="form-perfil">
          <div className={styles.corpo}>
            {/* ===== Informações pessoais ===== */}
            <section className={styles.cartao}>
              <div className={styles.cartaoCabecalho}>
                <span className={styles.cartaoIcone}>
                  <User size={18} aria-hidden="true" />
                </span>
                <div>
                  <h3 className={styles.cartaoTitulo}>{t("perfil.informacoesPessoais")}</h3>
                  <p className={styles.cartaoDescricao}>
                    {t("perfil.informacoesDescricao")}
                  </p>
                </div>
              </div>

              <div className={styles.cartaoCorpo}>
                <div className={styles.campo}>
                  <label htmlFor="perfil-nome">{t("perfil.nomeCompleto")}</label>
                  <div className={styles.inputIcone}>
                    <User size={16} aria-hidden="true" />
                    <input
                      id="perfil-nome"
                      type="text"
                      placeholder={t("perfil.nomePlaceholder")}
                      value={form.nome}
                      onChange={(ev) => atualizar("nome", ev.target.value)}
                      disabled={carregando}
                    />
                  </div>
                </div>

                <div className={styles.linha}>
                  <div className={styles.campo}>
                    <label htmlFor="perfil-email">{t("perfil.email")}</label>
                    <div className={styles.inputIcone}>
                      <Mail size={16} aria-hidden="true" />
                      <input
                        id="perfil-email"
                        type="email"
                        placeholder={t("perfil.emailPlaceholder")}
                        value={form.email}
                        onChange={(ev) => atualizar("email", ev.target.value)}
                        disabled={carregando}
                      />
                    </div>
                  </div>

                  <div className={styles.campo}>
                    <label htmlFor="perfil-telefone">{t("perfil.telefone")}</label>
                    <div className={styles.inputIcone}>
                      <Phone size={16} aria-hidden="true" />
                      <input
                        id="perfil-telefone"
                        type="tel"
                        placeholder={t("perfil.telefonePlaceholder")}
                        value={form.telefone}
                        onChange={(ev) => atualizar("telefone", ev.target.value)}
                        disabled={carregando}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </section>

            {/* ===== Segurança e senha ===== */}
            <section className={styles.cartao}>
              <div className={styles.cartaoCabecalho}>
                <span className={styles.cartaoIcone}>
                  <ShieldCheck size={18} aria-hidden="true" />
                </span>
                <div>
                  <h3 className={styles.cartaoTitulo}>{t("perfil.segurancaTitulo")}</h3>
                  <p className={styles.cartaoDescricao}>
                    {t("perfil.segurancaDescricao")}
                  </p>
                </div>
              </div>

              <div className={styles.cartaoCorpo}>
                {!mostrarSenha ? (
                  <button
                    type="button"
                    className={styles.btnAlterarSenha}
                    onClick={() => setMostrarSenha(true)}
                    disabled={carregando}
                  >
                    <KeyRound size={16} aria-hidden="true" />
                    {t("perfil.alterarSenha")}
                  </button>
                ) : (
                  <div className={styles.senhaCampos}>
                    <p className={styles.dica}>{t("perfil.senhaDica")}</p>

                    <div className={styles.campo}>
                      <label htmlFor="perfil-senha-atual">{t("perfil.senhaAtual")}</label>
                      <div className={styles.inputIcone}>
                        <KeyRound size={16} aria-hidden="true" />
                        <input
                          id="perfil-senha-atual"
                          type="password"
                          autoComplete="current-password"
                          value={form.senhaAtual}
                          onChange={(ev) =>
                            atualizar("senhaAtual", ev.target.value)
                          }
                        />
                      </div>
                    </div>

                    <div className={styles.linha}>
                      <div className={styles.campo}>
                        <label htmlFor="perfil-nova-senha">{t("perfil.novaSenha")}</label>
                        <div className={styles.inputIcone}>
                          <KeyRound size={16} aria-hidden="true" />
                          <input
                            id="perfil-nova-senha"
                            type="password"
                            autoComplete="new-password"
                            value={form.novaSenha}
                            onChange={(ev) =>
                              atualizar("novaSenha", ev.target.value)
                            }
                          />
                        </div>
                      </div>

                      <div className={styles.campo}>
                        <label htmlFor="perfil-confirmar-senha">
                          {t("perfil.confirmarNovaSenha")}
                        </label>
                        <div className={styles.inputIcone}>
                          <KeyRound size={16} aria-hidden="true" />
                          <input
                            id="perfil-confirmar-senha"
                            type="password"
                            autoComplete="new-password"
                            value={form.confirmarSenha}
                            onChange={(ev) =>
                              atualizar("confirmarSenha", ev.target.value)
                            }
                          />
                        </div>
                      </div>
                    </div>

                    {erroSenha && (
                      <p className={styles.erro} role="alert">
                        <AlertCircle size={16} aria-hidden="true" />
                        {erroSenha}
                      </p>
                    )}

                    <button
                      type="button"
                      className={styles.btnCancelarSenha}
                      onClick={() => {
                        setMostrarSenha(false);
                        setErroSenha("");
                        atualizar("senhaAtual", "");
                        atualizar("novaSenha", "");
                        atualizar("confirmarSenha", "");
                      }}
                    >
                      {t("perfil.cancelarAlteracaoSenha")}
                    </button>
                  </div>
                )}
              </div>
            </section>

            {/* ===== Resumo semanal por e-mail ===== */}
            <ResumoSemanalConfig ref={resumoRef} destacado={resumoDestacado} />

            {erro && (
              <p className={styles.erro} role="alert">
                <AlertCircle size={16} aria-hidden="true" />
                {erro}
              </p>
            )}
          </div>

          {/* Rodapé fixo com as ações principais */}
          <div className={styles.rodape}>
            <button
              type="button"
              className={styles.btnVoltar}
              onClick={onFechar}
              disabled={salvando}
            >
              {t("comum.cancelar")}
            </button>
            <button
              type="submit"
              className={styles.btnSalvar}
              disabled={carregando || salvando}
            >
              <Check size={18} aria-hidden="true" />
              {salvando ? t("comum.salvando") : t("perfil.salvarAlteracoes")}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ModalPerfil;

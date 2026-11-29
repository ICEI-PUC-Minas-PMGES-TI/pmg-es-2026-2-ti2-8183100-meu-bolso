import { useEffect, useRef, useState } from "react";
import { NavLink, useNavigate, useLocation } from "react-router-dom";
import { ChevronDown, UserPen, LogOut, Menu, X, Moon, Sun, Tags, Mail, Trees } from "lucide-react";
import logo from "/images/Logo_meu_bolso_clean.png";
import styles from "./Header.module.css";
import { obterUsuario, sair } from "../../service/Api";
import ModalPerfil from "../ModalPerfil/ModalPerfil";
import AvatarUsuario from "../AvatarUsuario/AvatarUsuario";
import useTema from "../../hooks/useTema";

// Itens de navegação do topo.
// Apenas "Visão geral" (/dashboard) existe hoje; os demais ficam como
// itens visuais ate as paginas serem criadas.
const navItems = [
  { nome: "Visão geral", caminho: "/dashboard" },
  { nome: "Movimentações", caminho: "/movimentacoes" },
  { nome: "Carteiras", caminho: "/carteiras" },
  { nome: "Metas", caminho: "/metas" },
  { nome: "Simulador", caminho: "/simulador" },
  { nome: "Assistente IA", caminho: "/assistente" },
  { nome: "WhatsApp", caminho: "/whatsapp" },
];

function Header() {
  const navigate = useNavigate();
  const location = useLocation();

  // Dados do usuário logado. Mantidos em estado para refletir edições de
  // perfil na hora (o Header lê do localStorage, que muda ao salvar).
  const [usuario, setUsuario] = useState(() => obterUsuario());
  const nomeExibido = usuario?.nome || usuario?.email || "Usuário";

  // Controle do menu suspenso do perfil.
  // `menuAberto` monta o menu; `menuFechando` roda a animação de saída
  // antes de desmontar, para abrir e fechar de forma suave.
  const [menuAberto, setMenuAberto] = useState(false);
  const [menuFechando, setMenuFechando] = useState(false);
  const perfilRef = useRef(null);

  // Fecha o menu com animação: marca como "fechando", espera a transição
  // e só então desmonta.
  function fecharMenu() {
    setMenuFechando(true);
    window.setTimeout(() => {
      setMenuAberto(false);
      setMenuFechando(false);
    }, 150);
  }

  function alternarMenu() {
    if (menuAberto) {
      fecharMenu();
    } else {
      setMenuAberto(true);
    }
  }

  // Controle do menu de navegação (dropdown no mobile).
  const [navAberta, setNavAberta] = useState(false);
  const navRef = useRef(null);

  // Controle do modal de editar perfil. `perfilFocarResumo` faz o modal abrir
  // já rolado na seção do resumo semanal (atalho "Resumo por e-mail").
  const [perfilAberto, setPerfilAberto] = useState(false);
  const [perfilFocarResumo, setPerfilFocarResumo] = useState(false);

  // Tema claro/escuro (salvo no localStorage).
  const { tema, alternarTema } = useTema();
  const temaEscuro = tema === "escuro";

  // Fecha o menu do perfil ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!menuAberto) return;

    function aoClicarFora(e) {
      if (perfilRef.current && !perfilRef.current.contains(e.target)) {
        fecharMenu();
      }
    }
    function aoTeclar(e) {
      if (e.key === "Escape") fecharMenu();
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [menuAberto]);

  // Fecha o menu de navegação (mobile) ao clicar fora ou apertar Esc.
  useEffect(() => {
    if (!navAberta) return;

    function aoClicarFora(e) {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setNavAberta(false);
      }
    }
    function aoTeclar(e) {
      if (e.key === "Escape") setNavAberta(false);
    }

    document.addEventListener("mousedown", aoClicarFora);
    document.addEventListener("keydown", aoTeclar);
    return () => {
      document.removeEventListener("mousedown", aoClicarFora);
      document.removeEventListener("keydown", aoTeclar);
    };
  }, [navAberta]);

  // Ao trocar de rota, garante que o menu de navegação feche. Compara com a
  // rota anterior durante a renderização (padrão recomendado pelo React para
  // "ajustar estado quando uma prop muda"), em vez de um efeito.
  const [rotaAnterior, setRotaAnterior] = useState(location.pathname);
  if (rotaAnterior !== location.pathname) {
    setRotaAnterior(location.pathname);
    setNavAberta(false);
  }

  function handleSair() {
    sair(); // apaga o token e os dados do usuário
    navigate("/");
  }

  function handleEditarPerfil() {
    setMenuAberto(false);
    setMenuFechando(false);
    setPerfilFocarResumo(false);
    setPerfilAberto(true);
  }

  function handleResumoEmail() {
    setMenuAberto(false);
    setMenuFechando(false);
    setPerfilFocarResumo(true);
    setPerfilAberto(true);
  }

  function handleCategorias() {
    setMenuAberto(false);
    setMenuFechando(false);
    navigate("/categorias");
  }

  function handlePomar() {
    setMenuAberto(false);
    setMenuFechando(false);
    navigate("/pomar");
  }

  return (
    <header className={styles.header}>
      {/* Esquerda: marca (pílula) */}
      <div className={styles.marca}>
        <span className={styles.logoCirculo}>
          <img src={logo} alt="" className={styles.logo} />
        </span>
        <span className={styles.marcaTexto}>Meu Bolso</span>
      </div>

      {/* Centro: navegação. Em telas largas é uma pílula com os links;
          no mobile vira um botão que abre um dropdown com os mesmos links. */}
      <div className={styles.navArea} ref={navRef}>
        <button
          type="button"
          className={styles.navToggle}
          onClick={() => setNavAberta((v) => !v)}
          aria-haspopup="menu"
          aria-expanded={navAberta}
          aria-label={navAberta ? "Fechar navegação" : "Abrir navegação"}
        >
          {navAberta ? (
            <X size={20} aria-hidden="true" />
          ) : (
            <Menu size={20} aria-hidden="true" />
          )}
          <span className={styles.navToggleTexto}>Menu</span>
        </button>

        <nav
          className={`${styles.nav} ${navAberta ? styles.navAberta : ""}`}
          aria-label="Navegação principal"
        >
          {navItems.map((item) =>
            item.futuro ? (
              <span
                key={item.nome}
                className={`${styles.navLink} ${styles.navLinkFuturo}`}
                aria-disabled="true"
                title="Em breve"
              >
                {item.nome}
              </span>
            ) : (
              <NavLink
                key={item.nome}
                to={item.caminho}
                onClick={() => setNavAberta(false)}
                className={({ isActive }) =>
                  `${styles.navLink} ${isActive ? styles.navLinkAtivo : ""}`
                }
              >
                {item.nome}
              </NavLink>
            ),
          )}
        </nav>
      </div>

      {/* Direita: botão de tema + usuário (pílula que abre um menu) */}
      <div className={styles.acoes}>
        <button
          type="button"
          className={styles.temaBotao}
          onClick={alternarTema}
          aria-label={temaEscuro ? "Ativar tema claro" : "Ativar tema escuro"}
          title={temaEscuro ? "Tema claro" : "Tema escuro"}
        >
          {temaEscuro ? (
            <Sun size={18} aria-hidden="true" />
          ) : (
            <Moon size={18} aria-hidden="true" />
          )}
        </button>

        <div className={styles.usuario} ref={perfilRef}>
          <button
            type="button"
            className={styles.usuarioBotao}
            onClick={alternarMenu}
            aria-haspopup="menu"
            aria-expanded={menuAberto}
            aria-label="Abrir menu do perfil"
          >
            <AvatarUsuario
              foto={usuario?.foto}
              nome={nomeExibido}
              tamanho={40}
              className={styles.avatar}
            />
            <span className={styles.usuarioNome}>{nomeExibido}</span>
            <ChevronDown
              size={16}
              className={`${styles.chevron} ${menuAberto ? styles.chevronAberto : ""}`}
              aria-hidden="true"
            />
          </button>

          {menuAberto && (
            <div
              className={`${styles.menu} ${menuFechando ? styles.menuFechando : ""}`}
              role="menu"
            >
              {/* Cabeçalho do menu: avatar + nome */}
              <div className={styles.menuTopo}>
                <AvatarUsuario
                  foto={usuario?.foto}
                  nome={nomeExibido}
                  tamanho={64}
                  className={styles.menuAvatar}
                />
                <strong className={styles.menuNome}>{nomeExibido}</strong>
                {usuario?.email ? (
                  <span className={styles.menuEmail}>{usuario.email}</span>
                ) : null}
              </div>

              <div className={styles.menuSeparador} />

              <button
                type="button"
                className={styles.menuItem}
                role="menuitem"
                onClick={handleEditarPerfil}
              >
                <UserPen size={18} aria-hidden="true" />
                Editar perfil
              </button>

              <button
                type="button"
                className={styles.menuItem}
                role="menuitem"
                onClick={handleCategorias}
              >
                <Tags size={18} aria-hidden="true" />
                Categorias
              </button>

              <button
                type="button"
                className={styles.menuItem}
                role="menuitem"
                onClick={handleResumoEmail}
              >
                <Mail size={18} aria-hidden="true" />
                Resumo por e-mail
              </button>

              <button
                type="button"
                className={styles.menuItem}
                role="menuitem"
                onClick={handlePomar}
              >
                <Trees size={18} aria-hidden="true" />
                Meu pomar
              </button>

              <button
                type="button"
                className={`${styles.menuItem} ${styles.menuItemPerigo}`}
                role="menuitem"
                onClick={handleSair}
              >
                <LogOut size={18} aria-hidden="true" />
                Sair
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Modal de edição de perfil (sobrepõe a tela atual) */}
      <ModalPerfil
        aberto={perfilAberto}
        focarResumo={perfilFocarResumo}
        onFechar={() => setPerfilAberto(false)}
        onAtualizado={() => setUsuario(obterUsuario())}
      />
    </header>
  );
}

export default Header;

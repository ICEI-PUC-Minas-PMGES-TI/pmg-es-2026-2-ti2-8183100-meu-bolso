/**
 * English translations (en-US).
 *
 * Nested keys by section/page. Keeps EXACTLY the same keys as pt.js (the
 * i18n:check script enforces this). Conventions:
 *  - Variables: {{variable}}
 *  - Plural: key_one / key_other
 *  - Lists: arrays of string
 *  - <strong> allowed for use with <Trans>
 *  - API enums translated under "enum" (the API returns only the code)
 */
export default {
  meta: {
    descricao: "Meu Bolso: organize your expenses, income and financial goals.",
  },

  idioma: {
    titulo: "Language",
    grupo: "Select language",
    pt: "Portuguese",
    en: "English",
    trocarPara: "Switch to {{idioma}}",
  },

  comum: {
    salvar: "Save",
    cancelar: "Cancel",
    excluir: "Delete",
    editar: "Edit",
    adicionar: "Add",
    concluir: "Done",
    voltar: "Back",
    fechar: "Close",
    carregando: "Loading...",
    salvando: "Saving...",
    tentarNovamente: "Try again",
    sim: "Yes",
    nao: "No",
    opcional: "(optional)",
    itens_one: "{{count}} item",
    itens_other: "{{count}} items",
  },

  nav: {
    visaoGeral: "Overview",
    movimentacoes: "Transactions",
    categorias: "Categories",
    carteiras: "Wallets",
    metas: "Goals",
    pomar: "Orchard",
    simulador: "Simulator",
    assistente: "AI Assistant",
    whatsapp: "WhatsApp",
  },

  header: {
    marca: "Meu Bolso",
    menu: "Menu",
    abrirNavegacao: "Open navigation",
    fecharNavegacao: "Close navigation",
    navegacaoPrincipal: "Main navigation",
    abrirMenuPerfil: "Open profile menu",
    editarPerfil: "Edit profile",
    resumoEmail: "Email summary",
    meuPomar: "My orchard",
    sair: "Sign out",
    temaClaro: "Light theme",
    temaEscuro: "Dark theme",
    usuarioPadrao: "User",
  },

  dashboard: {
    bomDia: "Good morning",
    boaTarde: "Good afternoon",
    boaNoite: "Good evening",
    usuarioPadrao: "user",
    subtitulo: "See where your money went and what you can still do this month.",
  },

  login: {
    titulo: "Sign in",
    subtitulo: "Access your account to continue.",
    email: "Email",
    senha: "Password",
    entrar: "Sign in",
    entrando: "Signing in...",
    esqueciSenha: "Forgot my password",
    semConta: "Don't have an account yet?",
    criarConta: "Create account",
    erroCredenciais: "Incorrect email or password.",
  },

  erros: {
    conexao: "Could not connect to the server. Please try again.",
    generico: "Something went wrong. Please try again.",
    validacao: "Check the information provided and try again.",
  },

  // Enums coming from the API (the API returns only the code; text lives here).
  enum: {
    prioridade: {
      alta: "High",
      media: "Medium",
      baixa: "Low",
    },
    tipoMeta: {
      objetivo: "Goal",
      reserva: "Reserve",
    },
    movimentacao: {
      deposito: "Deposit",
      retirada: "Withdrawal",
    },
    nivelReserva: {
      vazia: "Empty",
      critica: "Critical",
      atencao: "Warning",
      protegida: "Protected",
      sem_minimo: "No minimum",
    },
  },
};

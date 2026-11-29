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
    ordenacao: {
      "data:desc": "Date (newest)",
      "data:asc": "Date (oldest)",
      "valor:desc": "Amount (highest)",
      "valor:asc": "Amount (lowest)",
      "categoria:asc": "Category (A–Z)",
      "categoria:desc": "Category (Z–A)",
      "carteira:asc": "Wallet (A–Z)",
      "carteira:desc": "Wallet (Z–A)",
    },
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

  movimentacoes: {
    titulo: "Transactions",
    subtitulo: "Everything that came in and out in {{mes}}",
    mesAnterior: "Previous month",
    proximoMes: "Next month",
    selecionarMes: "Select month",
    tipoMovimentacao: "Transaction type",
    gasto: "Expense",
    receita: "Income",
    recorrentes: "Recurring",
    gastosRecorrentes: "Recurring expenses",
    receitasRecorrentes: "Recurring income",
    novaMovimentacao: "New transaction",
    erroCarregar: "Could not load transactions.",
    erroExcluir: "Could not delete the transaction.",
    categoriasPorTipo: "Categories by type",
    saidas: "Expenses",
    entradas: "Income",
    gerenciar: "Manage",
    confirmarExcluir: 'Delete "{{descricao}}"?',
    recorrenteGasto: "a recurring expense",
    recorrenteReceita: "a recurring income",
    confirmarRecorrenteSoEsteMes:
      '"{{descricao}}" is {{tipo}}.\n\nClick OK to remove the recurrence for THIS month only.\nClick Cancel to choose removing it from all months.',
    confirmarRecorrenteSempreGasto:
      'Remove the recurrence of "{{descricao}}" FOREVER?\n\nFuture months will no longer be posted. Expenses already posted stay in the list.',
    confirmarRecorrenteSempreReceita:
      'Remove the recurrence of "{{descricao}}" FOREVER?\n\nFuture months will no longer be posted. Income already posted stays in the list.',

    // Summary (income, expenses and balance cards)
    resumoMes: "Month summary",
    saldoMes: "Month balance",
    quantidade: "Count",
    maior: "Largest",
    mediaPorDia: "Daily average",
    emMedia: "{{valor}} on average",
    nosDiasAteHoje_one: "in {{count}} day so far",
    nosDiasAteHoje_other: "in the {{count}} days so far",
    emDias_one: "in {{count}} day",
    emDias_other: "in {{count}} days",
    qtdReceitas_one: "{{count}} income",
    qtdReceitas_other: "{{count}} incomes",
    qtdGastos_one: "{{count}} expense",
    qtdGastos_other: "{{count}} expenses",
    semReceitas: "No income this month",
    semGastos: "No expenses this month",
    incluiPrevistos: "Includes upcoming entries. Only what already happened: {{valor}}",

    // Filters
    filtrar: "Filter transactions",
    chipTudo: "All",
    buscar: "Search",
    buscarPlaceholder: "Search…",
    filtros: "Filters",
    limpar: "Clear",
    categoria: "Category",
    todas: "All",
    carteira: "Wallet",
    de: "From",
    ate: "To",
    ordenarPor: "Sort by",

    // List
    ordenar: "Sort",
    ordenarLista: "Sort list",
    colunaData: "Date",
    colunaValor: "Amount",
    colunaCategoria: "Category",
    colunaCarteira: "Wallet",
    recorrente: "Recurring",
    previsto: "Upcoming",
    previstoTitulo: "Upcoming entry: hasn't happened yet",
    temComentario: "Has a comment",
    verDetalhes: "View details of {{descricao}}",
    verComentario: "View comment of {{descricao}}",
    editarItem: "Edit {{tipo}} {{descricao}}",
    excluirItem: "Delete {{tipo}} {{descricao}}",
    recorrenteGastoTitulo: "Recurring expense (repeats monthly)",
    recorrenteReceitaTitulo: "Recurring income (repeats monthly)",
    removerRecorrencia: "Remove recurrence",
    semMovimentacoesMes: "No transactions this month",
    semMovimentacoesMesDica:
      "There are no expenses or income in {{mes}}. Click “New transaction” to add the first one.",
    nenhumaEncontrada: "No transactions found",
    nenhumaEncontradaDica: "No {{mes}} transaction matches the applied filters.",
    limparFiltros: "Clear filters",
    agrupamento: "Transactions",
    hoje: "Today",
    ontem: "Yesterday",
    previstos: "Upcoming",
    contagemFiltrada_one: "{{count}} of {{total}} transaction",
    contagemFiltrada_other: "{{count}} of {{total}} transactions",
    contagem_one: "{{count}} transaction",
    contagem_other: "{{count}} transactions",
    totalFiltrado: "Filtered total:",
    total: "Total:",

    // Detail panel
    data: "Date",
    repeticao: "Repetition",
    repeteTodoMes: "Repeats monthly",
    naoRepete: "Doesn't repeat",
    comentario: "Comment",
    semComentario: "No comment.",
    editarComentario: "Edit comment",
    adicionarComentario: "Add comment",
    previstoAviso:
      "Upcoming entry: hasn't happened yet. It comes from a recurrence and can only be removed.",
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

/**
 * Traduções em português (pt-BR). Idioma padrão do projeto.
 *
 * Chaves aninhadas por seção/página. Mantém EXATAMENTE as mesmas chaves do
 * en.js (o script i18n:check garante isso). Convenções:
 *  - Variáveis: {{variavel}}
 *  - Plural: chave_one / chave_other
 *  - Listas: arrays de string
 *  - <strong> permitido para uso com <Trans>
 *  - Enums da API traduzidos na seção "enum" (a API devolve só o código)
 */
export default {
  meta: {
    descricao: "Meu Bolso: organize seus gastos, receitas e metas financeiras.",
  },

  idioma: {
    titulo: "Idioma",
    grupo: "Selecionar idioma",
    pt: "Português",
    en: "Inglês",
    trocarPara: "Mudar para {{idioma}}",
  },

  comum: {
    salvar: "Salvar",
    cancelar: "Cancelar",
    excluir: "Excluir",
    editar: "Editar",
    adicionar: "Adicionar",
    concluir: "Concluir",
    voltar: "Voltar",
    fechar: "Fechar",
    carregando: "Carregando...",
    salvando: "Salvando...",
    tentarNovamente: "Tentar novamente",
    sim: "Sim",
    nao: "Não",
    opcional: "(opcional)",
    itens_one: "{{count}} item",
    itens_other: "{{count}} itens",
    ordenacao: {
      "data:desc": "Data (mais recente)",
      "data:asc": "Data (mais antiga)",
      "valor:desc": "Valor (maior)",
      "valor:asc": "Valor (menor)",
      "categoria:asc": "Categoria (A–Z)",
      "categoria:desc": "Categoria (Z–A)",
      "carteira:asc": "Carteira (A–Z)",
      "carteira:desc": "Carteira (Z–A)",
    },
  },

  nav: {
    visaoGeral: "Visão geral",
    movimentacoes: "Movimentações",
    categorias: "Categorias",
    carteiras: "Carteiras",
    metas: "Metas",
    pomar: "Pomar",
    simulador: "Simulador",
    assistente: "Assistente IA",
    whatsapp: "WhatsApp",
  },

  header: {
    marca: "Meu Bolso",
    menu: "Menu",
    abrirNavegacao: "Abrir navegação",
    fecharNavegacao: "Fechar navegação",
    navegacaoPrincipal: "Navegação principal",
    abrirMenuPerfil: "Abrir menu do perfil",
    editarPerfil: "Editar perfil",
    resumoEmail: "Resumo por e-mail",
    meuPomar: "Meu pomar",
    sair: "Sair",
    temaClaro: "Tema claro",
    temaEscuro: "Tema escuro",
    usuarioPadrao: "Usuário",
  },

  dashboard: {
    bomDia: "Bom dia",
    boaTarde: "Boa tarde",
    boaNoite: "Boa noite",
    usuarioPadrao: "usuário",
    subtitulo: "Veja para onde seu dinheiro foi e o que ainda dá para fazer neste mês.",
  },

  movimentacoes: {
    titulo: "Movimentações",
    subtitulo: "Tudo o que entrou e saiu em {{mes}}",
    mesAnterior: "Mês anterior",
    proximoMes: "Próximo mês",
    selecionarMes: "Selecionar mês",
    tipoMovimentacao: "Tipo da movimentação",
    gasto: "Gasto",
    receita: "Receita",
    recorrentes: "Recorrentes",
    gastosRecorrentes: "Gastos recorrentes",
    receitasRecorrentes: "Receitas recorrentes",
    novaMovimentacao: "Nova movimentação",
    erroCarregar: "Não foi possível carregar as movimentações.",
    erroExcluir: "Não foi possível excluir a movimentação.",
    categoriasPorTipo: "Categorias por tipo",
    saidas: "Saídas",
    entradas: "Entradas",
    gerenciar: "Gerenciar",
    confirmarExcluir: 'Deseja excluir "{{descricao}}"?',
    recorrenteGasto: "um gasto recorrente",
    recorrenteReceita: "uma receita recorrente",
    confirmarRecorrenteSoEsteMes:
      '"{{descricao}}" é {{tipo}}.\n\nClique em OK para remover a recorrência APENAS neste mês.\nClique em Cancelar para escolher remover de todos os meses.',
    confirmarRecorrenteSempreGasto:
      'Remover a recorrência de "{{descricao}}" para SEMPRE?\n\nOs próximos meses deixam de ser lançados. Os gastos já lançados continuam na lista.',
    confirmarRecorrenteSempreReceita:
      'Remover a recorrência de "{{descricao}}" para SEMPRE?\n\nOs próximos meses deixam de ser lançados. As receitas já lançadas continuam na lista.',

    // Resumo (cards de entradas, saídas e saldo)
    resumoMes: "Resumo do mês",
    saldoMes: "Saldo do mês",
    quantidade: "Quantidade",
    maior: "Maior",
    mediaPorDia: "Média por dia",
    emMedia: "{{valor}} em média",
    nosDiasAteHoje_one: "em {{count}} dia até hoje",
    nosDiasAteHoje_other: "nos {{count}} dias até hoje",
    emDias_one: "em {{count}} dia",
    emDias_other: "em {{count}} dias",
    qtdReceitas_one: "{{count}} receita",
    qtdReceitas_other: "{{count}} receitas",
    qtdGastos_one: "{{count}} gasto",
    qtdGastos_other: "{{count}} gastos",
    semReceitas: "Nenhuma receita neste mês",
    semGastos: "Nenhum gasto neste mês",
    incluiPrevistos: "Inclui lançamentos previstos. Só o que já aconteceu: {{valor}}",

    // Filtros
    filtrar: "Filtrar movimentações",
    chipTudo: "Tudo",
    buscar: "Buscar",
    buscarPlaceholder: "Buscar…",
    filtros: "Filtros",
    limpar: "Limpar",
    categoria: "Categoria",
    todas: "Todas",
    carteira: "Carteira",
    de: "De",
    ate: "Até",
    ordenarPor: "Ordenar por",

    // Lista
    ordenar: "Ordenar",
    ordenarLista: "Ordenar lista",
    colunaData: "Data",
    colunaValor: "Valor",
    colunaCategoria: "Categoria",
    colunaCarteira: "Carteira",
    recorrente: "Recorrente",
    previsto: "Previsto",
    previstoTitulo: "Lançamento previsto: ainda não aconteceu",
    temComentario: "Tem comentário",
    verDetalhes: "Ver detalhes de {{descricao}}",
    verComentario: "Ver comentário de {{descricao}}",
    editarItem: "Editar {{tipo}} {{descricao}}",
    excluirItem: "Excluir {{tipo}} {{descricao}}",
    recorrenteGastoTitulo: "Gasto recorrente (repete todo mês)",
    recorrenteReceitaTitulo: "Receita recorrente (repete todo mês)",
    removerRecorrencia: "Remover recorrência",
    semMovimentacoesMes: "Nenhuma movimentação neste mês",
    semMovimentacoesMesDica:
      "Não há gastos nem receitas em {{mes}}. Clique em “Nova movimentação” para registrar a primeira.",
    nenhumaEncontrada: "Nenhuma movimentação encontrada",
    nenhumaEncontradaDica: "Nenhuma movimentação de {{mes}} combina com os filtros aplicados.",
    limparFiltros: "Limpar filtros",
    agrupamento: "Movimentações",
    hoje: "Hoje",
    ontem: "Ontem",
    previstos: "Previstos",
    contagemFiltrada_one: "{{count}} de {{total}} movimentação",
    contagemFiltrada_other: "{{count}} de {{total}} movimentações",
    contagem_one: "{{count}} movimentação",
    contagem_other: "{{count}} movimentações",
    totalFiltrado: "Total filtrado:",
    total: "Total:",

    // Painel de detalhes
    data: "Data",
    repeticao: "Repetição",
    repeteTodoMes: "Repete todo mês",
    naoRepete: "Não repete",
    comentario: "Comentário",
    semComentario: "Nenhum comentário.",
    editarComentario: "Editar comentário",
    adicionarComentario: "Adicionar comentário",
    previstoAviso:
      "Lançamento previsto: ainda não aconteceu. Ele vem de uma recorrência e só pode ser removido.",
  },

  login: {
    titulo: "Entrar",
    subtitulo: "Acesse sua conta para continuar.",
    email: "E-mail",
    senha: "Senha",
    entrar: "Entrar",
    entrando: "Entrando...",
    esqueciSenha: "Esqueci minha senha",
    semConta: "Ainda não tem conta?",
    criarConta: "Criar conta",
    erroCredenciais: "E-mail ou senha incorretos.",
  },

  erros: {
    conexao: "Não foi possível conectar ao servidor. Tente novamente.",
    generico: "Algo deu errado. Tente novamente.",
    validacao: "Confira os dados informados e tente novamente.",
  },

  // Enums vindos da API (a API devolve só o código; o texto é daqui).
  enum: {
    prioridade: {
      alta: "Alta",
      media: "Média",
      baixa: "Baixa",
    },
    tipoMeta: {
      objetivo: "Objetivo",
      reserva: "Reserva",
    },
    movimentacao: {
      deposito: "Depósito",
      retirada: "Retirada",
    },
    nivelReserva: {
      vazia: "Vazia",
      critica: "Crítica",
      atencao: "Atenção",
      protegida: "Protegida",
      sem_minimo: "Sem mínimo",
    },
  },
};

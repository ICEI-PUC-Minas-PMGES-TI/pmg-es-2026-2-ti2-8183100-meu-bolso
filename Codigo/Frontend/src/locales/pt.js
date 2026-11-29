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

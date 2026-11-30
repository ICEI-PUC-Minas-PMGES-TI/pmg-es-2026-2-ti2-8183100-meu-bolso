// Comunicação com o back-end (Spring Boot) e controle da sessão do usuário.

import { LOCALES } from "../i18n";
import { idiomaAtual } from "../utils/localizacao";

// Endereço da API. Pode ser trocado no arquivo .env (VITE_API_URL).
const API_URL = import.meta.env.VITE_API_URL ?? "http://localhost:8080";

// Chaves usadas no localStorage
const CHAVE_TOKEN = "token";
const CHAVE_USUARIO = "usuario";

/* ========================================
   SESSÃO (token e dados do usuário)
   ======================================== */

export function obterToken() {
  return localStorage.getItem(CHAVE_TOKEN);
}

export function obterUsuario() {
  try {
    return JSON.parse(localStorage.getItem(CHAVE_USUARIO));
  } catch {
    return null;
  }
}

function salvarSessao({ token, nome, email, foto }) {
  localStorage.setItem(CHAVE_TOKEN, token);
  localStorage.setItem(CHAVE_USUARIO, JSON.stringify({ nome, email, foto: foto ?? null }));
}

export function sair() {
  localStorage.removeItem(CHAVE_TOKEN);
  localStorage.removeItem(CHAVE_USUARIO);
}

// O token JWT carrega a data de expiração ("exp", em segundos) no meio dele.
export function estaLogado() {
  const token = obterToken();
  if (!token) return false;

  try {
    const payload = JSON.parse(
      atob(token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")),
    );
    return payload.exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

/* ========================================
   REQUISIÇÕES
   ======================================== */

export class ApiError extends Error {
  // `codigo` é a chave estável vinda do back (ex.: "erro.gasto.naoEncontrado"),
  // para a tela tratar erros específicos sem depender do texto.
  constructor(mensagem, status, codigo = null) {
    super(mensagem);
    this.status = status;
    this.codigo = codigo;
  }
}

// A API devolve as mensagens JÁ TRADUZIDAS (no idioma do Accept-Language), no
// formato { codigo, mensagem }. Exibimos como vieram; o campo antigo "message"
// é mantido como fallback para compatibilidade.
function mensagemDeErro(dados) {
  return dados.mensagem || dados.message || "Algo deu errado. Tente novamente.";
}

async function requisicao(
  caminho,
  { metodo = "GET", corpo, autenticado = false } = {},
) {
  const headers = {};
  if (corpo !== undefined) headers["Content-Type"] = "application/json";

  // Idioma lido NA HORA da requisição: toda chamada diz ao back em que idioma
  // quer as mensagens de erro/validação (pt-BR ou en-US).
  headers["Accept-Language"] = LOCALES[idiomaAtual()];

  if (autenticado) {
    const token = obterToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let resposta;
  try {
    resposta = await fetch(`${API_URL}${caminho}`, {
      method: metodo,
      headers,
      body: corpo !== undefined ? JSON.stringify(corpo) : undefined,
    });
  } catch {
    // fetch só lança erro quando nem chegou ao servidor (back desligado, CORS, sem rede...)
    throw new ApiError(
      "Não foi possível conectar ao servidor. Tente novamente.",
      0,
    );
  }

  const dados = await resposta.json().catch(() => ({}));

  if (!resposta.ok) {
    // Token inválido ou expirado em rota protegida: encerra a sessão local
    if (resposta.status === 401 && autenticado) sair();
    throw new ApiError(mensagemDeErro(dados), resposta.status, dados.codigo ?? null);
  }

  return dados;
}

/* ========================================
   FUNÇÕES QUE AS TELAS USAM
   ======================================== */

export async function cadastrar({ nome, email, telefone, senha }) {
  return requisicao("/api/auth/register", {
    metodo: "POST",
    corpo: { nome, email, telefone, senha },
  });
}

export async function entrar(email, senha) {
  const dados = await requisicao("/api/auth/login", {
    metodo: "POST",
    corpo: { email, senha },
  });
  salvarSessao(dados); // dados = { token, tipo, nome, email }
  return dados;
}

export async function buscarPerfil() {
  return requisicao("/api/usuarios/me", { autenticado: true });
}

/* ========================================
   RECUPERAÇÃO DE SENHA (rotas públicas)
   ======================================== */

// Pede o envio do e-mail com o link de redefinição. O back responde sempre
// com sucesso, exista o e-mail ou não, para não revelar quem tem conta.
export async function esqueciSenha(email) {
  return requisicao("/api/auth/esqueci-senha", {
    metodo: "POST",
    corpo: { email },
  });
}

// Define a nova senha usando o token que veio no link do e-mail.
// Token inválido, expirado ou já usado: o back responde 400.
export async function redefinirSenha(token, novaSenha) {
  return requisicao("/api/auth/redefinir-senha", {
    metodo: "POST",
    corpo: { token, novaSenha },
  });
}

/* ========================================
   METAS
   ======================================== */

// Lista as metas do usuário logado.
export async function listarMetas() {
  return requisicao("/api/metas", { autenticado: true });
}

// Cria uma meta nova. `dados` = { nome, valorAlvo, prazo, prioridade }.
// O prazo deve ser "YYYY-MM-DD" ou null.
export async function criarMeta(dados) {
  return requisicao("/api/metas", {
    metodo: "POST",
    corpo: dados,
    autenticado: true,
  });
}

// Atualiza os dados básicos de uma meta existente.
export async function atualizarMeta(id, dados) {
  return requisicao(`/api/metas/${id}`, {
    metodo: "PUT",
    corpo: dados,
    autenticado: true,
  });
}

// Exclui uma meta pelo id. Quando a meta ainda tem dinheiro guardado, é
// preciso dizer o destino do valor:
//   - destino "carteira" + carteiraId: devolve o valor àquela conta;
//   - destino "gasto": registra o valor como um gasto (sem debitar conta).
// Sem destino, só funciona se a meta estiver sem saldo (senão o back responde
// 409 pedindo a escolha).
export async function excluirMeta(id, { destino, carteiraId } = {}) {
  const params = new URLSearchParams();
  if (destino) params.set("destino", destino);
  if (carteiraId) params.set("carteiraId", carteiraId);
  const query = params.toString();
  return requisicao(`/api/metas/${id}${query ? `?${query}` : ""}`, {
    metodo: "DELETE",
    autenticado: true,
  });
}

// Registra uma movimentação (aporte/retirada) numa meta.
// `dados` = { tipo: "deposito"|"retirada", valor, carteiraId, titulo }.
// O back-end ajusta a carteira, atualiza a meta e grava o histórico numa só
// operação, devolvendo { meta, movimentacao }.
export async function movimentarMeta(id, dados) {
  return requisicao(`/api/metas/${id}/movimentacoes`, {
    metodo: "POST",
    corpo: dados,
    autenticado: true,
  });
}

// Lista o histórico de movimentações de uma meta (mais recente primeiro).
export async function listarMovimentacoesMeta(id) {
  return requisicao(`/api/metas/${id}/movimentacoes`, { autenticado: true });
}

// Conclui a meta (decisão do usuário). Atingir o valor-alvo não conclui
// sozinho: o usuário escolhe quando marcar como concluída. Devolve a meta já
// com concluidaEm; o back-end grava a conquista do Pomar.
export async function concluirMeta(id) {
  return requisicao(`/api/metas/${id}/concluir`, {
    metodo: "POST",
    autenticado: true,
  });
}

// Lista as conquistas (metas concluídas) do usuário logado, da mais recente
// para a mais antiga. Cada item:
// { metaId, nome, valor, corArvore, criadaEm (pode ser null), concluidaEm }
export async function listarConquistas() {
  return requisicao("/api/metas/conquistas", { autenticado: true });
}

// Sugestão do valor mínimo da reserva de emergência para 3, 6 e 12 meses.
// Devolve { base, custoMensal, opcoes: [{ meses, valor }] }; `base` diz de
// onde veio a conta (historico | orcamento | recorrencias | informado |
// sem_dados). `custoInformado` (opcional) só é usado quando não há dados.
export async function obterSugestaoReserva(custoInformado) {
  const query = custoInformado > 0 ? `?custoInformado=${encodeURIComponent(custoInformado)}` : "";
  return requisicao(`/api/metas/reserva/sugestao${query}`, { autenticado: true });
}

/* ========================================
   PERFIL
   ======================================== */

// Atualiza nome, email e telefone. `dados` = { nome, email, telefone }.
// O back-end reemite o token (o e-mail pode ter mudado); atualizamos a
// sessão local para refletir os novos dados em todas as telas.
export async function atualizarPerfil(dados) {
  const perfil = await requisicao("/api/usuarios/me", {
    metodo: "PUT",
    corpo: dados,
    autenticado: true,
  });

  if (perfil?.token) {
    localStorage.setItem(CHAVE_TOKEN, perfil.token);
  }
  // Preserva a foto já salva quando a resposta não trouxer o campo.
  const atual = obterUsuario();
  const foto = perfil?.foto !== undefined ? perfil.foto : (atual?.foto ?? null);
  localStorage.setItem(
    CHAVE_USUARIO,
    JSON.stringify({ nome: perfil.nome, email: perfil.email, foto }),
  );

  return perfil;
}

// Atualiza (ou remove, com foto null) a foto de perfil. Após o PUT,
// grava a nova foto no usuário do localStorage sem perder os demais campos.
export async function atualizarFoto(foto) {
  const resposta = await requisicao("/api/usuarios/me/foto", {
    metodo: "PUT",
    corpo: { foto },
    autenticado: true,
  });

  const atual = obterUsuario() ?? {};
  localStorage.setItem(
    CHAVE_USUARIO,
    JSON.stringify({ ...atual, foto: resposta?.foto ?? null }),
  );

  return resposta;
}

// Troca a senha. `dados` = { senhaAtual, novaSenha }.
export async function trocarSenha(dados) {
  return requisicao("/api/usuarios/me/senha", {
    metodo: "PUT",
    corpo: dados,
    autenticado: true,
  });
}

/* ========================================
   GASTOS, RECORRÊNCIAS E ORÇAMENTO
   (usados por service/gastosService.js; é o modo padrão, ver modoDados.js)
   ======================================== */

export const gastosApi = {
  // O back-end gera as recorrências que já venceram antes de devolver a lista
  listar: () => requisicao("/api/gastos", { autenticado: true }),

  criar: (corpo) =>
    requisicao("/api/gastos", { metodo: "POST", corpo, autenticado: true }),

  atualizar: (id, corpo) =>
    requisicao(`/api/gastos/${id}`, {
      metodo: "PUT",
      corpo,
      autenticado: true,
    }),

  atualizarComentario: (id, comentario) =>
    requisicao(`/api/gastos/${id}/comentario`, {
      metodo: "PATCH",
      corpo: { comentario },
      autenticado: true,
    }),

  excluir: (id) =>
    requisicao(`/api/gastos/${id}`, { metodo: "DELETE", autenticado: true }),

  listarRecorrentes: () =>
    requisicao("/api/gastos/recorrentes", { autenticado: true }),

  atualizarRecorrente: (id, corpo) =>
    requisicao(`/api/gastos/recorrentes/${id}`, {
      metodo: "PUT",
      corpo,
      autenticado: true,
    }),

  // Pula um mês da recorrência ("remover só neste mês"). `mes` = "AAAA-MM".
  pularRecorrente: (id, mes) =>
    requisicao(`/api/gastos/recorrentes/${id}/pular`, {
      metodo: "POST",
      corpo: { mes },
      autenticado: true,
    }),

  excluirRecorrente: (id) =>
    requisicao(`/api/gastos/recorrentes/${id}`, {
      metodo: "DELETE",
      autenticado: true,
    }),

  // Orçamento de um mês ("AAAA-MM"). Sem mês, o back usa o mês atual.
  obterOrcamento: (mes) =>
    requisicao(`/api/orcamento${mes ? `?mes=${mes}` : ""}`, { autenticado: true }),

  salvarOrcamento: (valorMensal, mes) =>
    requisicao(`/api/orcamento${mes ? `?mes=${mes}` : ""}`, {
      metodo: "PUT",
      corpo: { valorMensal },
      autenticado: true,
    }),
};

/* ========================================
   ASSISTENTE (perguntas prontas)
   ======================================== */

export const assistenteApi = {
  // Lista as perguntas disponíveis para o usuário, já com seus parâmetros.
  listarPerguntas: () =>
    requisicao("/api/assistente/perguntas", { autenticado: true }),

  // Responde uma pergunta pelo id. `params` = { <nome>: <valor> }.
  responder: (id, params) =>
    requisicao(`/api/assistente/perguntas/${id}`, {
      metodo: "POST",
      corpo: { params },
      autenticado: true,
    }),

  // Chat livre com o Jarvis. `mensagens` = [{ papel, texto }].
  conversar: (mensagens) =>
    requisicao("/api/assistente/chat", {
      metodo: "POST",
      corpo: { mensagens },
      autenticado: true,
    }),
};

/* ========================================
   RECEITAS E RECORRÊNCIAS
   (usados por service/receitasService.js; é o modo padrão, ver modoDados.js)
   ======================================== */

export const receitasApi = {
  // O back-end gera as recorrências que já venceram antes de devolver a lista
  listar: () => requisicao("/api/receitas", { autenticado: true }),

  criar: (corpo) =>
    requisicao("/api/receitas", { metodo: "POST", corpo, autenticado: true }),

  atualizar: (id, corpo) =>
    requisicao(`/api/receitas/${id}`, {
      metodo: "PUT",
      corpo,
      autenticado: true,
    }),

  atualizarComentario: (id, comentario) =>
    requisicao(`/api/receitas/${id}/comentario`, {
      metodo: "PATCH",
      corpo: { comentario },
      autenticado: true,
    }),

  excluir: (id) =>
    requisicao(`/api/receitas/${id}`, { metodo: "DELETE", autenticado: true }),

  listarRecorrentes: () =>
    requisicao("/api/receitas/recorrentes", { autenticado: true }),

  atualizarRecorrente: (id, corpo) =>
    requisicao(`/api/receitas/recorrentes/${id}`, {
      metodo: "PUT",
      corpo,
      autenticado: true,
    }),

  // Pula um mês da recorrência ("remover só neste mês"). `mes` = "AAAA-MM".
  pularRecorrente: (id, mes) =>
    requisicao(`/api/receitas/recorrentes/${id}/pular`, {
      metodo: "POST",
      corpo: { mes },
      autenticado: true,
    }),

  excluirRecorrente: (id) =>
    requisicao(`/api/receitas/recorrentes/${id}`, {
      metodo: "DELETE",
      autenticado: true,
    }),
};

/* ========================================
   BIBLIOTECA DE CATEGORIAS
   (usada por service/categoriasService.js)
   {tipo} = "gasto" | "receita"
   ======================================== */

export const categoriasApi = {
  // Lista as categorias do tipo (o back semeia os padrões na primeira vez).
  listar: (tipo) =>
    requisicao(`/api/categorias/${tipo}`, { autenticado: true }),

  // Cria uma categoria. `corpo` = { nome, icone }.
  criar: (tipo, corpo) =>
    requisicao(`/api/categorias/${tipo}`, {
      metodo: "POST",
      corpo,
      autenticado: true,
    }),

  // Renomeia / troca o ícone. `corpo` = { nome, icone }.
  atualizar: (tipo, id, corpo) =>
    requisicao(`/api/categorias/${tipo}/${id}`, {
      metodo: "PUT",
      corpo,
      autenticado: true,
    }),

  excluir: (tipo, id) =>
    requisicao(`/api/categorias/${tipo}/${id}`, {
      metodo: "DELETE",
      autenticado: true,
    }),
};

/* ========================================
   CARTEIRAS
   ======================================== */

export async function obterCarteiras() {
  return requisicao("/api/carteiras", { autenticado: true });
}

export async function salvarCarteiras(dados) {
  return requisicao("/api/carteiras", {
    metodo: "PUT",
    corpo: dados,
    autenticado: true,
  });
}

// Histórico unificado das carteiras (gastos, receitas, metas e transferências),
// do mais recente para o mais antigo. Cada item:
// { id, origem, descricao, categoria, data: "AAAA-MM-DD", valor (com sinal), entrada, carteiraId }
export async function obterMovimentacoes() {
  return requisicao("/api/movimentacoes", { autenticado: true });
}

/* ========================================
   RESUMO SEMANAL POR E-MAIL
   ======================================== */

export const resumoSemanalApi = {
  // Estado atual: { ativo, email, ultimoEnvio }
  obterPreferencia: () =>
    requisicao("/api/resumo-semanal/preferencia", { autenticado: true }),

  // Liga ou desliga o envio semanal.
  definirPreferencia: (ativo) =>
    requisicao("/api/resumo-semanal/preferencia", {
      metodo: "PUT",
      corpo: { ativo },
      autenticado: true,
    }),

  // Resumo dos últimos 7 dias, sem enviar nada.
  previa: () => requisicao("/api/resumo-semanal/previa", { autenticado: true }),

  // Envia o resumo agora. Devolve { mensagem }.
  enviarAgora: () =>
    requisicao("/api/resumo-semanal/enviar-agora", {
      metodo: "POST",
      autenticado: true,
    }),

  // Rota pública: usada pela tela aberta pelo link do e-mail.
  cancelar: (token) =>
    requisicao("/api/resumo-semanal/cancelar", {
      metodo: "POST",
      corpo: { token },
    }),
};

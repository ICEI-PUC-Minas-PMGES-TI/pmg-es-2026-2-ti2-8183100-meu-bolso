    /**
     * Funções puras da página de Gastos (datas, moeda, resumo, filtros, ordenação
     * e status do orçamento). Não dependem de React nem de localStorage, então
     * servem tanto para a tela quanto para o service de gastos.
     */

    /* ========================================
    DATAS
    Datas viajam como texto "AAAA-MM-DD" e meses como "AAAA-MM".
    ======================================== */
    import { formatadorData, formatadorNumero, localeAtual, mesExtenso } from "./localizacao";
    import { nomeCategoria } from "./Categorias";
    export const NOMES_MESES = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
    ];

    function pad(numero) {
    return String(numero).padStart(2, "0");
    }

    export function hojeISO(data = new Date()) {
    return `${data.getFullYear()}-${pad(data.getMonth() + 1)}-${pad(data.getDate())}`;
    }

    export function mesAtualChave() {
    return hojeISO().slice(0, 7);
    }

    export function formatarMesExtenso(chave) {
    const texto = mesExtenso(chave);
    return texto.charAt(0).toUpperCase() + texto.slice(1);
    }

    export function mudarMes(chave, delta) {
    const [ano, mes] = chave.split("-").map(Number);
    const data = new Date(ano, mes - 1 + delta, 1);
    return `${data.getFullYear()}-${pad(data.getMonth() + 1)}`;
    }

    export function diasNoMes(chave) {
    const [ano, mes] = chave.split("-").map(Number);
    return new Date(ano, mes, 0).getDate();
    }

    /** Data em que uma recorrência cai num mês (dia 31 vira 28/29/30 se preciso). */
    export function dataDaOcorrencia(mes, dia) {
    return `${mes}-${pad(Math.min(dia, diasNoMes(mes)))}`;
    }

    export function formatarData(dataISO) {
    const [ano, mes, dia] = dataISO.split("-").map(Number);
    return formatadorData({ day: "2-digit", month: "2-digit", year: "numeric" }).format(
    new Date(ano, mes - 1, dia),
);
    }

    /* ========================================
    PROJEÇÃO DE RECORRENTES PARA O FUTURO
    Mostra, nos próximos meses, os lançamentos que ainda vão cair por conta de
    uma recorrência ativa — sem gravar nada e sem tocar na carteira. Só viram
    lançamentos reais quando o mês chega (o back/local materializa até hoje).
    ======================================== */

    // Quantos meses à frente projetamos a partir do mês atual.
    export const MESES_PROJETADOS = 12;

    /**
     * Gera as ocorrências VIRTUAIS (futuras) das recorrências ativas.
     * Regras:
     *  - começa sempre no mês seguinte ao "ultimoMes" (que é o último já lançado):
     *    assim nunca aparece em mês passado nem duplica um lançamento real;
     *  - vai até "mesLimite" (inclusive), por padrão mesAtual + MESES_PROJETADOS;
     *  - pula meses listados em rec.mesesPulados;
     *  - o id é sintético ("proj:<recId>:<mes>") para o React e para as ações.
     */
    export function projetarRecorrencias(recorrencias = [], mesLimite) {
    const limite = mesLimite ?? mudarMes(mesAtualChave(), MESES_PROJETADOS);
    const projetados = [];

    for (const rec of recorrencias) {
        if (!rec.ativa || !rec.ultimoMes) continue;

        const pulados = new Set(rec.mesesPulados ?? []);
        let mes = mudarMes(rec.ultimoMes, 1);

        while (mes <= limite) {
        if (!pulados.has(mes)) {
            projetados.push({
            id: `proj:${rec.id}:${mes}`,
            descricao: rec.descricao,
            categoria: rec.categoria,
            carteira: rec.carteira,
            carteiraId: rec.carteiraId ?? null,
            data: dataDaOcorrencia(mes, rec.diaDoMes),
            valor: rec.valor,
            comentario: rec.comentario ?? "",
            recorrenciaId: rec.id,
            projetado: true,
            mes,
            });
        }
        mes = mudarMes(mes, 1);
        }
    }

    return projetados;
    }

    /**
     * Junta os lançamentos reais com as projeções futuras, pronta para a tela
     * filtrar por mês. Projeções nunca ultrapassam "mesLimite".
     */
    export function comProjecoes(gastos = [], recorrencias = [], mesLimite) {
    return [...gastos, ...projetarRecorrencias(recorrencias, mesLimite)];
    }

    /* ========================================
    MOEDA
    ======================================== */

    export function formatarMoeda(valor) {
        return formatadorNumero({ style: "currency", currency: "BRL" }).format(Number(valor));
    };
    

    /**
     * Converte o texto digitado em número.
     *  "38,90" -> 38.9   |   "1.234,56" -> 1234.56
     *  "38.9"  -> 38.9   |   "1.234"    -> 1234
     */
    export function converterValor(texto) {
    const limpo = String(texto).trim().replace(/\s/g, "");

    if (limpo.includes(",")) {
        return Number(limpo.replace(/\./g, "").replace(",", "."));
    }

    if (/^\d{1,3}(\.\d{3})+$/.test(limpo)) {
        return Number(limpo.replace(/\./g, ""));
    }

    return Number(limpo);
    }

    /** Número -> texto para preencher o campo de valor ("38,90"). */
    export function valorParaTexto(valor) {
    return Number(valor).toFixed(2).replace(".", ",");
    }

    function arredondar(valor) {
    return Math.round(valor * 100) / 100;
    }

    /* ========================================
    RESUMO DO MÊS (cards do topo)
    ======================================== */

    export function calcularResumo(gastosDoMes, mesChave, hoje = hojeISO()) {
    const total = arredondar(
        gastosDoMes.reduce((soma, gasto) => soma + gasto.valor, 0),
    );

    const maior = gastosDoMes.reduce(
        (atual, gasto) => (!atual || gasto.valor > atual.valor ? gasto : atual),
        null,
    );

    // No mês corrente a média usa só os dias que já passaram; nos demais, o mês inteiro.
    const ehMesAtual = mesChave === hoje.slice(0, 7);
    const diasBase = ehMesAtual ? Number(hoje.slice(8, 10)) : diasNoMes(mesChave);

    return {
        total,
        quantidade: gastosDoMes.length,
        maior,
        diasBase,
        ehMesAtual,
        mediaDiaria: arredondar(total / diasBase),
        ticketMedio: gastosDoMes.length ? arredondar(total / gastosDoMes.length) : 0,
    };
    }

    /* ========================================
    DISTRIBUIÇÃO POR CATEGORIA
    ======================================== */

    export function calcularDistribuicao(gastosDoMes) {
    const total = gastosDoMes.reduce((soma, gasto) => soma + gasto.valor, 0);
    const porCategoria = new Map();

    for (const gasto of gastosDoMes) {
        const atual = porCategoria.get(gasto.categoria) ?? { total: 0, quantidade: 0 };
        atual.total += gasto.valor;
        atual.quantidade += 1;
        porCategoria.set(gasto.categoria, atual);
    }

    return [...porCategoria.entries()]
        .map(([categoria, dados]) => ({
        categoria,
        total: arredondar(dados.total),
        quantidade: dados.quantidade,
        percentual: total > 0 ? (dados.total / total) * 100 : 0,
        }))
        .sort((a, b) => b.total - a.total);
    }

    /* ========================================
    STATUS DO ORÇAMENTO
    verde < 70%  |  amarelo de 70% a 90%  |  vermelho > 90%
    ======================================== */

    export function calcularStatusOrcamento(gasto, orcamento) {
    if (!(orcamento > 0)) return null;

    const percentual = (gasto / orcamento) * 100;
    const restante = arredondar(orcamento - gasto);

    let nivel = "ok";
    if (percentual > 90) nivel = "critico";
    else if (percentual >= 70) nivel = "atencao";

    return { percentual, restante, nivel, estourado: restante < 0 };
    }

    /* ========================================
    BUSCA E FILTROS
    ======================================== */

    export const FILTROS_INICIAIS = {
    busca: "",
    categoria: "",
    carteira: "",
    de: "",
    ate: "",
    };

    export function temFiltroAtivo(filtros) {
    return Object.values(filtros).some((valor) => valor !== "");
    }

    function normalizar(texto) {
    return texto
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase()
        .trim();
    }

    export function filtrarGastos(gastos, filtros) {
    const busca = normalizar(filtros.busca);

    return gastos.filter((gasto) => {
        if (busca && !normalizar(gasto.descricao).includes(busca)) return false;
        if (filtros.categoria && gasto.categoria !== filtros.categoria) return false;
        if (filtros.carteira && gasto.carteiraId !== filtros.carteira) return false;
        if (filtros.de && gasto.data < filtros.de) return false;
        if (filtros.ate && gasto.data > filtros.ate) return false;
        return true;
    });
    }

    /* ========================================
    ORDENAÇÃO
    ======================================== */

    export const ORDENACAO_INICIAL = { campo: "data", direcao: "desc" };

    // Direção usada quando o usuário clica pela primeira vez numa coluna
    export const DIRECAO_PADRAO = {
    data: "desc",
    valor: "desc",
    categoria: "asc",
    carteira: "asc",
    };

    export const OPCOES_ORDENACAO = [
    { valor: "data:desc", rotulo: "Data (mais recente)" },
    { valor: "data:asc", rotulo: "Data (mais antiga)" },
    { valor: "valor:desc", rotulo: "Valor (maior)" },
    { valor: "valor:asc", rotulo: "Valor (menor)" },
    { valor: "categoria:asc", rotulo: "Categoria (A–Z)" },
    { valor: "categoria:desc", rotulo: "Categoria (Z–A)" },
    { valor: "carteira:asc", rotulo: "Carteira (A–Z)" },
    { valor: "carteira:desc", rotulo: "Carteira (Z–A)" },
    ];

    const COMPARADORES = {
    data: (a, b) => a.data.localeCompare(b.data),
    valor: (a, b) => a.valor - b.valor,
    categoria: (a, b) =>
        nomeCategoria(a.categoria).localeCompare(nomeCategoria(b.categoria), localeAtual()),
    carteira: (a, b) => a.carteira.localeCompare(b.carteira, localeAtual()),
    };

    export function ordenarGastos(gastos, { campo, direcao }) {
    const comparar = COMPARADORES[campo] ?? COMPARADORES.data;
    const fator = direcao === "asc" ? 1 : -1;

    return [...gastos].sort(
        (a, b) =>
        comparar(a, b) * fator ||
        b.data.localeCompare(a.data) ||
        String(b.id).localeCompare(String(a.id)),
    );
    }
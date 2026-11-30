    /**
     * Tradução dos nomes de categoria.
     *
     * As categorias ficam no banco como TEXTO em português (ex.: "Alimentação") e
     * o usuário pode criar/renomear as dele. Por isso o valor guardado e enviado à
     * API NUNCA muda: só o RÓTULO exibido é traduzido, e apenas para as categorias
     * padrão (as sementes de CategoriaService no back-end). Categorias criadas
     * pelo usuário aparecem exatamente como ele digitou.
     *
     * Uso:  nomeCategoria("Alimentação")  ->  "Food" (en) / "Alimentação" (pt)
     * Em componentes, chame useTranslation() para re-renderizar na troca de idioma.
     */
    import i18n from "../i18n";

    // Nome padrão (sem acento, minúsculo) -> chave em locales (categoriaPadrao.*).
    const PADROES = new Set([
    "alimentacao",
    "transporte",
    "lazer",
    "moradia",
    "educacao",
    "saude",
    "assinaturas",
    "outros",
    "salario",
    "freelance",
    "investimentos",
    "presente",
    "reembolso",
    "vendas",
    ]);

    function chaveDe(nome) {
    return String(nome)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .trim()
        .toLowerCase();
    }

    /** Nome para exibir: traduzido se for categoria padrão, senão o original. */
    export function nomeCategoria(nome) {
    if (!nome || typeof nome !== "string") return nome;
    const chave = chaveDe(nome);
    return PADROES.has(chave) ? i18n.t(`categoriaPadrao.${chave}`, { defaultValue: nome }) : nome;
    }
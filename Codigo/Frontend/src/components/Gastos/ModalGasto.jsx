    import { useEffect, useState } from "react";
    import { useTranslation } from "react-i18next";
    import { Plus, Settings2 } from "lucide-react";

    import {
    converterValor,
    hojeISO,
    mesAtualChave,
    valorParaTexto,
    } from "../../utils/Gastosutils";
    import { CATEGORIAS, TAMANHO_MAX_COMENTARIO } from "../../pages/Gastos/Constantes";
    import categoriasService, { TIPO_GASTO } from "../../service/categoriasService";
    import GerenciarCategorias from "../Categorias/GerenciarCategorias";
    import NovaCategoriaRapida from "../Categorias/NovaCategoriaRapida";
    import SeletorOpcoes from "../SeletorOpcoes/SeletorOpcoes";
    import { opcoesDeCategoria, opcoesDeConta } from "../SeletorOpcoes/opcoes";
    import IconeCategoria from "./IconeCategoria";
    import Modal from "./Modal";
    import styles from "../../pages/Gastos/Gastos.module.css";

    const FORM_INICIAL = {
    descricao: "",
    categoria: "",
    carteira: "",
    carteiraId: "",
    valor: "",
    data: "",
    comentario: "",
    recorrente: false,
    };

    // Hoje, se estiver no mês corrente; senão o dia 1 do mês que está na tela
    function dataInicial(mesSelecionado) {
    return mesSelecionado === mesAtualChave() ? hojeISO() : `${mesSelecionado}-01`;
    }

    /**
     * Serve para adicionar (sem a prop "gasto") e para editar (com "gasto").
     * onSalvar recebe os dados prontos e devolve uma Promise; se ela falhar,
     * a mensagem de erro aparece aqui dentro do modal.
     */
    // Props opcionais usadas pela página de Movimentações para alternar entre
    // Gasto e Receita ao adicionar sem perder o que já foi digitado:
    //  - seletorTipo: conteúdo mostrado no topo do formulário;
    //  - rascunho: valores iniciais do formulário (só ao adicionar);
    //  - onRascunho(form): recebe o formulário a cada alteração.
    export default function ModalGasto({
    gasto,
    mesSelecionado,
    carteiras = [],
    onFechar,
    onSalvar,
    seletorTipo,
    rascunho,
    onRascunho,
    }) {
    const { t } = useTranslation();
    const editando = Boolean(gasto);

    const [form, setForm] = useState(() =>
        editando
        ? {
            descricao: gasto.descricao,
            categoria: gasto.categoria,
            carteira: gasto.carteira,
            carteiraId: gasto.carteiraId ?? "",
            valor: valorParaTexto(gasto.valor),
            data: gasto.data,
            comentario: gasto.comentario ?? "",
            recorrente: false,
            }
        : { ...FORM_INICIAL, data: dataInicial(mesSelecionado), ...rascunho },
    );

    useEffect(() => {
        onRascunho?.(form);
    }, [form, onRascunho]);
    const [erros, setErros] = useState({});
    const [erroEnvio, setErroEnvio] = useState("");
    const [salvando, setSalvando] = useState(false);

    // Categorias vindas da biblioteca do usuário (back-end). Cai na lista fixa
    // se a busca falhar, para o modal nunca ficar sem opções.
    const [categoriasBanco, setCategoriasBanco] = useState(null);
    const [gerenciarAberto, setGerenciarAberto] = useState(false);
    // "+ Nova categoria" no seletor: criação rápida sem sair do lançamento.
    const [criandoCategoria, setCriandoCategoria] = useState(false);

    async function carregarCategorias() {
        try {
        const lista = await categoriasService.listar(TIPO_GASTO);
        setCategoriasBanco(lista.map((c) => c.nome));
        } catch {
        setCategoriasBanco(CATEGORIAS);
        }
    }

    // Carga inicial. O estado só é atualizado depois da resposta (e só se o
    // modal ainda estiver aberto); carregarCategorias fica para recarregar
    // depois de "Gerenciar categorias".
    useEffect(() => {
        let ativo = true;
        categoriasService
        .listar(TIPO_GASTO)
        .then((lista) => {
            if (ativo) setCategoriasBanco(lista.map((c) => c.nome));
        })
        .catch(() => {
            if (ativo) setCategoriasBanco(CATEGORIAS);
        });
        return () => {
        ativo = false;
        };
    }, []);

    const base = categoriasBanco ?? CATEGORIAS;
    // A categoria atual do gasto continua selecionável mesmo se não estiver na lista.
    const categorias =
        !form.categoria || base.includes(form.categoria)
        ? base
        : [...base, form.categoria];

    // Formas de pagamento disponíveis. Item editado sem carteiraId mas com
    // nome legado ganha uma opção extra para não perder o valor atual.
    const semCarteiras = carteiras.length === 0;
    const opcoesCarteira =
        !form.carteiraId && form.carteira
        ? [{ id: "", nome: form.carteira }, ...carteiras]
        : carteiras;

    const jaEhRecorrente = editando && Boolean(gasto.recorrenciaId);
    const diaDaRecorrencia = form.data ? Number(form.data.slice(8, 10)) : null;

    function alterarCampo(event) {
        const { name, value, type, checked } = event.target;

        setForm((atual) => ({ ...atual, [name]: type === "checkbox" ? checked : value }));
        setErros((atual) => ({ ...atual, [name]: undefined }));
    }

    function validar() {
        const novosErros = {};

<<<<<<< HEAD
        if (!form.descricao.trim()) novosErros.descricao = t("lancamento.informeDescricao");
        if (!form.categoria) novosErros.categoria = t("lancamento.selecioneCategoria");
        if (!form.carteiraId) novosErros.carteira = t("lancamento.selecioneCarteira");
        if (!form.data) novosErros.data = t("lancamento.informeData");
=======
        if (!form.descricao.trim()) novosErros.descricao = "Informe a descrição.";
        if (!form.categoria) novosErros.categoria = "Selecione a categoria.";
        if (!form.carteiraId) novosErros.carteira = "Selecione o método de pagamento.";
        if (!form.data) novosErros.data = "Informe a data.";
>>>>>>> 8422118af854061fc0cce073369359fe266b3310

        const valorNumerico = converterValor(form.valor);

        if (!form.valor.trim()) {
        novosErros.valor = t("lancamento.informeValor");
        } else if (!Number.isFinite(valorNumerico) || valorNumerico <= 0) {
        novosErros.valor = t("lancamento.valorMaiorQueZero");
        }

        return novosErros;
    }

    async function enviar(event) {
        event.preventDefault();

        const novosErros = validar();
        setErros(novosErros);
        if (Object.keys(novosErros).length > 0) return;

        setSalvando(true);
        setErroEnvio("");

        try {
        await onSalvar({
            descricao: form.descricao.trim(),
            categoria: form.categoria,
            carteira: form.carteira,
            carteiraId: form.carteiraId,
            data: form.data,
            valor: converterValor(form.valor),
            comentario: form.comentario.trim(),
            recorrente: form.recorrente,
        });
        } catch (erro) {
        setErroEnvio(erro.message || t("lancamento.erroSalvarGasto"));
        setSalvando(false);
        }
    }

    return (
        <Modal titulo={editando ? t("lancamento.editarGasto") : t("lancamento.adicionarGasto")} onFechar={onFechar}>
        <form className={styles["gastos-form"]} onSubmit={enviar} noValidate>
            {seletorTipo && <div className={styles["gastos-form-campo-largo"]}>{seletorTipo}</div>}

            <div className={`form-group ${styles["gastos-form-campo-largo"]}`}>
            <label className="form-label" htmlFor="gasto-descricao">
                {t("lancamento.descricao")}
            </label>
            <input
                id="gasto-descricao"
                name="descricao"
                className="form-input"
                placeholder={t("lancamento.descricaoPlaceholderGasto")}
                value={form.descricao}
                onChange={alterarCampo}
                autoFocus
            />
            {erros.descricao && (
                <span className={styles["gastos-erro-campo"]}>{erros.descricao}</span>
            )}
            </div>

            <div className="form-group">
            <div className={styles["gastos-label-linha"]}>
                <label className="form-label" htmlFor="gasto-categoria">
                {t("lancamento.categoria")}
                </label>
                <button
                type="button"
                className={styles["gastos-link-gerenciar"]}
                onClick={() => setGerenciarAberto(true)}
                >
                <Settings2 size={14} aria-hidden="true" />
                {t("lancamento.gerenciar")}
                </button>
            </div>
            <SeletorOpcoes
                id="gasto-categoria"
                valor={form.categoria}
                opcoes={opcoesDeCategoria(categorias, IconeCategoria)}
                invalido={Boolean(erros.categoria)}
                onAlterar={(categoria) => {
                setForm((atual) => ({ ...atual, categoria }));
                setErros((atual) => ({ ...atual, categoria: undefined }));
                }}
                acaoFinal={{
                rotulo: t("lancamento.novaCategoria"),
                icone: <Plus size={16} aria-hidden="true" />,
                onClick: () => setCriandoCategoria(true),
                }}
            />
            {erros.categoria && (
                <span className={styles["gastos-erro-campo"]}>{erros.categoria}</span>
            )}
            </div>

            <div className="form-group">
            <label className="form-label" htmlFor="gasto-carteira">
<<<<<<< HEAD
                {t("lancamento.carteira")}
=======
                Método de pagamento
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
            </label>
            <SeletorOpcoes
                id="gasto-carteira"
                valor={form.carteiraId}
                opcoes={opcoesDeConta(opcoesCarteira)}
                desabilitado={semCarteiras}
                invalido={Boolean(erros.carteira)}
                onAlterar={(id) => {
                const opcao = opcoesCarteira.find((c) => c.id === id);
                setForm((atual) => ({
                    ...atual,
                    carteiraId: id,
                    carteira: opcao ? opcao.nome : "",
                }));
                setErros((atual) => ({ ...atual, carteira: undefined }));
                }}
            />
            {semCarteiras && (
                <span className={styles["gastos-erro-campo"]}>
<<<<<<< HEAD
                {t("lancamento.contaObrigatoriaGasto")}
=======
                Cadastre uma forma de pagamento na Carteira antes de registrar
                gastos.
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
                </span>
            )}
            {erros.carteira && (
                <span className={styles["gastos-erro-campo"]}>{erros.carteira}</span>
            )}
            </div>

            {/* Linha inteira, logo abaixo de Categoria e Carteira, para o nome caber. */}
            {criandoCategoria && (
            <div className={styles["gastos-form-campo-largo"]}>
                <NovaCategoriaRapida
                tipo={TIPO_GASTO}
                onCancelar={() => setCriandoCategoria(false)}
                onCriada={async (nome) => {
                    await carregarCategorias();
                    setForm((atual) => ({ ...atual, categoria: nome }));
                    setErros((atual) => ({ ...atual, categoria: undefined }));
                    setCriandoCategoria(false);
                }}
                />
            </div>
            )}

            <div className="form-group">
            <label className="form-label" htmlFor="gasto-valor">
                {t("lancamento.valorReais")}
            </label>
            <input
                id="gasto-valor"
                name="valor"
                className="form-input"
                inputMode="decimal"
                placeholder="0,00"
                value={form.valor}
                onChange={alterarCampo}
            />
            {erros.valor && (
                <span className={styles["gastos-erro-campo"]}>{erros.valor}</span>
            )}
            </div>

            <div className="form-group">
            <label className="form-label" htmlFor="gasto-data">
                {t("lancamento.data")}
            </label>
            <input
                id="gasto-data"
                name="data"
                type="date"
                className="form-input"
                value={form.data}
                onChange={alterarCampo}
            />
            {erros.data && (
                <span className={styles["gastos-erro-campo"]}>{erros.data}</span>
            )}
            </div>

            <div className={`form-group ${styles["gastos-form-campo-largo"]}`}>
            <label className="form-label" htmlFor="gasto-comentario">
                {t("lancamento.comentario")} <span className="texto-secundario">{t("lancamento.opcional")}</span>
            </label>
            <textarea
                id="gasto-comentario"
                name="comentario"
                className={`form-input ${styles["gastos-textarea"]}`}
                rows={3}
                maxLength={TAMANHO_MAX_COMENTARIO}
                placeholder={t("lancamento.comentarioPlaceholderGasto")}
                value={form.comentario}
                onChange={alterarCampo}
            />
            <span className={styles["gastos-contador"]}>
                {form.comentario.length}/{TAMANHO_MAX_COMENTARIO}
            </span>
            </div>

            <div className={styles["gastos-form-campo-largo"]}>
            {jaEhRecorrente ? (
                <p className={`mensagem mensagem-info ${styles["gastos-nota"]}`}>
                {t("lancamento.notaRecorrenteGasto")}
                </p>
            ) : (
                <label className={styles["gastos-check"]}>
                <input
                    type="checkbox"
                    name="recorrente"
                    checked={form.recorrente}
                    onChange={alterarCampo}
                />
                <span>
                    <strong>{t("lancamento.repetirTodoMes")}</strong>
                    <small>
                    {diaDaRecorrencia
                        ? t("lancamento.repetirDiaGasto", { dia: diaDaRecorrencia })
                        : t("lancamento.repetirMesGasto")}
                    {t("lancamento.podePausar")}
                    </small>
                </span>
                </label>
            )}
            </div>

            {erroEnvio && (
            <p
                className={`mensagem mensagem-erro ${styles["gastos-form-campo-largo"]}`}
                role="alert"
            >
                {erroEnvio}
            </p>
            )}

            <div
            className={`${styles["gastos-form-acoes"]} ${styles["gastos-form-campo-largo"]}`}
            >
            <button type="button" className="btn btn-secundario" onClick={onFechar}>
                {t("comum.cancelar")}
            </button>

            <button type="submit" className="btn btn-primario" disabled={salvando || semCarteiras}>
                {salvando ? t("comum.salvando") : editando ? t("lancamento.salvarAlteracoes") : t("lancamento.adicionar")}
            </button>
            </div>
        </form>

        {gerenciarAberto && (
            <GerenciarCategorias
            tipo={TIPO_GASTO}
            onFechar={() => setGerenciarAberto(false)}
            onAlterado={carregarCategorias}
            />
        )}
        </Modal>
    );
    }
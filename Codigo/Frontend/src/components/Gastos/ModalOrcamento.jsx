    import { useState } from "react";
    import { useTranslation } from "react-i18next";

    import { converterValor, valorParaTexto } from "../../utils/Gastosutils";
    import Modal from "./Modal";
    import styles from "../../pages/Gastos/Gastos.module.css";

    export default function ModalOrcamento({ orcamentoAtual, mesExtenso, onFechar, onSalvar }) {
    const { t } = useTranslation();
    const [valor, setValor] = useState(orcamentoAtual > 0 ? valorParaTexto(orcamentoAtual) : "");
    const [erro, setErro] = useState("");
    const [salvando, setSalvando] = useState(false);

    async function salvar(novoValor) {
        setSalvando(true);
        setErro("");

        try {
        await onSalvar(novoValor);
        } catch (e) {
        setErro(e.message || t("orcamento.erroSalvar"));
        setSalvando(false);
        }
    }

    function enviar(event) {
        event.preventDefault();

        const numero = converterValor(valor);

        if (!valor.trim() || !Number.isFinite(numero) || numero <= 0) {
        setErro(t("orcamento.informeValorMaior"));
        return;
        }

        salvar(numero);
    }

    return (
        <Modal titulo={t("orcamento.titulo")} onFechar={onFechar} largura={440}>
        <form className={styles["gastos-form-coluna"]} onSubmit={enviar} noValidate>
            <p className="texto-secundario texto-pequeno">
            {t("orcamento.modalTexto", {
                mes: mesExtenso
                ? t("orcamento.modalMesEspecifico", { mes: mesExtenso })
                : t("orcamento.modalMesAtual"),
            })}
            </p>

            <div className="form-group">
            <label className="form-label" htmlFor="orcamento-valor">
                {t("orcamento.valorReais")}
            </label>
            <input
                id="orcamento-valor"
                className="form-input"
                inputMode="decimal"
                placeholder="2.000,00"
                value={valor}
                onChange={(event) => {
                setValor(event.target.value);
                setErro("");
                }}
                autoFocus
            />
            </div>

            {erro && (
            <p className="mensagem mensagem-erro" role="alert">
                {erro}
            </p>
            )}

            <div className={styles["gastos-form-acoes"]}>
            {orcamentoAtual > 0 && (
                <button
                type="button"
                className={`btn btn-secundario ${styles["gastos-acao-esquerda"]}`}
                onClick={() => salvar(0)}
                disabled={salvando}
                >
                {t("orcamento.removerOrcamento")}
                </button>
            )}

            <button type="button" className="btn btn-secundario" onClick={onFechar}>
                {t("comum.cancelar")}
            </button>

            <button type="submit" className="btn btn-primario" disabled={salvando}>
                {salvando ? t("comum.salvando") : t("comum.salvar")}
            </button>
            </div>
        </form>
        </Modal>
    );
    }
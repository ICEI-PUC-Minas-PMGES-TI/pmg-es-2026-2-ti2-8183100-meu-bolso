    import { useState } from "react";
    import { useTranslation } from "react-i18next";

    import { formatarData, formatarMoeda } from "../../utils/Gastosutils";
    import { TAMANHO_MAX_COMENTARIO } from "../../pages/Gastos/Constantes";
    import Modal from "./Modal";
    import styles from "../../pages/Gastos/Gastos.module.css";

    /** Mostra o comentário do gasto já em modo de edição (visualizar = ler o campo). */
    export default function ModalComentario({ gasto, onFechar, onSalvar }) {
    const { t } = useTranslation();
    const [texto, setTexto] = useState(gasto.comentario ?? "");
    const [erro, setErro] = useState("");
    const [salvando, setSalvando] = useState(false);

    async function salvar(novoTexto) {
        setSalvando(true);
        setErro("");

        try {
        await onSalvar(novoTexto);
        } catch (e) {
        setErro(e.message || t("comentario.erroSalvar"));
        setSalvando(false);
        }
    }

    return (
        <Modal titulo={t("comentario.titulo")} onFechar={onFechar} largura={460}>
        <p className={styles["gastos-comentario-contexto"]}>
            <strong>{gasto.descricao}</strong>
            <span className="texto-secundario">
            {formatarData(gasto.data)} · {formatarMoeda(gasto.valor)}
            </span>
        </p>

        <form
            className={styles["gastos-form-coluna"]}
            onSubmit={(event) => {
            event.preventDefault();
            salvar(texto.trim());
            }}
        >
            <div className="form-group">
            <label className="form-label" htmlFor="comentario-texto">
                {t("comentario.observacao")}
            </label>
            <textarea
                id="comentario-texto"
                className={`form-input ${styles["gastos-textarea"]}`}
                rows={4}
                maxLength={TAMANHO_MAX_COMENTARIO}
                value={texto}
                onChange={(event) => setTexto(event.target.value)}
                autoFocus
            />
            <span className={styles["gastos-contador"]}>
                {texto.length}/{TAMANHO_MAX_COMENTARIO}
            </span>
            </div>

            {erro && (
            <p className="mensagem mensagem-erro" role="alert">
                {erro}
            </p>
            )}

            <div className={styles["gastos-form-acoes"]}>
            {gasto.comentario && (
                <button
                type="button"
                className={`btn btn-secundario ${styles["gastos-acao-esquerda"]}`}
                onClick={() => salvar("")}
                disabled={salvando}
                >
                {t("comentario.remover")}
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
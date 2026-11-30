
import { useState } from "react";
import { X, Trash2 } from "lucide-react";
import { useTranslation } from "react-i18next";
import styles from "./ModalNovaMeta.module.css";
import { ehMetaInvestimento } from "../../pages/EvolucaoFinanceira/dados";
import { converterValor } from "../ReservaEmergencia/reserva";

/**
 * Modal para criar ou editar uma meta.
 *
 * Segue o modelo de dados (ver Documentacao/ModeloDeDados.md, coleção
 * "metas"): nome, valorAlvo, valorAtual, prazo e prioridade
 * ("alta" | "media" | "baixa").
 *
 * - Criação: sem `metaParaEditar`. A meta nova nasce com valorAtual = 0.
 * - Edição: com `metaParaEditar`, o formulário vem preenchido e permite
 *   alterar os atributos básicos (nome, valor-alvo, prazo, prioridade).
 *   O valor já guardado (valorAtual) é preservado sem alteração — ele
 *   só deve mudar via aportes.
 *
 * Ainda sem integração com o back-end: o onSalvar devolve o objeto da
 * meta montado para o componente pai guardar no estado local.
 *
 * props:
 *  - aberto: boolean
 *  - metaParaEditar: meta | null — quando presente, entra em modo edição
 *  - onFechar: fecha o modal
 *  - onSalvar: (meta) => void — recebe a meta montada
 *  - onExcluir: (meta) => void — exclui a meta (só aparece no modo edição)
 */
const formInicial = {
	nome: "",
	valorAlvo: "",
	prazo: "",
	prioridade: "media",
	investimento: false,
};

/** Monta o estado inicial do formulário a partir de uma meta existente. */
function formDaMeta(meta) {
	if (!meta) return formInicial;
	return {
		nome: meta.nome ?? "",
		valorAlvo: meta.valorAlvo != null ? String(meta.valorAlvo) : "",
		prazo: meta.prazo ?? "",
		prioridade: meta.prioridade ?? "media",
		// Meta antiga (investimento null): assume a classificação atual pelo nome.
		investimento:
			meta.investimento != null ? meta.investimento : ehMetaInvestimento(meta),
	};
}

function ModalNovaMeta({ aberto, metaParaEditar, onFechar, onSalvar, onExcluir }) {
	const { t } = useTranslation();
	const editando = Boolean(metaParaEditar);

	const [form, setForm] = useState(() => formDaMeta(metaParaEditar));
	const [erro, setErro] = useState("");

	if (!aberto) return null;

	function fecharResetando() {
		setForm(formInicial);
		setErro("");
		onFechar();
	}

	function atualizar(campo, valor) {
		setForm((f) => ({ ...f, [campo]: valor }));
	}

	// Exclui a meta em edição, após confirmação (ação destrutiva).
	function handleExcluir() {
		const confirmado = window.confirm(
			t("metas.confirmarExcluir", { nome: metaParaEditar.nome })
		);
		if (!confirmado) return;
		if (onExcluir) onExcluir(metaParaEditar);
		fecharResetando();
	}

	function handleSubmit(e) {
		e.preventDefault();

		const nome = form.nome.trim();
		const valorAlvo = converterValor(form.valorAlvo);

		if (!nome) {
			setErro(t("metas.modal.erroNome"));
			return;
		}
		if (valorAlvo == null || valorAlvo <= 0) {
			setErro(t("metas.modal.erroValorAlvo"));
			return;
		}

		// O valor já guardado (valorAtual) não é editável por aqui: só muda
		// via aportes. Na criação nasce 0; na edição, preserva o valor atual.
		const valorAtual = editando ? metaParaEditar.valorAtual ?? 0 : 0;

		const meta = {
			...(metaParaEditar ?? {}),
			nome,
			valorAlvo,
			valorAtual,
			prazo: form.prazo || null,
			prioridade: form.prioridade,
			investimento: form.investimento,
		};

		if (onSalvar) onSalvar(meta);
		fecharResetando();
	}

	return (
		<div className={styles.overlay} onClick={fecharResetando}>
			<div
				className={styles.modal}
				role="dialog"
				aria-modal="true"
				aria-label={editando ? t("metas.editarMeta") : t("metas.novaMeta")}
				onClick={(e) => e.stopPropagation()}
			>
				<header className={styles.cabecalho}>
					<h2>{editando ? t("metas.editarMeta") : t("metas.novaMeta")}</h2>
					<button
						className={styles.botaoFechar}
						type="button"
						onClick={fecharResetando}
						aria-label={t("comum.fechar")}
					>
						<X size={20} />
					</button>
				</header>

				<form className={styles.form} onSubmit={handleSubmit}>
					<div className={styles.campo}>
						<label htmlFor="nome">{t("metas.modal.nome")}</label>
						<input
							id="nome"
							type="text"
							placeholder={t("metas.modal.nomePlaceholder")}
							value={form.nome}
							onChange={(e) => atualizar("nome", e.target.value)}
						/>
					</div>

					<div className={styles.campo}>
						<label htmlFor="valorAlvo">{t("metas.modal.valorAlvo")}</label>
						<input
							id="valorAlvo"
							type="text"
							inputMode="decimal"
							placeholder={t("metas.modal.placeholderValor")}
							value={form.valorAlvo}
							onChange={(e) => atualizar("valorAlvo", e.target.value)}
						/>
					</div>

					<div className={styles.campo}>
						<label htmlFor="prazo">{t("metas.modal.prazo")}</label>
						<input
							id="prazo"
							type="date"
							value={form.prazo}
							onChange={(e) => atualizar("prazo", e.target.value)}
						/>
					</div>

					<div className={styles.campo}>
						<label htmlFor="prioridade">{t("metas.modal.prioridade")}</label>
						<select
							id="prioridade"
							value={form.prioridade}
							onChange={(e) => atualizar("prioridade", e.target.value)}
						>
							<option value="alta">{t("metas.prioridade.alta")}</option>
							<option value="media">{t("metas.prioridade.media")}</option>
							<option value="baixa">{t("metas.prioridade.baixa")}</option>
						</select>
					</div>

					<div className={styles.campo}>
						<label className={styles.checkbox} htmlFor="investimento">
							<input
								id="investimento"
								type="checkbox"
								checked={form.investimento}
								onChange={(e) => atualizar("investimento", e.target.checked)}
							/>
							{t("metas.modal.investimento")}
						</label>
						<small className={styles.ajuda}>
							{t("metas.modal.investimentoAjuda")}
						</small>
					</div>

					{erro && <p className={styles.erro}>{erro}</p>}

					<div className={styles.formAcoes}>
						{/* Excluir só no modo edição; fica à esquerda, separado. */}
						{editando && onExcluir && (
							<button
								type="button"
								className={styles.btnExcluir}
								onClick={handleExcluir}
							>
								<Trash2 size={16} aria-hidden="true" />
								{t("comum.excluir")}
							</button>
						)}

						<div className={styles.formAcoesDireita}>
							<button
								type="button"
								className={styles.btnVoltar}
								onClick={fecharResetando}
							>
								{t("comum.cancelar")}
							</button>
							<button type="submit" className={styles.btnSalvar}>
								{editando
									? t("metas.modal.salvarAlteracoes")
									: t("comum.salvar")}
							</button>
						</div>
					</div>
				</form>
			</div>
		</div>
	);
}

export default ModalNovaMeta;

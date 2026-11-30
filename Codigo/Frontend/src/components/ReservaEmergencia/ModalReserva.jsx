
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { X, Trash2, TriangleAlert } from "lucide-react";

import i18n from "../../i18n";
import { obterSugestaoReserva } from "../../service/Api";
import {
	HORIZONTES,
	HORIZONTE_PADRAO,
	TEXTO_BASE,
	TIPO_RESERVA,
	converterValor,
	formatarMoeda,
	nomePadrao,
	rotuloHorizonte,
	textoCobertura,
} from "./reserva";
import styles from "./ReservaEmergencia.module.css";

/**
 * Configuração (criação) e edição da reserva de emergência.
 *
 * Ordem do formulário:
 *  1. nome (padrão "Reserva de emergência");
 *  2. "quanto você gasta por mês?" — só quando não há dados para estimar;
 *  3. como definir o mínimo:
 *     - automático: escolhe por quanto tempo a reserva deve sustentar
 *       (3, 6 meses ou 1 ano), vendo o mínimo de cada opção lado a lado;
 *     - definir eu mesmo: digita o valor. O período some (o mínimo não
 *       depende dele), e a tela mostra a sugestão para comparar, quanto o
 *       valor cobre de gastos e um aviso se ele cobrir menos de 3 meses.
 *
 * O valor guardado não é editável aqui: só muda por depósito e retirada.
 *
 * props:
 *  - reserva: meta existente (edição) ou null (configuração)
 *  - onFechar: fecha o modal
 *  - onSalvar: async (corpo) => void — corpo pronto para a API; erros
 *    lançados aparecem no próprio modal
 *  - onExcluir: (reserva) => void — só na edição
 */
function ModalReserva({ reserva, onFechar, onSalvar, onExcluir }) {
	const { t } = useTranslation();
	const editando = Boolean(reserva);

	const [nome, setNome] = useState(reserva?.nome ?? nomePadrao());
	const [horizonte, setHorizonte] = useState(reserva?.horizonteMeses ?? HORIZONTE_PADRAO);
	const [automatico, setAutomatico] = useState(reserva ? reserva.minimoAutomatico !== false : true);
	const [valorMinimo, setValorMinimo] = useState(
		reserva && reserva.minimoAutomatico === false && reserva.valorMinimo != null
			? String(reserva.valorMinimo)
			: "",
	);
	const [custoTexto, setCustoTexto] = useState(
		reserva?.custoMensalInformado != null ? String(reserva.custoMensalInformado) : "",
	);
	// Custo informado já aplicado na sugestão (o campo só recalcula ao confirmar).
	const [custoAplicado, setCustoAplicado] = useState(
		reserva?.custoMensalInformado != null ? Number(reserva.custoMensalInformado) : undefined,
	);

	const [sugestao, setSugestao] = useState(null);
	const [erroSugestao, setErroSugestao] = useState("");
	const [erro, setErro] = useState("");
	const [salvando, setSalvando] = useState(false);

	// Busca a sugestão ao abrir e sempre que o custo informado muda.
	useEffect(() => {
		let ativo = true;
		obterSugestaoReserva(custoAplicado)
			.then((s) => {
				if (!ativo) return;
				setSugestao(s);
				setErroSugestao("");
			})
			.catch((e) => {
				if (ativo) {
					setErroSugestao(e.message || i18n.t("metas.reserva.modal.erroSugestao"));
				}
			});
		return () => {
			ativo = false;
		};
	}, [custoAplicado]);

	const semDados = sugestao?.base === "sem_dados";
	const pedirCusto = semDados || sugestao?.base === "informado";
	const valorDaOpcao = (meses) => sugestao?.opcoes?.find((o) => o.meses === meses)?.valor;

	// Modo manual: prévia de cobertura e aviso abaixo de 3 meses.
	const minimoDigitado = converterValor(valorMinimo);
	const custoMensal = Number(sugestao?.custoMensal ?? 0);
	const coberturaManual = textoCobertura(minimoDigitado, custoMensal);
	const minimoTresMeses = valorDaOpcao(3);
	const abaixoDeTresMeses =
		minimoDigitado > 0 && minimoTresMeses != null && minimoDigitado < Number(minimoTresMeses);

	function aplicarCusto() {
		const valor = converterValor(custoTexto);
		if (valor == null || valor <= 0) {
			setErro(t("metas.reserva.modal.erroCusto"));
			return;
		}
		setErro("");
		setCustoAplicado(valor);
	}

	async function handleSubmit(e) {
		e.preventDefault();
		const nomeLimpo = nome.trim();
		if (!nomeLimpo) {
			setErro(t("metas.reserva.modal.erroNome"));
			return;
		}

		if (!automatico && !(minimoDigitado > 0)) {
			setErro(t("metas.reserva.modal.erroMinimo"));
			return;
		}
		// Automático sem nenhuma base: não há como calcular o mínimo.
		if (automatico && semDados) {
			setErro(t("metas.reserva.modal.erroSemBase"));
			return;
		}

		setErro("");
		setSalvando(true);
		try {
			await onSalvar({
				nome: nomeLimpo,
				prioridade: "alta",
				tipo: TIPO_RESERVA,
				horizonteMeses: horizonte,
				minimoAutomatico: automatico,
				valorMinimo: automatico ? null : minimoDigitado,
				custoMensalInformado: custoAplicado ?? null,
			});
		} catch (err) {
			setErro(err.message || t("metas.reserva.modal.erroSalvar"));
			setSalvando(false);
		}
	}

	function handleExcluir() {
		const confirmado = window.confirm(
			t("metas.reserva.modal.confirmarExcluir", { nome: reserva.nome }),
		);
		if (confirmado) onExcluir(reserva);
	}

	const temSaldo = Number(reserva?.valorAtual ?? 0) > 0;

	return (
		<div className={styles.overlay} onClick={onFechar}>
			<div
				className={styles.modal}
				role="dialog"
				aria-modal="true"
				aria-labelledby="titulo-modal-reserva"
				onClick={(e) => e.stopPropagation()}
			>
				<header className={styles.cabecalho}>
					<div>
						<h2 id="titulo-modal-reserva">
							{editando
								? t("metas.reserva.modal.editar")
								: t("metas.reserva.modal.configurar")}
						</h2>
						<p>{t("metas.reserva.modal.descricao")}</p>
					</div>
					<button
						className={styles.botaoFechar}
						type="button"
						onClick={onFechar}
						aria-label={t("comum.fechar")}
					>
						<X size={20} />
					</button>
				</header>

				<form className={styles.form} onSubmit={handleSubmit}>
					<div className={styles.campo}>
						<label htmlFor="nome-reserva">{t("metas.reserva.modal.nome")}</label>
						<input
							id="nome-reserva"
							type="text"
							maxLength={120}
							value={nome}
							onChange={(e) => setNome(e.target.value)}
						/>
					</div>

					{pedirCusto && (
						<div className={styles.campo}>
							<label htmlFor="custo-reserva">
								{t("metas.reserva.modal.custoPergunta")}
							</label>
							<div className={styles.linhaInline}>
								<input
									id="custo-reserva"
									type="text"
									inputMode="decimal"
									placeholder={t("metas.reserva.modal.placeholderValor")}
									value={custoTexto}
									onChange={(e) => setCustoTexto(e.target.value)}
								/>
								<button
									type="button"
									className="btn btn-secundario"
									onClick={aplicarCusto}
								>
									{t("metas.reserva.modal.calcular")}
								</button>
							</div>
							<span className={styles.ajuda}>
								{t("metas.reserva.modal.custoAjuda")}
							</span>
						</div>
					)}

					<fieldset className={styles.campo}>
						<legend className={styles.legenda}>
							{t("metas.reserva.modal.comoDefinir")}
						</legend>
						<div className={styles.modos}>
							<label className={styles.modo}>
								<input
									type="radio"
									name="modo-minimo"
									checked={automatico}
									onChange={() => setAutomatico(true)}
								/>
								<span>
									{t("metas.reserva.modal.automatico")}
									<small>{t("metas.reserva.modal.automaticoAjuda")}</small>
								</span>
							</label>
							<label className={styles.modo}>
								<input
									type="radio"
									name="modo-minimo"
									checked={!automatico}
									onChange={() => setAutomatico(false)}
								/>
								<span>
									{t("metas.reserva.modal.manual")}
									<small>{t("metas.reserva.modal.manualAjuda")}</small>
								</span>
							</label>
						</div>
					</fieldset>

					{automatico ? (
						<fieldset className={styles.campo}>
							<legend className={styles.legenda}>
								{t("metas.reserva.modal.quantoTempo")}
							</legend>
							<div className={styles.opcoes}>
								{HORIZONTES.map((h) => {
									const valor = valorDaOpcao(h.meses);
									return (
										<label key={h.meses} className={styles.opcao}>
											<input
												type="radio"
												name="horizonte"
												value={h.meses}
												checked={horizonte === h.meses}
												onChange={() => setHorizonte(h.meses)}
											/>
											<span className={styles.opcaoRotulo}>{t(h.rotulo)}</span>
											<span className={styles.opcaoValor}>
												{valor != null ? formatarMoeda(valor) : "—"}
											</span>
											<span className={styles.opcaoDica}>{t(h.dica)}</span>
										</label>
									);
								})}
							</div>
							{erroSugestao ? (
								<span className={styles.ajuda}>{erroSugestao}</span>
							) : sugestao && !semDados ? (
								<span className={styles.ajuda}>
									{t("metas.reserva.modal.calculadoCom", {
										base: TEXTO_BASE[sugestao.base]
											? t(TEXTO_BASE[sugestao.base])
											: "",
									})}
									{sugestao.custoMensal != null &&
										t("metas.reserva.modal.porMes", {
											valor: formatarMoeda(sugestao.custoMensal),
										})}
									.
								</span>
							) : null}
						</fieldset>
					) : (
						<div className={styles.campo}>
							<label htmlFor="minimo-reserva">
								{t("metas.reserva.modal.valorMinimo")}
							</label>
							<input
								id="minimo-reserva"
								type="text"
								inputMode="decimal"
								placeholder={t("metas.reserva.modal.placeholderValor")}
								value={valorMinimo}
								onChange={(e) => setValorMinimo(e.target.value)}
							/>
							{valorDaOpcao(HORIZONTE_PADRAO) != null && (
								<span className={styles.ajuda}>
									{t("metas.reserva.modal.sugestaoPara", {
										periodo: rotuloHorizonte(HORIZONTE_PADRAO),
										valor: formatarMoeda(valorDaOpcao(HORIZONTE_PADRAO)),
									})}
									{coberturaManual &&
										t("metas.reserva.modal.coberturaManual", {
											cobertura: coberturaManual,
										})}
								</span>
							)}
							{abaixoDeTresMeses && (
								<p
									className={`${styles.aviso} ${styles["aviso-alerta"]}`}
									role="status"
								>
									<TriangleAlert size={18} aria-hidden="true" />
									<span>
										{t("metas.reserva.modal.abaixoTres", {
											so: coberturaManual
												? t("metas.reserva.modal.abaixoTresSo", {
														cobertura: coberturaManual,
													})
												: "",
											valor: formatarMoeda(minimoTresMeses),
										})}
									</span>
								</p>
							)}
						</div>
					)}

					{erro && <p className={styles.erro}>{erro}</p>}

					{editando && temSaldo && (
						<span className={styles.ajuda}>
							{t("metas.reserva.modal.excluirAjuda")}
						</span>
					)}

					<div className={styles.rodapeModal}>
						{editando && onExcluir && (
							<button
								type="button"
								className={styles.btnExcluir}
								onClick={handleExcluir}
								disabled={temSaldo}
								title={
									temSaldo
										? t("metas.reserva.modal.excluirTitle")
										: undefined
								}
							>
								<Trash2 size={16} aria-hidden="true" />
								{t("comum.excluir")}
							</button>
						)}
						<div className={styles.rodapeDireita}>
							<button
								type="button"
								className="btn btn-secundario"
								onClick={onFechar}
							>
								{t("comum.cancelar")}
							</button>
							<button
								type="submit"
								className="btn btn-primario"
								disabled={salvando}
							>
								{salvando
									? t("comum.salvando")
									: editando
										? t("metas.modal.salvarAlteracoes")
										: t("metas.reserva.modal.criar")}
							</button>
						</div>
					</div>
				</form>
			</div>
		</div>
	);
}

export default ModalReserva;


import { useEffect, useState } from "react";
import { X, ArrowDownCircle, ArrowUpCircle } from "lucide-react";
import { useTranslation } from "react-i18next";

import { listarCarteirasComSaldo } from "../../service/carteirasStorage";
import { converterValor, formatarMoeda } from "../ReservaEmergencia/reserva";
import styles from "./ModalMovimentarMeta.module.css";

/**
 * Modal para movimentar o valor guardado de uma meta, sempre vinculado a
 * uma carteira (conta).
 *
 *  - Depósito: o dinheiro SAI da carteira e ENTRA na meta
 *    (carteira.saldo -= valor; meta.valorAtual += valor).
 *  - Retirada: o dinheiro ENTRA na carteira e SAI da meta
 *    (carteira.saldo += valor; meta.valorAtual -= valor).
 *
 * Segue o modelo de dados (ver Documentacao/ModeloDeDados.md): no back-end
 * cada movimentação vira uma `transacao` com `metaId` e `carteiraId`, e os
 * saldos são recalculados. Enquanto não há back-end, o modal devolve o
 * resultado para o componente pai aplicar no estado/localStorage.
 *
 * props:
 *  - aberto: boolean
 *  - meta: a meta que será movimentada (usa nome e valorAtual)
 *  - onFechar: fecha o modal
 *  - onConfirmar: (meta, { tipo, valor, titulo, novoValorAtual, carteiraId }) => void
 */

function ModalMovimentarMeta({ aberto, meta, onFechar, onConfirmar }) {
	const { t } = useTranslation();

	// "deposito" soma ao valor guardado; "retirada" subtrai.
	const [tipo, setTipo] = useState("deposito");
	const [valor, setValor] = useState("");
	const [titulo, setTitulo] = useState("");
	const [carteiraId, setCarteiraId] = useState("");
	const [erro, setErro] = useState("");

	// Carteiras com saldo (contas) disponíveis como
	// origem/destino da movimentação. Carregadas da API ao montar o modal.
	const [carteiras, setCarteiras] = useState([]);
	// Começa em true: o efeito abaixo roda uma vez, ao montar o modal.
	const [carregandoCarteiras, setCarregandoCarteiras] = useState(true);

	useEffect(() => {
		let ativo = true;
		listarCarteirasComSaldo()
			.then((lista) => {
				if (ativo) setCarteiras(lista);
			})
			.finally(() => {
				if (ativo) setCarregandoCarteiras(false);
			});
		return () => {
			ativo = false;
		};
	}, []);

	if (!aberto || !meta) return null;

	const valorAtual = meta.valorAtual ?? 0;
	const carteiraSelecionada = carteiras.find((c) => c.id === carteiraId) || null;

	function fecharResetando() {
		setTipo("deposito");
		setValor("");
		setTitulo("");
		setCarteiraId("");
		setErro("");
		onFechar();
	}

	function handleSubmit(e) {
		e.preventDefault();

		if (!carteiraId) {
			setErro(t("metas.movimentarModal.erroConta"));
			return;
		}

		const valorNum = converterValor(valor);

		if (valorNum == null || valorNum <= 0) {
			setErro(t("metas.movimentarModal.erroValor"));
			return;
		}

		if (tipo === "deposito") {
			// Sai da carteira, entra na meta: carteira precisa ter saldo.
			if (carteiraSelecionada && valorNum > carteiraSelecionada.saldo) {
				setErro(t("metas.movimentarModal.erroSaldo"));
				return;
			}
		} else {
			// Retirada: sai da meta, entra na carteira: a meta precisa ter valor.
			if (valorNum > valorAtual) {
				setErro(t("metas.movimentarModal.erroRetirada"));
				return;
			}
		}

		const novoValorAtual =
			tipo === "deposito" ? valorAtual + valorNum : valorAtual - valorNum;

		if (onConfirmar) {
			onConfirmar(meta, {
				tipo,
				valor: valorNum,
				titulo: titulo.trim(),
				novoValorAtual,
				carteiraId,
			});
		}
		fecharResetando();
	}

	return (
		<div className={styles.overlay} onClick={fecharResetando}>
			<div
				className={styles.modal}
				role="dialog"
				aria-modal="true"
				aria-label={t("metas.movimentarModal.titulo")}
				onClick={(e) => e.stopPropagation()}
			>
				<header className={styles.cabecalho}>
					<h2>{t("metas.movimentarModal.titulo")}</h2>
					<button
						className={styles.botaoFechar}
						type="button"
						onClick={fecharResetando}
						aria-label={t("comum.fechar")}
					>
						<X size={20} />
					</button>
				</header>

				<p className={styles.resumo}>
					<span className="texto-secundario texto-pequeno">
						{t("metas.movimentarModal.guardado", { nome: meta.nome })}
					</span>
					<strong>{formatarMoeda(valorAtual)}</strong>
				</p>

				<form className={styles.form} onSubmit={handleSubmit}>
					{/* Seletor de tipo de movimentação */}
					<div
						className={styles.tipoSeletor}
						role="group"
						aria-label={t("metas.movimentarModal.tipoAria")}
					>
						<button
							type="button"
							className={`${styles.tipoBotao} ${
								tipo === "deposito" ? styles.tipoAtivoDeposito : ""
							}`}
							onClick={() => setTipo("deposito")}
							aria-pressed={tipo === "deposito"}
						>
							<ArrowUpCircle size={18} aria-hidden="true" />
							{t("metas.movimentarModal.depositar")}
						</button>
						<button
							type="button"
							className={`${styles.tipoBotao} ${
								tipo === "retirada" ? styles.tipoAtivoRetirada : ""
							}`}
							onClick={() => setTipo("retirada")}
							aria-pressed={tipo === "retirada"}
						>
							<ArrowDownCircle size={18} aria-hidden="true" />
							{t("metas.movimentarModal.retirar")}
						</button>
					</div>

					{/* Carteira vinculada */}
					<div className={styles.campo}>
						<label htmlFor="carteira">
							{tipo === "deposito"
								? t("metas.movimentarModal.deQualConta")
								: t("metas.movimentarModal.paraQualConta")}
						</label>
						{carregandoCarteiras ? (
							<p className={styles.aviso}>
								{t("metas.movimentarModal.carregandoCarteiras")}
							</p>
						) : carteiras.length === 0 ? (
							<p className={styles.aviso}>
								{t("metas.movimentarModal.nenhumaConta")}
							</p>
						) : (
							<select
								id="carteira"
								value={carteiraId}
								onChange={(e) => setCarteiraId(e.target.value)}
							>
								<option value="">
									{t("metas.movimentarModal.selecioneConta")}
								</option>
								{carteiras.map((c) => (
									<option key={c.id} value={c.id}>
										{c.nome} · {formatarMoeda(c.saldo)}
									</option>
								))}
							</select>
						)}
					</div>

					<div className={styles.campo}>
						<label htmlFor="tituloMovimento">
							{t("metas.movimentarModal.titulo2")}
						</label>
						<input
							id="tituloMovimento"
							type="text"
							placeholder={
								tipo === "deposito"
									? t("metas.movimentarModal.placeholderDeposito")
									: t("metas.movimentarModal.placeholderRetirada")
							}
							value={titulo}
							onChange={(e) => setTitulo(e.target.value)}
						/>
					</div>

					<div className={styles.campo}>
						<label htmlFor="valorMovimento">
							{t("metas.movimentarModal.valor")}
						</label>
						<input
							id="valorMovimento"
							type="text"
							inputMode="decimal"
							placeholder={t("metas.modal.placeholderValor")}
							value={valor}
							onChange={(e) => setValor(e.target.value)}
						/>
					</div>

					{erro && <p className={styles.erro}>{erro}</p>}

					<div className={styles.formAcoes}>
						<button
							type="button"
							className={styles.btnVoltar}
							onClick={fecharResetando}
						>
							{t("comum.cancelar")}
						</button>
						<button
							type="submit"
							className={styles.btnSalvar}
							disabled={carregandoCarteiras || carteiras.length === 0}
						>
							{tipo === "deposito"
								? t("metas.movimentarModal.depositar")
								: t("metas.movimentarModal.retirar")}
						</button>
					</div>
				</form>
			</div>
		</div>
	);
}

export default ModalMovimentarMeta;

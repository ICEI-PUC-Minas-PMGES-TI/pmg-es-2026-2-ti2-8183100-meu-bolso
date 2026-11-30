
import { useState } from "react";
import {
	X,
	MoreVertical,
	Pencil,
	Trash2,
	ArrowRight,
	Target,
	ShieldCheck,
} from "lucide-react";
import { useTranslation } from "react-i18next";

import { ROTULO_PRIORIDADE } from "../../pages/Metas/ordenacaoMetas";
import {
	coberturaDaReserva,
	ehReserva,
	formatarMoeda,
	progressoReserva,
	rotuloHorizonte,
} from "../ReservaEmergencia/reserva";
import { dataCompleta, dataCurta } from "../../utils/DatasMeta";
import styles from "./PainelDetalhesMeta.module.css";

/**
 * Painel lateral de detalhes de uma META (abre pela direita).
 *
 * Segue a mesma linha visual do PainelDetalhes usado na página Carteiras:
 * resumo da meta + movimentações recentes + botão "Ver todas as
 * movimentações".
 *
 * O modelo de dados (ver Documentacao/ModeloDeDados.md, coleção "metas")
 * define: nome, valorAlvo, valorAtual, prazo e prioridade. O progresso é
 * valorAtual / valorAlvo. Na reserva de emergência (tipo "reserva") não há
 * valor-alvo: o progresso é até o valor mínimo, e o painel mostra o mínimo,
 * quanto falta (ou sobra) e quantos meses de gastos o valor cobre.
 *
 * props:
 *  - meta: objeto da meta selecionada (ou null = fechado)
 *  - movimentacoes: histórico da meta (mais recente primeiro)
 *  - onFechar: fecha o painel
 *  - onEditar, onExcluir: callbacks de ação
 *  - onVerTodas: callback opcional ao expandir "ver todas" (apenas informativo)
 */

const QTD_RECENTES = 3;

/** Percentual de progresso (0 a 100). */
function calcularProgresso(valorAtual, valorAlvo) {
	if (!valorAlvo || valorAlvo <= 0) return 0;
	const percentual = (valorAtual / valorAlvo) * 100;
	return Math.min(Math.max(percentual, 0), 100);
}

/** Formata a data-alvo (YYYY-MM-DD) no idioma atual, sem problema de fuso. */
function formatarPrazo(prazo) {
	return prazo ? dataCompleta(prazo) : null;
}

function PainelDetalhesMeta({
	meta,
	movimentacoes = [],
	onFechar,
	onEditar,
	onExcluir,
	onVerTodas,
}) {
	const { t } = useTranslation();

	const [menuAberto, setMenuAberto] = useState(false);
	const [mostrarTodas, setMostrarTodas] = useState(false);
	const aberto = Boolean(meta);

	// O painel fica sempre montado (anima via classe, como o PainelDetalhes
	// da página Carteiras). Ao fechar, reinicia o estado interno aqui — sem
	// useEffect — para a próxima meta abrir "limpa".
	function fechar() {
		setMenuAberto(false);
		setMostrarTodas(false);
		onFechar?.();
	}

	// A reserva de emergência não tem valor-alvo: o progresso é até o mínimo.
	const reserva = ehReserva(meta);
	const progresso = !meta
		? 0
		: reserva
			? progressoReserva(meta)
			: calcularProgresso(meta.valorAtual, meta.valorAlvo);
	const prazoFormatado = meta ? formatarPrazo(meta.prazo) : null;
	const minimo = Number(meta?.valorMinimo ?? 0);
	const diferencaMinimo = Number(meta?.valorAtual ?? 0) - minimo;

	const temMais = movimentacoes.length > QTD_RECENTES;
	const listaVisivel = mostrarTodas
		? movimentacoes
		: movimentacoes.slice(0, QTD_RECENTES);

	return (
		<>
			{/* fundo escurecido */}
			<div
				className={`${styles.overlay} ${aberto ? styles.overlayVisivel : ""}`}
				onClick={fechar}
				aria-hidden="true"
			/>

			<aside
				className={`${styles.painel} ${aberto ? styles.painelAberto : ""}`}
				role="dialog"
				aria-modal="true"
				aria-label={
					meta
						? t("metas.painel.detalhesDe", { nome: meta.nome })
						: t("metas.painel.detalhes")
				}
			>
				{meta && (
					<>
						{/* Cabeçalho */}
						<header className={styles.cabecalho}>
							<button
								className={styles.botaoFechar}
								type="button"
								onClick={fechar}
								aria-label={t("metas.painel.fecharPainel")}
							>
								<X size={20} />
							</button>

							<div className={styles.cabecalhoTexto}>
								<strong className={styles.titulo}>{meta.nome}</strong>
								{reserva ? (
									<span className={styles.subtitulo}>
										{t("metas.painel.paraSustentar", {
											periodo: rotuloHorizonte(meta.horizonteMeses),
										})}
									</span>
								) : prazoFormatado ? (
									<span className={styles.subtitulo}>
										{t("metas.painel.prazoDois", {
											data: prazoFormatado,
										})}
									</span>
								) : null}
							</div>

							<div className={styles.acoes}>
								<button
									className={styles.botaoMenu}
									type="button"
									onClick={() => setMenuAberto((v) => !v)}
									aria-label={t("metas.painel.acoes")}
								>
									<MoreVertical size={20} />
								</button>

								{menuAberto && (
									<div className={styles.menu}>
										<button
											type="button"
											onClick={() => {
												setMenuAberto(false);
												onEditar?.(meta);
											}}
										>
											<Pencil size={16} />
											{t("comum.editar")}
										</button>
										<button
											type="button"
											className={styles.menuPerigo}
											onClick={() => {
												setMenuAberto(false);
												onExcluir?.(meta);
											}}
										>
											<Trash2 size={16} />
											{t("comum.excluir")}
										</button>
									</div>
								)}
							</div>
						</header>

						{/* Topo visual: ícone + nome + prioridade */}
						<div className={styles.visual}>
							<span className={styles.visualIcone}>
								{reserva ? (
									<ShieldCheck size={24} aria-hidden="true" />
								) : (
									<Target size={24} aria-hidden="true" />
								)}
							</span>
							<div className={styles.visualTexto}>
								<span className={styles.visualNome}>{meta.nome}</span>
								{reserva ? (
									<span className={`${styles.tag} ${styles["tag-reserva"]}`}>
										{t("metas.reserva.titulo")}
									</span>
								) : (
									<span
										className={`${styles.tag} ${styles[`tag-${meta.prioridade}`]}`}
									>
										{ROTULO_PRIORIDADE[meta.prioridade]
											? t(ROTULO_PRIORIDADE[meta.prioridade])
											: meta.prioridade}
									</span>
								)}
							</div>
						</div>

						{/* Barra de progresso */}
						<div className={styles.progresso}>
							<div className={styles.progressoBarra}>
								<div
									className={styles.progressoPreenchido}
									style={{ width: `${progresso}%` }}
								/>
							</div>
							<div className={styles.progressoRotulo}>
								<span>
									{t("metas.painel.guardadoValor", {
										valor: formatarMoeda(meta.valorAtual),
									})}
								</span>
								<span>{Math.round(progresso)}%</span>
							</div>
						</div>

						{/* Resumo financeiro */}
						<section className={styles.resumo}>
							<div className={styles.linha}>
								<span className={styles.linhaRotulo}>
									{t("metas.painel.valorGuardado")}
								</span>
								<span className={`${styles.linhaValor} ${styles.linhaDestaque}`}>
									{formatarMoeda(meta.valorAtual)}
								</span>
							</div>
							{reserva ? (
								<>
									<div className={styles.linha}>
										<span className={styles.linhaRotulo}>
											{t("metas.painel.minimoPeriodo", {
												periodo: rotuloHorizonte(meta.horizonteMeses),
											})}
										</span>
										<span className={styles.linhaValor}>
											{minimo > 0
												? formatarMoeda(minimo)
												: t("metas.painel.naoCalculado")}
										</span>
									</div>
									{minimo > 0 && (
										<div className={styles.linha}>
											<span className={styles.linhaRotulo}>
												{diferencaMinimo >= 0
													? t("metas.painel.acimaMinimo")
													: t("metas.painel.faltaMinimo")}
											</span>
											<span className={styles.linhaValor}>
												{formatarMoeda(Math.abs(diferencaMinimo))}
											</span>
										</div>
									)}
									{coberturaDaReserva(meta) && (
										<div className={styles.linha}>
											<span className={styles.linhaRotulo}>
												{t("metas.painel.cobre")}
											</span>
											<span className={styles.linhaValor}>
												{t("metas.painel.cobreGastos", {
													cobertura: coberturaDaReserva(meta),
												})}
											</span>
										</div>
									)}
									<div className={styles.linha}>
										<span className={styles.linhaRotulo}>
											{t("metas.painel.minimo")}
										</span>
										<span className={styles.linhaValor}>
											{meta.minimoAutomatico
												? t("metas.painel.automatico")
												: t("metas.painel.definidoPorVoce")}
										</span>
									</div>
								</>
							) : (
								<>
									<div className={styles.linha}>
										<span className={styles.linhaRotulo}>
											{t("metas.painel.valorAlvo")}
										</span>
										<span className={styles.linhaValor}>
											{formatarMoeda(meta.valorAlvo)}
										</span>
									</div>
									<div className={styles.linha}>
										<span className={styles.linhaRotulo}>
											{t("metas.painel.falta")}
										</span>
										<span className={styles.linhaValor}>
											{formatarMoeda(
												Math.max(meta.valorAlvo - meta.valorAtual, 0)
											)}
										</span>
									</div>
								</>
							)}
							{prazoFormatado ? (
								<div className={styles.linha}>
									<span className={styles.linhaRotulo}>
										{t("metas.painel.prazo")}
									</span>
									<span className={styles.linhaValor}>{prazoFormatado}</span>
								</div>
							) : null}
						</section>

						{/* Movimentações recentes */}
						<section className={styles.movimentacoes}>
							<div className={styles.movTopo}>
								<h3>{t("metas.painel.movRecentes")}</h3>
							</div>

							{movimentacoes.length === 0 ? (
								<p className={styles.vazio}>
									{t("metas.painel.nenhumaMov")}
								</p>
							) : (
								<>
									<ul className={styles.listaMov}>
										{listaVisivel.map((mov) => (
											<li key={mov.id} className={styles.itemMov}>
												<div className={styles.movInfo}>
													<span className={styles.movDescricao}>
														{mov.descricao ||
															t(
																mov.entrada
																	? "metas.deposito"
																	: "metas.retirada"
															)}
													</span>
													<span className={styles.movMeta}>
														{t(
															mov.entrada
																? "metas.deposito"
																: "metas.retirada"
														)}{" "}
														· {dataCurta(mov.data)}
													</span>
												</div>
												<span
													className={`${styles.movValor} ${
														mov.entrada
															? styles.movEntrada
															: styles.movSaida
													}`}
												>
													{mov.entrada ? "+ " : "- "}
													{formatarMoeda(Math.abs(mov.valor))}
												</span>
											</li>
										))}
									</ul>

									{temMais && (
										<button
											className={styles.verTodas}
											type="button"
											onClick={() => {
												setMostrarTodas((v) => !v);
												onVerTodas?.(meta);
											}}
										>
											{mostrarTodas
												? t("metas.painel.mostrarRecentes")
												: t("metas.painel.verTodas")}
											<ArrowRight size={16} />
										</button>
									)}
								</>
							)}
						</section>
					</>
				)}
			</aside>
		</>
	);
}

export default PainelDetalhesMeta;

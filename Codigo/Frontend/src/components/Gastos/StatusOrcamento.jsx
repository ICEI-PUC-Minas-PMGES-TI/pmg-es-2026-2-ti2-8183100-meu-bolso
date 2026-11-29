    import { CircleCheck, TriangleAlert, OctagonAlert, Pencil, PiggyBank } from "lucide-react";
    import { useTranslation } from "react-i18next";

    import { formatarMoeda } from "../../utils/Gastosutils";
    import styles from "../../pages/Gastos/Gastos.module.css";

    // Ícone + chave de tradução por nível (o texto é resolvido na renderização).
    const MENSAGENS = {
    ok: { Icone: CircleCheck, chave: "orcamento.statusOk" },
    atencao: { Icone: TriangleAlert, chave: "orcamento.statusAtencao" },
    critico: { Icone: OctagonAlert, chave: "orcamento.statusCritico" },
    estourado: { Icone: OctagonAlert, chave: "orcamento.statusEstourado" },
    };

    export default function StatusOrcamento({
    totalGasto,
    orcamento,
    status,
    carregando,
    onEditar,
    }) {
    const { t } = useTranslation();
    if (carregando) {
        return (
        <div
            className={`${styles["gastos-card"]} ${styles["gastos-esqueleto"]}`}
            style={{ minHeight: 230 }}
            aria-busy="true"
        />
        );
    }

    // Ainda sem orçamento definido
    if (!status) {
        return (
        <section className={`${styles["gastos-card"]} ${styles["gastos-orcamento"]}`}>
            <h2 className={styles["gastos-painel-titulo"]}>{t("orcamento.titulo")}</h2>

            <div className={styles["gastos-painel-vazio"]}>
            <PiggyBank size={28} aria-hidden="true" />
            <p>{t("orcamento.semOrcamentoTexto")}</p>
            <button type="button" className="btn btn-primario" onClick={onEditar}>
                {t("orcamento.definir")}
            </button>
            </div>
        </section>
        );
    }

    const { percentual, restante, nivel, estourado } = status;
    const chaveMensagem = estourado ? "estourado" : nivel;
    const { Icone, chave } = MENSAGENS[chaveMensagem];
    const preenchimento = Math.min(percentual, 100) / 100;
    const pctArredondado = Math.round(percentual);

    return (
        <section
        className={`${styles["gastos-card"]} ${styles["gastos-orcamento"]} ${
            styles[`gastos-orcamento-${nivel}`]
        }`}
        >
        <div className={styles["gastos-painel-cabecalho"]}>
            <h2 className={styles["gastos-painel-titulo"]}>{t("orcamento.titulo")}</h2>

            <button
            type="button"
            className={styles["gastos-botao-icone"]}
            onClick={onEditar}
            aria-label={t("orcamento.editar")}
            title={t("orcamento.editar")}
            >
            <Pencil size={16} aria-hidden="true" />
            </button>
        </div>

        <p className={styles["gastos-orcamento-percentual"]}>
            {pctArredondado}%
            <span className={styles["gastos-orcamento-percentual-legenda"]}>
            {" "}
            {t("orcamento.doOrcamentoUsado")}
            </span>
        </p>

        <div
            className={styles["gastos-barra-trilho"]}
            role="progressbar"
            aria-label={t("orcamento.titulo")}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.min(pctArredondado, 100)}
            aria-valuetext={t("orcamento.percentualUsado", { pct: pctArredondado })}
        >
            <div
            className={styles["gastos-barra-preenchimento"]}
            style={{ "--p": preenchimento }}
            />
            {/* Marcas dos limites de aviso (70% e 90%) */}
            <span
            className={styles["gastos-barra-marca"]}
            style={{ left: "70%" }}
            aria-hidden="true"
            />
            <span
            className={styles["gastos-barra-marca"]}
            style={{ left: "90%" }}
            aria-hidden="true"
            />
        </div>

        <dl className={styles["gastos-orcamento-valores"]}>
            <div>
            <dt>{t("orcamento.gasto")}</dt>
            <dd>{formatarMoeda(totalGasto)}</dd>
            </div>
            <div>
            <dt>{t("orcamento.orcamento")}</dt>
            <dd>{formatarMoeda(orcamento)}</dd>
            </div>
            <div>
            <dt>{estourado ? t("orcamento.excedido") : t("orcamento.restante")}</dt>
            <dd className={styles["gastos-orcamento-restante"]}>
                {formatarMoeda(Math.abs(restante))}
            </dd>
            </div>
        </dl>

        <p className={styles["gastos-orcamento-aviso"]} role="status">
            <Icone size={18} aria-hidden="true" />
            <span>{t(chave)}</span>
        </p>
        </section>
    );
    }
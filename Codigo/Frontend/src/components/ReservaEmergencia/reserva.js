// ============================================================
// RESERVA DE EMERGÊNCIA (RF-03) — regras de exibição
// ------------------------------------------------------------
// O back-end calcula o mínimo, o nível e os meses cobertos
// (ReservaService). Aqui ficam só os textos e utilitários usados
// pelo card, pelo modal, pelo painel e pelo alerta da Visão geral.
// Os textos vêm do idioma atual (chaves em metas.reserva.*).
// ============================================================
import i18n from "../../i18n";
import { formatadorNumero } from "../../utils/localizacao";

export const TIPO_RESERVA = "reserva";

// `rotulo` e `dica` são chaves de idioma: use t(h.rotulo) / t(h.dica).
export const HORIZONTES = [
  { meses: 3, rotulo: "metas.reserva.horizonte.m3", dica: "metas.reserva.horizonte.m3dica" },
  { meses: 6, rotulo: "metas.reserva.horizonte.m6", dica: "metas.reserva.horizonte.m6dica" },
  { meses: 12, rotulo: "metas.reserva.horizonte.m12", dica: "metas.reserva.horizonte.m12dica" },
];
export const HORIZONTE_PADRAO = 6;

/** Nome sugerido para uma reserva nova, no idioma atual. */
export function nomePadrao() {
  return i18n.t("metas.reserva.nomePadrao");
}

// De onde veio a sugestão do mínimo (chaves de idioma; sem_dados não exibe texto).
export const TEXTO_BASE = {
  historico: "metas.reserva.base.historico",
  orcamento: "metas.reserva.base.orcamento",
  recorrencias: "metas.reserva.base.recorrencias",
  informado: "metas.reserva.base.informado",
  sem_dados: "",
};

/**
 * Nível de alerta -> cor (classe CSS) e mensagem.
 * `cor`: "erro" | "alerta" | "sucesso" | "neutro".
 */
export function infoNivel(reserva) {
  const nivel = reserva?.nivel;
  const meses = coberturaDaReserva(reserva);
  const falta = Math.max(Number(reserva?.valorMinimo ?? 0) - Number(reserva?.valorAtual ?? 0), 0);
  const t = (chave, opcoes) => i18n.t(`metas.reserva.nivel.${chave}`, opcoes);

  switch (nivel) {
    case "vazia":
      return { cor: "erro", titulo: t("vaziaTitulo"), texto: t("vaziaTexto") };
    case "critica":
      return {
        cor: "erro",
        titulo: t("criticaTitulo"),
        texto: meses ? t("criticaTexto", { meses }) : t("criticaTextoSemMeses"),
      };
    case "atencao":
      return {
        cor: "alerta",
        titulo: t("atencaoTitulo"),
        texto: t("atencaoTexto", {
          falta: formatarMoeda(falta),
          cobre: meses ? t("atencaoCobre", { meses }) : "",
        }),
      };
    case "protegida":
      return {
        cor: "sucesso",
        titulo: t("protegidaTitulo"),
        texto: meses ? t("protegidaTexto", { meses }) : t("protegidaTextoSemMeses"),
      };
    default:
      return { cor: "neutro", titulo: t("semMinimoTitulo"), texto: t("semMinimoTexto") };
  }
}

// Mês comercial usado para converter a cobertura em dias.
const DIAS_NO_MES = 30;

/**
 * Quanto tempo de gastos um valor cobre, em texto:
 *  - 1 mês ou mais: "2,4 meses" / "2.4 months" (1 casa, arredondando para baixo);
 *  - menos de 1 mês: em dias ("15 dias", "1 dia", "menos de 1 dia").
 * Retorna "" quando o valor é zero ou não há custo mensal para comparar.
 */
export function textoCobertura(valor, custoMensal) {
  const v = Number(valor ?? 0);
  const custo = Number(custoMensal ?? 0);
  if (!(v > 0) || !(custo > 0)) return "";

  const meses = v / custo;
  if (meses < 1) {
    const dias = Math.floor(meses * DIAS_NO_MES);
    if (dias < 1) return i18n.t("metas.reserva.cobertura.menosDeUmDia");
    return i18n.t("metas.reserva.cobertura.dias", { count: dias });
  }

  const umaCasa = Math.floor(meses * 10) / 10;
  const valorTexto = formatadorNumero({ maximumFractionDigits: 1 }).format(umaCasa);
  return i18n.t("metas.reserva.cobertura.meses", { count: umaCasa, valor: valorTexto });
}

/** Cobertura do valor guardado na reserva (usa o custo mensal do back-end). */
export function coberturaDaReserva(reserva) {
  return textoCobertura(reserva?.valorAtual, reserva?.custoMensal);
}

/** Rótulo curto do horizonte ("6 meses" / "1 ano"). */
export function rotuloHorizonte(meses) {
  const horizonte = HORIZONTES.find((h) => h.meses === Number(meses));
  return horizonte
    ? i18n.t(horizonte.rotulo)
    : i18n.t("metas.reserva.nMeses", { count: Number(meses) });
}

/** Percentual (0–100) do valor guardado em relação ao mínimo. */
export function progressoReserva(reserva) {
  const minimo = Number(reserva?.valorMinimo ?? 0);
  if (minimo <= 0) return 0;
  const p = (Number(reserva?.valorAtual ?? 0) / minimo) * 100;
  return Math.min(Math.max(p, 0), 100);
}

export function ehReserva(meta) {
  return meta?.tipo === TIPO_RESERVA;
}

/** Moeda (sempre BRL) no formato do idioma atual: R$ 1.234,56 / R$1,234.56. */
export function formatarMoeda(valor) {
  return formatadorNumero({ style: "currency", currency: "BRL" }).format(Number(valor ?? 0));
}

/**
 * Converte o texto digitado em número. Aceita "1.234,56", "1,234.56", "38,9"
 * e "38.9": quando os dois separadores aparecem, o último é o decimal.
 */
export function converterValor(texto) {
  if (texto === "" || texto == null) return undefined;
  let limpo = String(texto).replace(/[^\d,.-]/g, "");
  const virgula = limpo.lastIndexOf(",");
  const ponto = limpo.lastIndexOf(".");
  if (virgula > -1 && ponto > -1) {
    limpo =
      virgula > ponto
        ? limpo.replace(/\./g, "").replace(",", ".")
        : limpo.replace(/,/g, "");
  } else if (virgula > -1) {
    limpo = limpo.replace(",", ".");
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) {
    limpo = limpo.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
  }
  const n = parseFloat(limpo);
  return Number.isFinite(n) ? n : undefined;
}
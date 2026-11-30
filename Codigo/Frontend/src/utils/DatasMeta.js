    import { formatadorData } from "./localizacao";

    // Aceita Date, instante ISO ("2026-11-29T15:00:00Z") ou data pura "AAAA-MM-DD".
    // Data pura vira meio-dia UTC: assim o dia não "vira" ao formatar no fuso fixo.
    function paraDate(valor) {
    if (valor instanceof Date) return valor;
    const texto = String(valor ?? "");
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto);
    if (m) return new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12));
    return new Date(texto);
    }

    function formatar(valor, opcoes) {
    if (!valor) return "";
    const data = paraDate(valor);
    if (Number.isNaN(data.getTime())) return String(valor);
    return formatadorData(opcoes).format(data);
    }

    /** Data curta no idioma atual: "05 de out" (pt) / "Oct 05" (en). */
    export function dataCurta(valor) {
    return formatar(valor, { day: "2-digit", month: "short" }).replace(".", "");
    }

    /** Data numérica no idioma atual: "29/11/2026" (pt) / "11/29/2026" (en). */
    export function dataCompleta(valor) {
    return formatar(valor, { day: "2-digit", month: "2-digit", year: "numeric" });
    }
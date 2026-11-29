/**
 * Verifica a consistência entre src/locales/pt.js e en.js.
 *
 * Acusa, com exit(1), qualquer um destes problemas:
 *  - chave faltando em um dos lados
 *  - um lado é lista (array) e o outro é texto
 *  - listas com tamanhos diferentes
 *  - texto vazio
 *  - {{variáveis}} diferentes entre os dois lados
 *  - tags (ex.: <strong>) diferentes entre os dois lados
 *
 * Uso: node scripts/verificar-traducoes.mjs  (ou npm run i18n:check)
 */
import { pathToFileURL } from "node:url";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const raizLocales = resolve(__dirname, "../src/locales");

async function carregar(arquivo) {
  const url = pathToFileURL(resolve(raizLocales, arquivo)).href;
  const modulo = await import(url);
  return modulo.default;
}

// Achata o objeto em { "a.b.c": valor }, preservando arrays como valor.
function achatar(objeto, prefixo = "", destino = {}) {
  for (const [chave, valor] of Object.entries(objeto)) {
    const caminho = prefixo ? `${prefixo}.${chave}` : chave;
    if (Array.isArray(valor)) {
      destino[caminho] = valor;
    } else if (valor && typeof valor === "object") {
      achatar(valor, caminho, destino);
    } else {
      destino[caminho] = valor;
    }
  }
  return destino;
}

function variaveis(texto) {
  const achadas = String(texto).match(/\{\{\s*[^}]+?\s*\}\}/g) || [];
  return achadas.map((v) => v.replace(/\s+/g, "")).sort();
}

function tags(texto) {
  const achadas = String(texto).match(/<\/?[a-zA-Z][^>]*>/g) || [];
  return achadas.sort();
}

function mesmoConjunto(a, b) {
  return a.length === b.length && a.every((v, i) => v === b[i]);
}

const [pt, en] = await Promise.all([carregar("pt.js"), carregar("en.js")]);
const planoPt = achatar(pt);
const planoEn = achatar(en);

const problemas = [];
const todasChaves = new Set([...Object.keys(planoPt), ...Object.keys(planoEn)]);

for (const chave of [...todasChaves].sort()) {
  const vPt = planoPt[chave];
  const vEn = planoEn[chave];

  if (!(chave in planoPt)) {
    problemas.push(`[faltando em pt] ${chave}`);
    continue;
  }
  if (!(chave in planoEn)) {
    problemas.push(`[faltando em en] ${chave}`);
    continue;
  }

  const ptLista = Array.isArray(vPt);
  const enLista = Array.isArray(vEn);

  if (ptLista !== enLista) {
    problemas.push(`[lista x texto] ${chave}: pt=${ptLista ? "lista" : "texto"} en=${enLista ? "lista" : "texto"}`);
    continue;
  }

  if (ptLista && enLista) {
    if (vPt.length !== vEn.length) {
      problemas.push(`[tamanho de lista] ${chave}: pt=${vPt.length} en=${vEn.length}`);
    }
    vPt.forEach((item, i) => {
      if (String(item).trim() === "") problemas.push(`[texto vazio] ${chave}[${i}] (pt)`);
    });
    vEn.forEach((item, i) => {
      if (String(item).trim() === "") problemas.push(`[texto vazio] ${chave}[${i}] (en)`);
    });
    continue;
  }

  if (String(vPt).trim() === "") problemas.push(`[texto vazio] ${chave} (pt)`);
  if (String(vEn).trim() === "") problemas.push(`[texto vazio] ${chave} (en)`);

  if (!mesmoConjunto(variaveis(vPt), variaveis(vEn))) {
    problemas.push(`[variáveis diferentes] ${chave}: pt=${variaveis(vPt).join(",")} en=${variaveis(vEn).join(",")}`);
  }

  if (!mesmoConjunto(tags(vPt), tags(vEn))) {
    problemas.push(`[tags diferentes] ${chave}: pt=${tags(vPt).join(",")} en=${tags(vEn).join(",")}`);
  }
}

if (problemas.length > 0) {
  console.error(`\n✗ ${problemas.length} problema(s) de tradução encontrado(s):\n`);
  for (const p of problemas) console.error("  - " + p);
  console.error("");
  process.exit(1);
}

console.log(`✓ Traduções OK: ${Object.keys(planoPt).length} chaves consistentes entre pt e en.`);

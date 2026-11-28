// Cálculo da fatura atual dos cartões de crédito.
//
// Hoje a fatura atual não é derivada de lançamentos: ela já vem pronta no
// próprio cartão, no campo `faturaAtual` (preenchido no cadastro/edição e
// mantido pelo back-end). Estas funções apenas centralizam a leitura desse
// campo e a soma das faturas, para serem reusadas fora de Carteiras.jsx sem
// mudar nenhum valor exibido.
//
// Funções puras: sem React, sem chamadas à API.

/**
 * Fatura atual de um cartão (o mesmo valor mostrado em cada item da carteira).
 * @param {object} cartao item da carteira do tipo cartão
 * @returns {number|undefined} o campo `faturaAtual` do cartão
 */
export function faturaAtualCartao(cartao) {
  return cartao?.faturaAtual;
}

/**
 * Soma das faturas atuais dos cartões de crédito (o valor do resumo
 * "Faturas dos cartões"). Considera 0 quando o cartão não tem fatura.
 * @param {Array} cartoes lista de cartões da carteira
 * @returns {number} total das faturas
 */
export function totalFaturasCartoes(cartoes = []) {
  return cartoes
    .filter((c) => c.subtipo === "credito")
    .reduce((acc, c) => acc + (faturaAtualCartao(c) || 0), 0);
}

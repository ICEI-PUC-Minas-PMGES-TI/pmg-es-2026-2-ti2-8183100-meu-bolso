import { useState, useEffect } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

import styles from "./Cotacoes.module.css";
import { obterCotacoes } from "../../service/cotacoesService";

// ============================================================
// COTAÇÕES (bloco lateral do Dashboard, abaixo de "Meus cartões")
// ------------------------------------------------------------
// Mostra Dólar, Euro e Libra em reais, com a variação do dia.
// Os dados vêm da AwesomeAPI via service/cotacoesService.
// Carregamento e erro ficam contidos neste quadro.
// ============================================================

function formatarBRL(valor) {
  return valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

// Variação com 2 casas e vírgula, sempre com sinal (ex.: +0,35% / -1,20%).
function formatarVariacao(valor) {
  const texto = Math.abs(valor).toLocaleString("pt-BR", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  const sinal = valor > 0 ? "+" : valor < 0 ? "-" : "";
  return `${sinal}${texto}%`;
}

function Cotacoes() {
  const [cotacoes, setCotacoes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const dados = await obterCotacoes();
        if (ativo) setCotacoes(dados);
      } catch {
        if (ativo) setErro(true);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  return (
    <section className={`card ${styles.bloco}`} aria-labelledby="cotacoes-titulo">
      <h3 id="cotacoes-titulo">Cotações</h3>

      {carregando ? (
        <div className={styles.estado}>
          <p className="texto-secundario">Carregando cotações...</p>
        </div>
      ) : erro ? (
        <div className={styles.estado} role="alert">
          <p className="texto-secundario">Cotações indisponíveis no momento</p>
        </div>
      ) : (
        <ul className={styles.lista}>
          {cotacoes.map(({ codigo, nome, valor, variacao }) => {
            const tipo = variacao > 0 ? "alta" : variacao < 0 ? "baixa" : "neutro";
            return (
              <li key={codigo} className={styles.linha}>
                <div className={styles.moeda}>
                  <span className={styles.nome}>{nome}</span>
                  <span className={styles.codigo}>{codigo}</span>
                </div>
                <div className={styles.valores}>
                  <span className={styles.valor}>{formatarBRL(valor)}</span>
                  <span className={`${styles.variacao} ${styles[tipo]}`}>
                    {tipo === "alta" && <ArrowUp size={14} aria-hidden="true" />}
                    {tipo === "baixa" && <ArrowDown size={14} aria-hidden="true" />}
                    {formatarVariacao(variacao)}
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

export default Cotacoes;

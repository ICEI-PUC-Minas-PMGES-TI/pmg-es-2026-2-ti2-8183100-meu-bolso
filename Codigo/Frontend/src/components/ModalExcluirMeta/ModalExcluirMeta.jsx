import { useEffect, useState } from "react";
import { X, Wallet, Receipt } from "lucide-react";

import { listarCarteirasComSaldo } from "../../service/carteirasStorage";
import styles from "./ModalExcluirMeta.module.css";

/**
 * Modal de exclusão de meta que ainda tem dinheiro guardado. Pergunta o
 * destino do valor:
 *  - "carteira": devolve o dinheiro a uma conta escolhida;
 *  - "gasto": registra o dinheiro como um gasto (sem debitar conta).
 *
 * Meta sem saldo não precisa deste modal (a página exclui direto).
 *
 * props:
 *  - aberto: boolean
 *  - meta: a meta a excluir (usa nome e valorAtual)
 *  - ocupado: desabilita os botões enquanto a exclusão está sendo processada
 *  - onFechar: () => void
 *  - onConfirmar: ({ destino, carteiraId }) => void
 */
function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(valor ?? 0);
}

function ModalExcluirMeta({ aberto, meta, ocupado = false, onFechar, onConfirmar }) {
  const [destino, setDestino] = useState("carteira");
  const [carteiraId, setCarteiraId] = useState("");
  const [erro, setErro] = useState("");
  const [carteiras, setCarteiras] = useState([]);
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

  function confirmar() {
    setErro("");
    if (destino === "carteira" && !carteiraId) {
      setErro("Selecione a conta que vai receber o dinheiro.");
      return;
    }
    onConfirmar({ destino, carteiraId: destino === "carteira" ? carteiraId : undefined });
  }

  return (
    <div className={styles.overlay} onClick={ocupado ? undefined : onFechar}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label="Excluir meta"
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.cabecalho}>
          <h2>Excluir meta</h2>
          <button
            className={styles.botaoFechar}
            type="button"
            onClick={onFechar}
            aria-label="Fechar"
            disabled={ocupado}
          >
            <X size={20} />
          </button>
        </header>

        <p className={styles.resumo}>
          <span className="texto-secundario texto-pequeno">
            {meta.nome} · guardado
          </span>
          <strong>{formatarMoeda(valorAtual)}</strong>
        </p>

        <p className={styles.pergunta}>
          Esta meta ainda tem dinheiro guardado. O que você quer fazer com ele
          antes de excluir?
        </p>

        <div className={styles.opcoes} role="radiogroup" aria-label="Destino do dinheiro">
          <label
            className={`${styles.opcao} ${destino === "carteira" ? styles.opcaoAtiva : ""}`}
          >
            <input
              type="radio"
              name="destino"
              value="carteira"
              checked={destino === "carteira"}
              onChange={() => setDestino("carteira")}
            />
            <span className={styles.opcaoTexto}>
              <span className={styles.opcaoTitulo}>
                <Wallet size={15} aria-hidden="true" /> Devolver para uma conta
              </span>
              <span className={styles.opcaoDescricao}>
                O valor volta para a conta que você escolher.
              </span>
            </span>
          </label>

          <label
            className={`${styles.opcao} ${destino === "gasto" ? styles.opcaoAtiva : ""}`}
          >
            <input
              type="radio"
              name="destino"
              value="gasto"
              checked={destino === "gasto"}
              onChange={() => setDestino("gasto")}
            />
            <span className={styles.opcaoTexto}>
              <span className={styles.opcaoTitulo}>
                <Receipt size={15} aria-hidden="true" /> Registrar como gasto
              </span>
              <span className={styles.opcaoDescricao}>
                O valor vira uma despesa e sai do seu controle de metas.
              </span>
            </span>
          </label>
        </div>

        {destino === "carteira" && (
          <div className={styles.campo}>
            <label htmlFor="conta-destino">Conta que vai receber</label>
            {carregandoCarteiras ? (
              <p className={styles.aviso}>Carregando contas...</p>
            ) : carteiras.length === 0 ? (
              <p className={styles.aviso}>
                Nenhuma conta encontrada. Cadastre uma conta na página Carteiras
                ou registre o valor como gasto.
              </p>
            ) : (
              <select
                id="conta-destino"
                value={carteiraId}
                onChange={(e) => setCarteiraId(e.target.value)}
              >
                <option value="">Selecione uma conta</option>
                {carteiras.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.nome} · {formatarMoeda(c.saldo)}
                  </option>
                ))}
              </select>
            )}
          </div>
        )}

        {erro && <p className={styles.erro}>{erro}</p>}

        <div className={styles.formAcoes}>
          <button
            type="button"
            className={styles.btnVoltar}
            onClick={onFechar}
            disabled={ocupado}
          >
            Cancelar
          </button>
          <button
            type="button"
            className={styles.btnExcluir}
            onClick={confirmar}
            disabled={ocupado || (destino === "carteira" && carteiras.length === 0)}
          >
            {ocupado ? "Excluindo..." : "Excluir meta"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ModalExcluirMeta;

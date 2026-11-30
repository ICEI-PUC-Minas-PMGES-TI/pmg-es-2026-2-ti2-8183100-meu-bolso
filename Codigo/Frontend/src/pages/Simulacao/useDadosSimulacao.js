import { useEffect, useState } from "react";

<<<<<<< HEAD
import i18n from "../../i18n";
import { listarMetas } from "../../service/Api";
=======
import { listarMetas, gastosApi } from "../../service/Api";
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
import { listarCarteirasComSaldo } from "../../service/carteirasStorage";

// Carrega os dados que a simulação usa: saldo das carteiras, metas e o
// orçamento mensal (para o custo em horas de trabalho). Expõe os estados
// de carregamento e erro.
export function useDadosSimulacao() {
  const [carteiras, setCarteiras] = useState([]);
  const [metas, setMetas] = useState([]);
  const [orcamentoMensal, setOrcamentoMensal] = useState(0);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let ativo = true;

    (async () => {
      try {
        // O orçamento é opcional: se falhar, segue sem ele (horas ficam
        // indisponíveis, mas o resto da simulação funciona).
        const [listaCarteiras, listaMetas, orcamento] = await Promise.all([
          listarCarteirasComSaldo(),
          listarMetas(),
          gastosApi.obterOrcamento().catch(() => null),
        ]);
        if (!ativo) return;
        setCarteiras(listaCarteiras ?? []);
        setMetas(listaMetas ?? []);
        setOrcamentoMensal(Number(orcamento?.valorMensal) || 0);
      } catch (e) {
        if (ativo) setErro(e?.message ?? i18n.t("simulacao.erroDados"));
      } finally {
        if (ativo) setCarregando(false);
      }
    })();

    return () => {
      ativo = false;
    };
  }, []);

<<<<<<< HEAD
  return { carteiras, metas, carregando, erro };
}
=======
  return { carteiras, metas, orcamentoMensal, carregando, erro };
}
>>>>>>> 8422118af854061fc0cce073369359fe266b3310

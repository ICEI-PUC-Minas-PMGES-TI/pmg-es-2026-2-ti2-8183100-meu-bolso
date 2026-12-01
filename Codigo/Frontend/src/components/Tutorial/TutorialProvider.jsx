import { useCallback, useMemo, useState } from "react";
import { useLocation } from "react-router-dom";

import {
  deveMostrarBoasVindas,
  marcarBoasVindasVisto,
  deveMostrarDica,
  marcarDicaVista,
  reiniciarTutorial,
} from "../../service/tutorial";
import { TutorialContext } from "./tutorialContext";
import WelcomeTour from "./WelcomeTour";
import DicaTela from "./DicaTela";

// Mapeia o caminho da rota para a chave da dica contextual (i18n/estado).
// Só as telas listadas aqui mostram dica.
const TELA_POR_ROTA = {
  "/dashboard": "dashboard",
  "/movimentacoes": "movimentacoes",
  "/carteiras": "carteiras",
  "/metas": "metas",
  "/pomar": "pomar",
  "/simulador": "simulador",
  "/assistente": "assistente",
  "/whatsapp": "whatsapp",
};

/**
 * Orquestra o onboarding:
 *  - tour de boas-vindas (sequencial) logo após o primeiro login;
 *  - dica contextual (card) na primeira visita a cada tela.
 * O estado fica no localStorage por usuário (service/tutorial.js).
 */
export default function TutorialProvider({ children }) {
  const { pathname } = useLocation();

  // Mostra o tour de boas-vindas? Decidido uma vez, ao montar.
  const [mostrarBoasVindas, setMostrarBoasVindas] = useState(() =>
    deveMostrarBoasVindas(),
  );

  // Gatilho para recalcular a dica quando o estado salvo muda (ao fechar uma
  // dica ou ao reiniciar o tutorial), sem setState dentro de efeito.
  const [versao, setVersao] = useState(0);

  // Tela cuja dica deve aparecer agora, derivada da rota + estado salvo.
  // O welcome vem primeiro: enquanto aberto, nenhuma dica aparece.
  const telaDaDica = useMemo(() => {
    if (mostrarBoasVindas) return null;
    const tela = TELA_POR_ROTA[pathname];
    return tela && deveMostrarDica(tela) ? tela : null;
    // `versao` entra nas deps para reavaliar após marcar uma dica como vista.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, mostrarBoasVindas, versao]);

  function fecharBoasVindas() {
    marcarBoasVindasVisto();
    setMostrarBoasVindas(false);
  }

  function fecharDica() {
    if (telaDaDica) marcarDicaVista(telaDaDica);
    setVersao((v) => v + 1); // recalcula o useMemo (a dica já foi marcada como vista)
  }

  // Reinicia tudo e reabre o tour de boas-vindas (botão "Rever tutorial").
  const reiniciar = useCallback(() => {
    reiniciarTutorial();
    setMostrarBoasVindas(true);
    setVersao((v) => v + 1);
  }, []);

  const valor = useMemo(() => ({ reiniciar }), [reiniciar]);

  return (
    <TutorialContext.Provider value={valor}>
      {children}

      {mostrarBoasVindas && <WelcomeTour onFechar={fecharBoasVindas} />}

      {!mostrarBoasVindas && telaDaDica && (
        <DicaTela tela={telaDaDica} onFechar={fecharDica} />
      )}
    </TutorialContext.Provider>
  );
}

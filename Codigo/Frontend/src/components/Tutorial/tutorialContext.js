import { createContext, useContext } from "react";

// Contexto do tutorial, separado do provider para o Fast Refresh funcionar
// (um arquivo de componente não deve exportar também funções/constantes).
export const TutorialContext = createContext({ reiniciar: () => {} });

/** Hook para disparar o "Rever tutorial" de qualquer lugar (ex.: Header). */
export function useTutorial() {
  return useContext(TutorialContext);
}

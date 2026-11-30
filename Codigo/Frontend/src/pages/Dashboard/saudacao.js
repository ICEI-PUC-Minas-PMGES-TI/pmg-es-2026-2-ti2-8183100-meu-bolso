// Saudação da Visão geral conforme a hora local do usuário (navegador).
// Devolve uma CHAVE de tradução (não o texto), que o componente resolve com t():
//   05:00 às 11:59 -> "dashboard.bomDia"
//   12:00 às 17:59 -> "dashboard.boaTarde"
//   18:00 às 04:59 -> "dashboard.boaNoite"
export function chaveSaudacaoPorHora(hora) {
  if (hora >= 5 && hora < 12) return "dashboard.bomDia";
  if (hora >= 12 && hora < 18) return "dashboard.boaTarde";
  return "dashboard.boaNoite";
}

export function chaveSaudacaoAgora(agora = new Date()) {
  return chaveSaudacaoPorHora(agora.getHours());
}

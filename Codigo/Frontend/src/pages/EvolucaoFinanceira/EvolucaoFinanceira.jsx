import { useState, useEffect, useMemo } from "react";
import { useTranslation } from "react-i18next";
import { TrendingUp, AlertCircle } from "lucide-react";

import styles from "./EvolucaoFinanceira.module.css";
import gastosService from "../../service/gastosService";
import receitasService from "../../service/receitasService";
import { listarMetas, obterMovimentacoes } from "../../service/Api";
import { listarContas } from "../../service/carteirasStorage";
import {
  ALTURA_GRAFICO,
  agruparPorMes,
  calcularAcumulado,
  agruparInvestimentosPorMes,
  extrairAportesInvestimento,
  paraTransacoes,
  PREVISAO_PADRAO,
} from "./dados";
import GraficoEvolucao from "./GraficoEvolucao";
import GraficoBarras from "./GraficoBarras";
import GraficoInvestimento from "./GraficoInvestimento";
import SeletorGrafico from "./SeletorGrafico";
import SeletorPrevisao from "./SeletorPrevisao";
import CardsResumo from "./CardsResumo";
import { mesAtualChave, mudarMes } from "../../utils/Gastosutils";
import { mesCurto as rotuloMesCurto } from "../../utils/localizacao";

// ============================================================
// EVOLUÇÃO FINANCEIRA (RF-06)
// ------------------------------------------------------------
// Busca as transações reais do usuário (gastos e receitas), agrupa
// por mês e deriva as séries dos gráficos. A evolução é calculada
// em tempo de consulta — não é armazenada.
//
// O seletor alterna entre três gráficos: saldo acumulado (linha),
// gastos x renda (barras lado a lado) e investimentos (linha do
// total investido).
//
// É exibida como seção da Visão geral (Dashboard), por isso o
// título é um <h2> dentro de uma <section>.
// ============================================================

function EvolucaoFinanceira({ mostrarResumo = false, lateral = null, abaixo = null }) {
  const { t, i18n } = useTranslation();
  const idioma = i18n.language; // recalcula rótulos de mês ao trocar o idioma
  const [transacoes, setTransacoes] = useState([]);
  const [aportes, setAportes] = useState([]);
  // Saldo real das contas (base + todas as movimentações), a mesma fonte
  // da tela de Carteiras. Usado no card "Saldo atual" para bater com o site.
  const [saldoCarteiras, setSaldoCarteiras] = useState(null);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(null);

  // Gráfico em exibição: "mensal" (barras, padrão) ou "acumulado" (linha).
  const [graficoAtivo, setGraficoAtivo] = useState("mensal");

  // Horizonte da prospecção: 3, 6 ou 12 meses à frente.
  const [mesesPrevisao, setMesesPrevisao] = useState(PREVISAO_PADRAO);

  // Período do gráfico de investimentos: últimos 3, 6 ou 12 meses (padrão 3).
  // Estado próprio, para não mexer no filtro de previsão dos outros gráficos.
  const [mesesInvestimento, setMesesInvestimento] = useState(PREVISAO_PADRAO);

  // Carrega tudo ao montar a página, com o mínimo de requisições:
  //  - gastos (gastosService) e receitas (receitasService): gastos/renda
  //  - metas + histórico unificado (1 requisição cada): aportes de
  //    investimento, filtrados pelas metas cujo nome indica investimento.
  useEffect(() => {
    let ativo = true;

    async function carregar() {
      setCarregando(true);
      setErro(null);
      try {
        const [{ gastos }, { receitas }, metas, movimentacoes, contas] =
          await Promise.all([
            gastosService.carregarTudo(),
            receitasService.carregarTudo(),
            listarMetas(),
            obterMovimentacoes(),
            listarContas(),
          ]);

        if (!ativo) return;
        setTransacoes(paraTransacoes(gastos, receitas));
        setAportes(extrairAportesInvestimento(metas, movimentacoes));
        // Saldo total das contas (cada saldo já reflete todas as
        // movimentações daquela conta no backend).
        setSaldoCarteiras(
          (contas ?? []).reduce((soma, c) => soma + (Number(c.saldo) || 0), 0),
        );
      } catch (e) {
        if (ativo) {
          setErro(e?.message ?? t("dashboard.erroEvolucao"));
        }
      } finally {
        if (ativo) setCarregando(false);
      }
    }

    carregar();
    return () => {
      ativo = false;
    };
  }, []);

  // Agrega as transações por mês (realizado x previsto, até o horizonte
  // escolhido no filtro) e deriva as séries dos gráficos.
  const dadosMensais = useMemo(
    () => agruparPorMes(transacoes, { mesesPrevisao }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [transacoes, mesesPrevisao, idioma],
  );
  const dadosAcumulado = useMemo(
    () => calcularAcumulado(dadosMensais),
    [dadosMensais],
  );
  // Aportes de investimento agrupados por mês (cada item tem a chave
  // "AAAA-MM"); base tanto do gráfico quanto da variação do card Guardado.
  const investimentosMensais = useMemo(
    () => agruparInvestimentosPorMes(aportes),
    [aportes],
  );
  // Série do gráfico de investimentos: os últimos N meses terminando no mês
  // atual (sem meses futuros). Cada ponto é o total acumulado ATÉ aquele mês,
  // incluindo o investido antes do período; mês sem aporte repete o anterior
  // e, antes do primeiro aporte, vale 0.
  const dadosInvestido = useMemo(() => {
    const mesAtual = mesAtualChave();

    // Soma dos aportes por mês, indexada pela chave "AAAA-MM".
    const aportePorMes = new Map(
      investimentosMensais.map((d) => [d.chave, d.aporte]),
    );

    // Chaves dos N meses do período (mais antigo -> atual).
    const chaves = [];
    for (let i = mesesInvestimento - 1; i >= 0; i -= 1) {
      chaves.push(mudarMes(mesAtual, -i));
    }

    // Acumulado desde sempre até o fim do mês anterior ao período, para que o
    // primeiro ponto já inclua o investido antes da janela.
    const inicio = chaves[0];
    let total = investimentosMensais
      .filter((d) => d.chave < inicio)
      .reduce((soma, d) => soma + d.aporte, 0);

    return chaves.map((chave) => {
      total += aportePorMes.get(chave) ?? 0;
      return { chave, mes: rotuloMesCurto(chave), valor: total };
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [investimentosMensais, mesesInvestimento, idioma]);

  // Totais dos cards de resumo (só o realizado, sem previsto/futuro) e os
  // valores do fim do mês anterior, para a variação percentual. O mês
  // anterior é identificado pela chave "AAAA-MM" (mudarMes), nunca por
  // posição no array, para não depender do filtro de previsão.
  //  - saldoAtual: saldo realizado acumulado até o mês;
  //  - guardado:   total investido acumulado até o mês;
  //  - receitasMes/gastosMes: realizado do próprio mês.
  const resumo = useMemo(() => {
    const mesAtual = mesAtualChave();
    const mesAnterior = mudarMes(mesAtual, -1);

    // Saldo realizado acumulado até o fim de um mês (inclusive).
    const saldoAteMes = (chaveLimite) =>
      dadosMensais
        .filter((d) => d.chave <= chaveLimite)
        .reduce((soma, d) => soma + d.rendaRealizada - d.gastosRealizados, 0);

    // Total investido acumulado até o fim de um mês (inclusive), a partir
    // dos aportes agrupados (cada um com sua chave de mês).
    const investidoAteMes = (chaveLimite) =>
      investimentosMensais
        .filter((d) => d.chave <= chaveLimite)
        .reduce((soma, d) => soma + d.aporte, 0);

    const mes = dadosMensais.find((d) => d.chave === mesAtual);
    const anterior = dadosMensais.find((d) => d.chave === mesAnterior);

    // "Saldo atual" vem do saldo real das contas (base + todas as
    // movimentações no backend), para bater com a tela de Carteiras.
    // Enquanto as contas não carregaram, cai no realizado acumulado.
    const saldoAtual =
      saldoCarteiras ?? saldoAteMes(mesAtual);
    // Saldo no fim do mês anterior = saldo atual menos o que entrou/saiu
    // neste mês (receita soma, gasto subtrai).
    const movimentoDoMes =
      (mes?.rendaRealizada ?? 0) - (mes?.gastosRealizados ?? 0);

    return {
      saldoAtual,
      saldoAnterior: saldoAtual - movimentoDoMes,
      guardado: investidoAteMes(mesAtual),
      guardadoAnterior: investidoAteMes(mesAnterior),
      receitasMes: mes?.rendaRealizada ?? 0,
      receitasAnterior: anterior?.rendaRealizada ?? 0,
      gastosMes: mes?.gastosRealizados ?? 0,
      gastosAnterior: anterior?.gastosRealizados ?? 0,
    };
  }, [dadosMensais, investimentosMensais, saldoCarteiras]);

  const temDados = dadosMensais.length > 0;

  // Meses até o atual x meses futuros (prospecção das recorrências).
  const mesesFuturos = dadosMensais.filter((d) => d.futuro).length;
  const mesesAteHoje = dadosMensais.length - mesesFuturos;
  const plural = (n) => t("dashboard.mes", { count: n });
  const subtituloAcumulado =
    mesesFuturos > 0
      ? t("dashboard.saldoDeEPrevisao", {
          meses: plural(mesesAteHoje),
          previsao: plural(mesesFuturos),
        })
      : t("dashboard.saldoAcumuladoEm", { meses: plural(mesesAteHoje) });

  const seletor = (
    <SeletorGrafico ativo={graficoAtivo} aoMudar={setGraficoAtivo} />
  );

  // Gastos/renda e saldo têm o filtro da previsão; investimentos não
  // (não há projeção de aportes).
  const acoesComPrevisao = (
    <div className={styles.acoesGrafico}>
      <SeletorPrevisao meses={mesesPrevisao} aoMudar={setMesesPrevisao} />
      {seletor}
    </div>
  );

  function renderConteudo() {
    if (carregando) {
      return (
<<<<<<< HEAD
        <div className={`card ${styles.estado}`}>
          <p className="texto-secundario">{t("dashboard.carregandoEvolucao")}</p>
        </div>
=======
        <div
          className={`card ${styles.card} skeleton`}
          style={{ height: 320 }}
          aria-busy="true"
        />
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
      );
    }

    if (erro) {
      return (
        <div className={`card ${styles.estado}`}>
          <AlertCircle size={32} className={styles.estadoIconeErro} aria-hidden="true" />
          <p className={styles.estadoTitulo}>{t("dashboard.naoCarregouTitulo")}</p>
          <p className="texto-secundario">{erro}</p>
        </div>
      );
    }

    // A aba de investimentos é independente das transações (gastos/renda):
    // tem sua própria fonte e seu próprio estado vazio no componente.
    if (graficoAtivo === "investimento") {
      const acoesInvestimento = (
        <div className={styles.acoesGrafico}>
          <SeletorPrevisao
            meses={mesesInvestimento}
            aoMudar={setMesesInvestimento}
          />
          {seletor}
        </div>
      );
      return (
        <GraficoInvestimento
          key={`investimento-${mesesInvestimento}`}
          dados={dadosInvestido}
          altura={ALTURA_GRAFICO}
          acoes={acoesInvestimento}
        />
      );
    }

    if (!temDados) {
      return (
        <div className={`card ${styles.estado}`}>
          <TrendingUp size={32} className={styles.estadoIcone} aria-hidden="true" />
          <p className={styles.estadoTitulo}>{t("dashboard.semTransacoesTitulo")}</p>
          <p className="texto-secundario">{t("dashboard.semTransacoesTexto")}</p>
        </div>
      );
    }

    // key força a remontagem ao trocar de gráfico, reexecutando as animações
    return graficoAtivo === "acumulado" ? (
      <GraficoEvolucao
        key={`acumulado-${mesesPrevisao}`}
        dados={dadosAcumulado}
        subtitulo={subtituloAcumulado}
        altura={ALTURA_GRAFICO}
        acoes={acoesComPrevisao}
      />
    ) : (
      <GraficoBarras
        key={`mensal-${mesesPrevisao}`}
        dados={dadosMensais}
        altura={ALTURA_GRAFICO}
        acoes={acoesComPrevisao}
      />
    );
  }

  return (
<<<<<<< HEAD
    <section className={styles.evolucao} aria-label={t("dashboard.evolucaoAria")}>
      {mostrarResumo && !carregando && !erro && (
        <CardsResumo resumo={resumo} />
=======
    <section className={styles.evolucao} aria-label="Evolução financeira">
      {/* Resumo: cards skeleton enquanto carrega (sem colapsar o layout). */}
      {mostrarResumo && !erro && (
        carregando ? (
          <div className="grid grid-3" aria-busy="true">
            {[0, 1, 2].map((i) => (
              <div key={i} className="card skeleton" style={{ height: 96 }} />
            ))}
          </div>
        ) : (
          <CardsResumo resumo={resumo} />
        )
>>>>>>> 8422118af854061fc0cce073369359fe266b3310
      )}

      {/* Com `lateral`: duas colunas (lateral | evolução) — mantidas também
          durante o carregamento, para que cada bloco mostre o próprio
          skeleton em vez de sumir. O caso sem `lateral` fica em largura total.
          O estado de erro ignora as colunas e mostra a mensagem. */}
      {lateral && !erro ? (
        <div className={styles.corpo}>
          <div className={styles.coluna}>{lateral}</div>
          <div className={styles.coluna}>
            {renderConteudo()}
            {abaixo}
          </div>
        </div>
      ) : (
        renderConteudo()
      )}
    </section>
  );
}

export default EvolucaoFinanceira;

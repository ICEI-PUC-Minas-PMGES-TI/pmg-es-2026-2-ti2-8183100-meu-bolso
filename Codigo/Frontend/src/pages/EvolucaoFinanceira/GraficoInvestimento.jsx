import { useState } from "react";
import { useTranslation } from "react-i18next";
import { PiggyBank } from "lucide-react";

import styles from "./EvolucaoFinanceira.module.css";
import { formatarReal, formatarEixo } from "./formatacao";
import { useLarguraGrafico } from "./useLarguraGrafico";

// Mesmas margens/recuos do GraficoEvolucao, para o quadro ficar igual.
const MARGEM = { topo: 12, direita: 24, base: 28, esquerda: 72 };
const RECUO = 18;
const LARGURA_TOOLTIP = 150;
const QTD_MARCAS = 4; // 0, 1/4, 2/4, 3/4 e o teto

// Só os valores válidos (número finito) entram na escala.
function valoresValidos(dados) {
  return (dados ?? [])
    .map((d) => Number(d.valor))
    .filter((v) => Number.isFinite(v));
}

// Teto do eixo = maior valor exibido x 10 (sem arredondar, base em 0).
// Sem dados ou maior valor <= 0: teto 100.
function tetoDaSerie(dados) {
  const valores = valoresValidos(dados);
  const maior = valores.length ? Math.max(...valores) : 0;
  return maior > 0 ? maior * 10 : 100;
}

// Rótulo do eixo Y: abaixo de 1.000, reais inteiros ("R$ 200"); de 1.000
// em diante, o formato atual ("R$ 1 mil"), reaproveitando formatarEixo.
function rotuloEixoInvestido(valor) {
  if (valor < 1000) return `R$ ${Math.round(valor)}`;
  return formatarEixo(valor);
}

// Gráfico do total investido acumulado ao longo dos meses. Mantém o visual
// do GraficoEvolucao (linha + pontos + tooltip), mas com escala própria:
// o topo do eixo Y é 10x o maior valor da série.
function GraficoInvestimento({ dados = [], altura = 240, acoes }) {
  const { t } = useTranslation();
  const { ref, largura } = useLarguraGrafico();
  const [pontoAtivo, setPontoAtivo] = useState(null);

  if (dados.length === 0) {
    return (
      <div className={`card ${styles.card} ${styles.estado}`}>
        <div className={styles.estadoTopo}>{acoes}</div>
        <PiggyBank size={32} className={styles.estadoIcone} aria-hidden="true" />
        <p className={styles.estadoTitulo}>{t("dashboard.nenhumInvestimento")}</p>
        <p className="texto-secundario">{t("dashboard.nenhumInvestimentoTexto")}</p>
      </div>
    );
  }

  const umMes = dados.length === 1;
  const subtitulo = umMes
    ? t("dashboard.aportesUltimoMes")
    : t("dashboard.aportesUltimosMeses", { count: dados.length });

  const larguraUtil = Math.max(largura - MARGEM.esquerda - MARGEM.direita, 10);
  const alturaUtil = altura - MARGEM.topo - MARGEM.base;

  const teto = tetoDaSerie(dados);

  // Marcas da grade: de 0 ao teto, em QTD_MARCAS degraus iguais.
  const marcas = [];
  for (let i = 0; i <= QTD_MARCAS; i += 1) marcas.push((teto / QTD_MARCAS) * i);

  // Valor -> coordenada Y (base em 0).
  const posicaoY = (valor) =>
    MARGEM.topo + alturaUtil - (valor / teto) * alturaUtil;

  const posicaoX = (indice) => {
    if (dados.length === 1) return MARGEM.esquerda + larguraUtil / 2;
    const passo = (larguraUtil - RECUO * 2) / (dados.length - 1);
    return MARGEM.esquerda + RECUO + indice * passo;
  };

  const pontos = dados.map((d, i) => ({
    ...d,
    x: posicaoX(i),
    y: posicaoY(Number(d.valor) || 0),
  }));

  const linha = pontos
    .map((p, i) => `${i === 0 ? "M" : "L"}${p.x},${p.y}`)
    .join(" ");

  function handleMouseMove(event) {
    const caixa = event.currentTarget.getBoundingClientRect();
    const mouseX = event.clientX - caixa.left;
    let maisPerto = 0;
    let menorDistancia = Infinity;
    pontos.forEach((p, i) => {
      const distancia = Math.abs(p.x - mouseX);
      if (distancia < menorDistancia) {
        menorDistancia = distancia;
        maisPerto = i;
      }
    });
    setPontoAtivo(maisPerto);
  }

  const ponto = pontoAtivo !== null ? (pontos[pontoAtivo] ?? null) : null;

  const tooltipEsquerda = ponto
    ? Math.min(
        Math.max(ponto.x - LARGURA_TOOLTIP / 2, 0),
        largura - LARGURA_TOOLTIP,
      )
    : 0;

  // Evita rótulos de eixo repetidos (ex.: dois "R$ 0").
  let rotuloAnterior = null;

  return (
    <div className={`card ${styles.card}`}>
      <div className={styles.topo}>
        <div className={styles.cardTopo}>
          <h3>{t("dashboard.totalInvestido")}</h3>
          <p className="texto-secundario texto-pequeno">{subtitulo}</p>
        </div>
        {acoes}
      </div>

      <div className={styles.grafico} ref={ref}>
        <svg
          className={styles.svg}
          width={largura}
          height={altura}
          role="img"
          aria-label={`${t("dashboard.totalInvestido")}: ${dados
            .map((d) => `${d.mesCompleto ?? d.mes} ${formatarReal(Number(d.valor) || 0)}`)
            .join(", ")}`}
          onPointerMove={handleMouseMove}
          onPointerDown={handleMouseMove}
          onPointerLeave={() => setPontoAtivo(null)}
        >
          {/* Grade e rótulos do eixo Y */}
          {marcas.map((valor) => {
            const rotulo = rotuloEixoInvestido(valor);
            const repetido = rotulo === rotuloAnterior;
            rotuloAnterior = rotulo;
            return (
              <g key={valor}>
                <line
                  className={styles.grade}
                  x1={MARGEM.esquerda}
                  x2={largura - MARGEM.direita}
                  y1={posicaoY(valor)}
                  y2={posicaoY(valor)}
                />
                {!repetido && (
                  <text
                    className={styles.rotuloY}
                    x={MARGEM.esquerda - 14}
                    y={posicaoY(valor)}
                    textAnchor="end"
                    dominantBaseline="middle"
                  >
                    {rotulo}
                  </text>
                )}
              </g>
            );
          })}

          {/* Meses do eixo X */}
          {pontos.map((p) => (
            <text
              className={styles.rotuloX}
              key={p.chave ?? p.mes}
              x={p.x}
              y={altura - 6}
              textAnchor="middle"
            >
              {p.mes}
            </text>
          ))}

          {/* Guia vertical no hover */}
          {ponto && (
            <line
              className={styles.guia}
              x1={ponto.x}
              x2={ponto.x}
              y1={MARGEM.topo}
              y2={MARGEM.topo + alturaUtil}
            />
          )}

          {/* Linha (ou, com um único mês, só o ponto abaixo) */}
          {!umMes && <path className={styles.linha} d={linha} />}

          {/* Pontos de cada mês. Com um único mês, ponto preenchido r=5 na
              cor da linha (classe .pontoUnico). */}
          {pontos.map((p, i) => (
            <circle
              key={p.chave ?? p.mes}
              className={`${styles.ponto} ${umMes ? styles.pontoUnico : ""} ${
                pontoAtivo === i ? styles.pontoAtivo : ""
              }`}
              cx={p.x}
              cy={p.y}
              r={umMes ? 5 : pontoAtivo === i ? 6 : 4.5}
            />
          ))}
        </svg>

        {/* Tooltip acima do ponto, sem encobri-lo */}
        {ponto && (
          <div
            className={styles.tooltip}
            style={{
              left: tooltipEsquerda,
              top: Math.max(ponto.y - 58, 0),
              width: LARGURA_TOOLTIP,
            }}
          >
            <span className={styles.tooltipMes}>
              {ponto.mesCompleto ?? ponto.mes}
            </span>
            <strong className={styles.tooltipValor}>
              {formatarReal(Number(ponto.valor) || 0)}
            </strong>
          </div>
        )}
      </div>
    </div>
  );
}

export default GraficoInvestimento;

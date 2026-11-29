import { useEffect, useState } from "react";
import { Link } from "react-router-dom";

import styles from "./Pomar.module.css";
import { listarConquistas } from "../../service/Api";

// ============================================================
// MEU POMAR (/pomar)
// ------------------------------------------------------------
// Uma árvore florida (08-floracao-plena) por meta concluída, na cor
// escolhida para ela. As conquistas vêm de listarConquistas(): já chegam
// da mais recente para a mais antiga, com nome, valor, corArvore,
// criadaEm (pode ser nula) e concluidaEm.
// ============================================================

// Carrega as imagens das 4 cores de uma vez. As chaves vêm como
// "../../assets/<cor>/<arquivo>.png"; indexamos por cor e nome do arquivo.
const MODULOS_ARVORE = import.meta.glob(
  "../../assets/{rosa,branca,amarela,verde}/*.png",
  { eager: true, import: "default" },
);

const IMAGENS = {};
for (const [caminho, url] of Object.entries(MODULOS_ARVORE)) {
  const [, cor, arquivo] = caminho.match(/assets\/([^/]+)\/([^/]+)\.png$/);
  (IMAGENS[cor] ??= {})[arquivo] = url;
}

const COR_PADRAO = "rosa";
const ARVORE_FLORIDA = "08-floracao-plena";
const SEMENTE = "01-semente";
const ROTA_METAS = "/metas";

// Imagem de um estágio na cor pedida. Cor ausente/ inválida cai no padrão.
function imagemPara(cor, arquivo) {
  const porCor = IMAGENS[cor] ?? IMAGENS[COR_PADRAO];
  return porCor[arquivo];
}

// Formata valor como moeda brasileira (R$).
function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(Number(valor) || 0);
}

// Formata uma data "dd/mm/aaaa" no fuso local do usuário.
// O back-end manda criadaEm/concluidaEm como Instant (UTC, com "Z"), então
// um instante é convertido para o dia local com toLocaleDateString — assim
// uma conclusão à noite não "pula" para o dia seguinte. Um valor só com data
// (AAAA-MM-DD, sem hora) é formatado direto, sem criar Date, para não sofrer
// deslocamento de fuso. Ausente ou inválido devolve null (a linha some).
function formatarData(valor) {
  if (!valor) return null;
  const texto = String(valor);

  // Só data, sem hora: formata a partir das partes (sem fuso envolvido).
  const soData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (soData) {
    const [, ano, mes, dia] = soData;
    return `${dia}/${mes}/${ano}`;
  }

  // Instante (UTC/offset): converte para o dia local do usuário.
  const data = new Date(texto);
  if (Number.isNaN(data.getTime())) return null;
  return data.toLocaleDateString("pt-BR");
}

function Pomar() {
  const [conquistas, setConquistas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await listarConquistas();
        if (ativo) setConquistas(Array.isArray(lista) ? lista : []);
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
    <div className={styles.pomar}>
      <div className={styles.cabecalho}>
        <h1>Meu pomar</h1>
        <p className="texto-secundario">
          Cada meta concluída vira uma árvore florida.
        </p>
      </div>

      {carregando ? (
        <div className={`card ${styles.estado}`}>
          <p className="texto-secundario">Carregando seu pomar...</p>
        </div>
      ) : erro ? (
        <div className={`card ${styles.estado}`} role="alert">
          <p className="texto-secundario">
            Não foi possível carregar suas conquistas.
          </p>
        </div>
      ) : conquistas.length === 0 ? (
        <div className={`card ${styles.estado}`}>
          <img
            src={imagemPara(COR_PADRAO, SEMENTE)}
            alt="Semente da árvore da meta"
            className={styles.imagem}
          />
          <p className="texto-secundario">Termine sua primeira meta</p>
          <Link to={ROTA_METAS} className={styles.link}>
            Ir para Metas
          </Link>
        </div>
      ) : (
        <div className={styles.grade}>
          {conquistas.map((c) => {
            const cor = IMAGENS[c.corArvore] ? c.corArvore : COR_PADRAO;
            const criadaEm = formatarData(c.criadaEm);
            const concluidaEm = formatarData(c.concluidaEm);

            return (
              <article key={c.metaId} className={`card ${styles.cartao}`}>
                <img
                  src={imagemPara(cor, ARVORE_FLORIDA)}
                  alt={`Árvore da meta ${c.nome}`}
                  className={styles.imagem}
                />
                <h2 className={styles.nome}>{c.nome}</h2>
                <strong className={styles.valor}>{formatarMoeda(c.valor)}</strong>
                {criadaEm && (
                  <p className="texto-secundario texto-pequeno">
                    Criada em {criadaEm}
                  </p>
                )}
                {concluidaEm && (
                  <p className="texto-secundario texto-pequeno">
                    Concluída em {concluidaEm}
                  </p>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

export default Pomar;

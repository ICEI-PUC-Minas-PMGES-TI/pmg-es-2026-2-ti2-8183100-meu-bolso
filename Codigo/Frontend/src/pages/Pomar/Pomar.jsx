import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";

import styles from "./Pomar.module.css";
import { listarConquistas } from "../../service/Api";
import { formatadorData, formatadorNumero } from "../../utils/localizacao";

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

// Formata valor como moeda (R$), seguindo o idioma atual.
function formatarMoeda(valor) {
  return formatadorNumero({ style: "currency", currency: "BRL" }).format(
    Number(valor) || 0,
  );
}

// Formata uma data no fuso local do usuário, seguindo o idioma atual.
// O back-end manda criadaEm/concluidaEm como Instant (UTC, com "Z"), então
// um instante é convertido para o dia local — assim uma conclusão à noite
// não "pula" para o dia seguinte. Um valor só com data (AAAA-MM-DD, sem hora)
// é montado a partir das partes, sem deslocamento de fuso.
// Ausente ou inválido devolve null (a linha some).
function formatarData(valor) {
  if (!valor) return null;
  const texto = String(valor);

  // Só data, sem hora: monta a data local a partir das partes.
  const soData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (soData) {
    const [, ano, mes, dia] = soData;
    return formatadorData({ day: "2-digit", month: "2-digit", year: "numeric" }).format(
      new Date(Number(ano), Number(mes) - 1, Number(dia)),
    );
  }

  // Instante (UTC/offset): converte para o dia local do usuário.
  const data = new Date(texto);
  if (Number.isNaN(data.getTime())) return null;
  return formatadorData({ day: "2-digit", month: "2-digit", year: "numeric" }).format(data);
}

function Pomar() {
  const { t } = useTranslation();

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
        <h1>{t("pomar.titulo")}</h1>
        <p className="texto-secundario">{t("pomar.subtitulo")}</p>
      </div>

      {carregando ? (
        <div className={`card ${styles.estado}`}>
          <p className="texto-secundario">{t("pomar.carregando")}</p>
        </div>
      ) : erro ? (
        <div className={`card ${styles.estado}`} role="alert">
          <p className="texto-secundario">{t("pomar.erroCarregar")}</p>
        </div>
      ) : conquistas.length === 0 ? (
        <div className={`card ${styles.estado}`}>
          <img
            src={imagemPara(COR_PADRAO, SEMENTE)}
            alt={t("pomar.sementeAlt")}
            className={styles.imagem}
          />
          <p className="texto-secundario">{t("pomar.primeiraMeta")}</p>
          <Link to={ROTA_METAS} className={styles.link}>
            {t("pomar.irParaMetas")}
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
                  alt={t("pomar.arvoreAlt", { nome: c.nome })}
                  className={styles.imagem}
                />
                <h2 className={styles.nome}>{c.nome}</h2>
                <strong className={styles.valor}>{formatarMoeda(c.valor)}</strong>
                {criadaEm && (
                  <p className="texto-secundario texto-pequeno">
                    {t("pomar.criadaEm", { data: criadaEm })}
                  </p>
                )}
                {concluidaEm && (
                  <p className="texto-secundario texto-pequeno">
                    {t("pomar.concluidaEm", { data: concluidaEm })}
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
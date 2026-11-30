import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { CheckCircle2, Trophy } from "lucide-react";

import styles from "./Pomar.module.css";
import { listarMetas, listarConquistas } from "../../service/Api";
import { ehReserva } from "../../components/ReservaEmergencia/reserva";
import { formatadorNumero, formatadorData } from "../../utils/localizacao";

// ============================================================
// MEU POMAR (/pomar)
// ------------------------------------------------------------
// O pomar mostra TUDO e nada some dele. Combina duas fontes:
//  - metas (listarMetas): ativas e concluídas que ainda existem;
//  - conquistas (listarConquistas): metas que foram concluídas E excluídas,
//    que viram troféus permanentes.
//
// Cada card tem uma moldura conforme o estado:
//  - em progresso: sem moldura, árvore cresce pelo % (valorAtual / alvo);
//  - concluída e ainda existe (pode mudar; ex.: retirar dinheiro a desconclui):
//    moldura VERDE + "Você concluiu a meta!";
//  - conquista (meta já excluída): moldura AMARELA (troféu), floração plena.
//
// Progresso: objetivo usa valorAlvo; a reserva de emergência usa valorMinimo.
// ============================================================

// Carrega os 8 estágios das 4 cores de uma vez, organizados em { cor: [8 urls] }
// ordenados pelo nome do arquivo (01-... a 08-...).
const MODULOS_ARVORE = import.meta.glob(
  "../../assets/{rosa,branca,amarela,verde}/*.png",
  { eager: true, import: "default" },
);

const COR_IMAGENS = {};
for (const [caminho, url] of Object.entries(MODULOS_ARVORE)) {
  const [, cor] = caminho.match(/assets\/([^/]+)\//);
  (COR_IMAGENS[cor] ??= []).push({ caminho, url });
}
for (const cor of Object.keys(COR_IMAGENS)) {
  COR_IMAGENS[cor] = COR_IMAGENS[cor]
    .sort((a, b) => a.caminho.localeCompare(b.caminho))
    .map((i) => i.url);
}

const CORES = ["rosa", "branca", "amarela", "verde"];
const CORES_VALIDAS = new Set(CORES);
const COR_PADRAO = "rosa";

// Cor automática e ESTÁVEL a partir de um identificador (hash simples). A mesma
// meta recebe sempre a mesma cor, independente da ordem na grade.
function corAutomatica(id) {
  const texto = String(id ?? "");
  let soma = 0;
  for (let i = 0; i < texto.length; i++) soma = (soma + texto.charCodeAt(i)) % 997;
  return CORES[soma % CORES.length];
}

// Progresso em % inteiro (piso), limitado a 0–100. Para objetivo usa valorAlvo;
// para reserva usa valorMinimo. Alvo ausente/zero = 0%.
function progressoDaMeta(meta) {
  const alvo = ehReserva(meta)
    ? Number(meta?.valorMinimo)
    : Number(meta?.valorAlvo);
  if (!Number.isFinite(alvo) || alvo <= 0) return 0;
  const guardado = Number(meta?.valorAtual) || 0;
  const pct = Math.floor((guardado / alvo) * 100);
  return Math.min(Math.max(pct, 0), 100);
}

// Índice do estágio (0 a 7) conforme o percentual. Mesma escala da "Minha
// árvore" do Dashboard, para o crescimento ser consistente nas duas telas.
function estagioPara(pct) {
  if (pct <= 0) return 0;
  if (pct <= 9) return 1;
  if (pct <= 24) return 2;
  if (pct <= 49) return 3;
  if (pct <= 74) return 4;
  if (pct <= 89) return 5;
  if (pct <= 99) return 6;
  return 7;
}

// Imagem do estágio na cor pedida (cai no padrão se a cor for inválida).
function imagemPara(pct, cor) {
  const imagens = COR_IMAGENS[CORES_VALIDAS.has(cor) ? cor : COR_PADRAO];
  return imagens[estagioPara(pct)];
}

// Cor da árvore no pomar. Se o usuário escolheu uma cor diferente do padrão,
// respeita a escolha; caso contrário (padrão/ausente), varia por meta com uma
// cor automática estável derivada do id. `id` identifica a meta/conquista.
function corDaMeta(meta, id) {
  const cor = meta?.corArvore;
  if (CORES_VALIDAS.has(cor) && cor !== COR_PADRAO) return cor; // escolha do usuário
  return corAutomatica(id);
}

function formatarMoeda(valor) {
  return formatadorNumero({ style: "currency", currency: "BRL" }).format(
    Number(valor) || 0,
  );
}

// Formata uma data (Instant UTC "....Z" ou "AAAA-MM-DD") para dd/mm/aaaa no
// fuso/idioma atual. Ausente ou inválida devolve null (a linha some).
function formatarData(valor) {
  if (!valor) return null;
  const texto = String(valor);
  const soData = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const data = soData
    ? new Date(Number(soData[1]), Number(soData[2]) - 1, Number(soData[3]))
    : new Date(texto);
  if (Number.isNaN(data.getTime())) return null;
  return formatadorData({ day: "2-digit", month: "2-digit", year: "numeric" }).format(data);
}

function Pomar() {
  const { t } = useTranslation();

  const [itens, setItens] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState(false);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        // As duas fontes do pomar. Conquista é tolerante a falha: se não vier,
        // o pomar ainda mostra as metas.
        const [metas, conquistas] = await Promise.all([
          listarMetas(),
          listarConquistas().catch(() => []),
        ]);

        const metasArr = Array.isArray(metas) ? metas : [];
        const conquistasArr = Array.isArray(conquistas) ? conquistas : [];

        // Cada meta vira um item do pomar (vivo).
        const itensMeta = metasArr.map((meta) => {
          const reserva = ehReserva(meta);
          const alvo = reserva ? meta.valorMinimo : meta.valorAlvo;
          return {
            chave: `meta:${meta.id ?? meta._id}`,
            tipo: "meta",
            nome: meta.nome,
            reserva,
            concluida: Boolean(meta.concluidaEm),
            pct: progressoDaMeta(meta),
            cor: corDaMeta(meta, meta.id ?? meta._id),
            valorAtual: meta.valorAtual,
            alvo,
            criadaEm: meta.criadaEm, // início da meta
            concluidaEm: meta.concluidaEm, // quando foi concluída
          };
        });

        // Conquistas de metas que ainda existem seriam duplicatas (a meta viva
        // já aparece acima). Só entram as conquistas cujo metaId não está mais
        // entre as metas: são as metas concluídas E excluídas (troféus).
        const idsDasMetas = new Set(metasArr.map((m) => String(m.id ?? m._id)));
        const itensConquista = conquistasArr
          .filter((c) => !idsDasMetas.has(String(c.metaId)))
          .map((c) => ({
            chave: `conquista:${c.metaId}`,
            tipo: "conquista",
            nome: c.nome,
            reserva: false,
            concluida: true,
            pct: 100, // troféu: sempre floração plena
            cor: corDaMeta(c, c.metaId),
            valorAtual: c.valor,
            alvo: c.valor,
            criadaEm: c.criadaEm, // início da meta
            concluidaEm: c.concluidaEm, // quando virou conquista
          }));

        if (ativo) setItens([...itensMeta, ...itensConquista]);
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

  const vazio = !carregando && !erro && itens.length === 0;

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
      ) : vazio ? (
        <div className={`card ${styles.estado}`}>
          <img
            src={imagemPara(0, COR_PADRAO)}
            alt={t("pomar.sementeAlt")}
            className={styles.imagem}
          />
          <p className="texto-secundario">{t("pomar.primeiraMeta")}</p>
          <Link to="/metas" className={styles.link}>
            {t("pomar.irParaMetas")}
          </Link>
        </div>
      ) : (
        <div className={styles.grade}>
          {itens.map((item) => {
            const trofeu = item.tipo === "conquista"; // meta já excluída
            // Moldura: amarela = troféu (excluída); verde = concluída viva.
            const moldura = trofeu
              ? styles.cartaoTrofeu
              : item.concluida
              ? styles.cartaoConcluida
              : "";

            return (
              <article key={item.chave} className={`card ${styles.cartao} ${moldura}`}>
                {trofeu && (
                  <span className={styles.selo}>
                    <Trophy size={13} aria-hidden="true" />
                    {t("pomar.trofeu")}
                  </span>
                )}

                <img
                  src={imagemPara(item.pct, item.cor)}
                  alt={t("pomar.arvoreAlt", { nome: item.nome })}
                  className={styles.imagem}
                />
                <h2 className={styles.nome}>{item.nome}</h2>

                {/* Barra de progresso (0–100%) */}
                <div
                  className={styles.barra}
                  role="progressbar"
                  aria-valuenow={item.pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span
                    className={styles.barraPreenchida}
                    style={{ width: `${item.pct}%` }}
                  />
                </div>

                {item.concluida ? (
                  <>
                    <p className={`${styles.concluida} ${trofeu ? styles.concluidaTrofeu : ""}`}>
                      <CheckCircle2 size={16} aria-hidden="true" />
                      {t("pomar.concluida")}
                    </p>
                    {/* Meta concluída (verde ou troféu): início e conclusão. */}
                    {formatarData(item.criadaEm) && (
                      <span className="texto-secundario texto-pequeno">
                        {t("pomar.criadaEm", { data: formatarData(item.criadaEm) })}
                      </span>
                    )}
                    {formatarData(item.concluidaEm) && (
                      <span className="texto-secundario texto-pequeno">
                        {t("pomar.concluidaEm", { data: formatarData(item.concluidaEm) })}
                      </span>
                    )}
                  </>
                ) : item.reserva && !(Number(item.alvo) > 0) ? (
                  <p className="texto-secundario texto-pequeno">
                    {t("pomar.reservaSemMinimo", {
                      atual: formatarMoeda(item.valorAtual),
                    })}
                  </p>
                ) : (
                  <p className="texto-secundario texto-pequeno">
                    {t("pomar.progresso", {
                      atual: formatarMoeda(item.valorAtual),
                      alvo: formatarMoeda(item.alvo),
                      pct: item.pct,
                    })}
                  </p>
                )}

                {item.reserva && (
                  <span className="texto-secundario texto-pequeno">
                    {t("pomar.minimoReserva")}
                  </span>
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

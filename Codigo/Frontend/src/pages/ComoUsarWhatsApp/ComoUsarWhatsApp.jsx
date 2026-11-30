
import {
  MessageCircle,
  Phone,
  Landmark,
  Send,
  ListOrdered,
  CircleCheck,
  ArrowUpCircle,
  ArrowDownCircle,
  PiggyBank,
  HandCoins,
  ArrowLeftRight,
  BarChart3,
  Info,
} from "lucide-react";
import { useTranslation } from "react-i18next";
import { obterUsuario } from "../../service/Api";
import styles from "./ComoUsarWhatsApp.module.css";

// Palavra que inicia a conversa. Deve permanecer igual ao backend.
const PALAVRA_ATIVACAO = "meu bolso";

// Número oficial do bot.
const NUMERO_OFICIAL = "5531973421628";

const NUMERO_BOT =
  (import.meta.env.VITE_WHATSAPP_NUMERO || "").replace(/\D/g, "") ||
  NUMERO_OFICIAL;

// "5531999990000" -> "+55 (31) 99999-0000"
function formatarNumeroBot(digitos) {
  const m = digitos.match(/^(\d{2})(\d{2})(\d{4,5})(\d{4})$/);
  return m ? `+${m[1]} (${m[2]}) ${m[3]}-${m[4]}` : `+${digitos}`;
}

function formatarTelefone(digitos) {
  const d = (digitos || "")
    .replace(/\D/g, "")
    .replace(/^55(?=\d{10,11}$)/, "");

  if (d.length === 11) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
  }

  if (d.length === 10) {
    return `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
  }

  return digitos || "";
}

// Conversa de exemplo. Mantida em português porque representa
// as respostas reais que o backend envia atualmente.
const EXEMPLO = [
  { de: "voce", texto: PALAVRA_ATIVACAO },
  {
    de: "bot",
    texto:
      "Olá! Eu sou o bot do Meu Bolso. 💰\nO que você deseja fazer?\n…\n2 - Registrar gasto\n…",
  },
  { de: "voce", texto: "2" },
  { de: "bot", texto: "Qual o valor do gasto? (ex.: 25,90)" },
  { de: "voce", texto: "25,90" },
  {
    de: "bot",
    texto: "Qual a categoria?\n1 - Alimentação\n2 - Transporte\n…",
  },
  { de: "voce", texto: "1" },
  {
    de: "bot",
    texto:
      'Escreva uma descrição curta (ex.: Mercado do mês).\nOu envie - para usar "Alimentação".',
  },
  { de: "voce", texto: "Mercado" },
  {
    de: "bot",
    texto:
      "De qual conta o dinheiro saiu?\n1 - Inter (saldo R$ 630,00)\n2 - Nubank (saldo R$ 291,00)",
  },
  { de: "voce", texto: "1" },
  {
    de: "bot",
    texto:
      "Confirma o gasto?\n💸 Valor: R$ 25,90\n🏷️ Categoria: Alimentação\n📝 Descrição: Mercado\n🏦 Conta: Inter\n📅 Data: (hoje)\n\n1 - Confirmar\n2 - Cancelar",
  },
  { de: "voce", texto: "1" },
  {
    de: "bot",
    texto: "✅ Gasto de R$ 25,90 registrado em Inter.",
  },
];

function ComoUsarWhatsApp() {
  const { t } = useTranslation();

  const EXEMPLO = t("whatsapp.exemploConversa", {
    returnObjects: true,
  }).map((mensagem) => ({
    ...mensagem,
    texto: mensagem.texto.replace(
      "{{palavra}}",
      PALAVRA_ATIVACAO
    ),
  }));

  const usuario = obterUsuario();
  const telefone = formatarTelefone(usuario?.telefone);

  const linkWhatsApp = `https://wa.me/${NUMERO_BOT}?text=${encodeURIComponent(
    PALAVRA_ATIVACAO
  )}`;

  const OPCOES = [
    {
      numero: 1,
      icone: ArrowUpCircle,
      titulo: t("whatsapp.opcoes.deposito"),
      passos: [
        t("whatsapp.opcoes.valor"),
        t("whatsapp.opcoes.categoria"),
        t("whatsapp.opcoes.descricao"),
        t("whatsapp.opcoes.contaEntrada"),
        t("whatsapp.opcoes.confirmacao"),
      ],
    },
    {
      numero: 2,
      icone: ArrowDownCircle,
      titulo: t("whatsapp.opcoes.gasto"),
      passos: [
        t("whatsapp.opcoes.valor"),
        t("whatsapp.opcoes.categoria"),
        t("whatsapp.opcoes.descricao"),
        t("whatsapp.opcoes.contaSaida"),
        t("whatsapp.opcoes.confirmacao"),
      ],
    },
    {
      numero: 3,
      icone: PiggyBank,
      titulo: t("whatsapp.opcoes.depositarMeta"),
      passos: [
        t("whatsapp.opcoes.valor"),
        t("whatsapp.opcoes.meta"),
        t("whatsapp.opcoes.contaSaida"),
        t("whatsapp.opcoes.confirmacao"),
      ],
    },
    {
      numero: 4,
      icone: HandCoins,
      titulo: t("whatsapp.opcoes.retirarMeta"),
      passos: [
        t("whatsapp.opcoes.valor"),
        t("whatsapp.opcoes.meta"),
        t("whatsapp.opcoes.contaParaOndeVai"),
        t("whatsapp.opcoes.confirmacao"),
      ],
    },
    {
      numero: 5,
      icone: ArrowLeftRight,
      titulo: t("whatsapp.opcoes.transferir"),
      passos: [
        t("whatsapp.opcoes.valor"),
        t("whatsapp.opcoes.contaOrigem"),
        t("whatsapp.opcoes.contaDestino"),
        t("whatsapp.opcoes.confirmacao"),
      ],
    },
    {
      numero: 6,
      icone: BarChart3,
      titulo: t("whatsapp.opcoes.saldos"),
      passos: [t("whatsapp.opcoes.resumoSaldos")],
    },
  ];

  const COMANDOS = [
    {
      comando: "0",
      descricao: t("whatsapp.comandos.encerrar"),
    },
    {
      comando: "menu",
      descricao: t("whatsapp.comandos.menu"),
    },
    {
      comando: "2",
      descricao: t("whatsapp.comandos.cancelar"),
    },
    {
      comando: "-",
      descricao: t("whatsapp.comandos.descricao"),
    },
  ];

  return (
    <div className={styles.pagina}>
      {/* Cabeçalho */}
      <header className={styles.cabecalho}>
        <span className={styles.selo} aria-hidden="true">
          <MessageCircle size={28} />
        </span>

        <div>
          <h1>{t("whatsapp.titulo")}</h1>
          <p className="texto-secundario">
            {t("whatsapp.subtitulo")}
          </p>
        </div>

        {/* Número do bot */}
        <div className={`card ${styles.numeroBot}`}>
          <span className={styles.numeroRotulo}>
            {t("whatsapp.numeroBot")}
          </span>

          <strong className={styles.numeroValor}>
            {formatarNumeroBot(NUMERO_BOT)}
          </strong>

          <a
            className={`btn btn-verde ${styles.botaoAbrir}`}
            href={linkWhatsApp}
            target="_blank"
            rel="noopener noreferrer"
          >
            <Send size={18} aria-hidden="true" />
            {t("whatsapp.abrir")}
          </a>
        </div>
      </header>

      {/* Antes de começar */}
      <section className={styles.secao} aria-labelledby="antes">
        <h2 id="antes">{t("whatsapp.antesTitulo")}</h2>

        <div className={styles.grade2}>
          <article className={`card ${styles.requisito}`}>
            <Phone
              size={22}
              aria-hidden="true"
              className={styles.iconeRequisito}
            />

            <div>
              <h3>{t("whatsapp.mesmoTelefoneTitulo")}</h3>

              <p className="texto-secundario">
                {t("whatsapp.mesmoTelefoneTexto")}{" "}

                {telefone ? (
                  <>
                    {t("whatsapp.telefoneCadastrado")}{" "}
                    <strong>{telefone}</strong>.
                  </>
                ) : null}{" "}

                {t("whatsapp.paraTrocarTelefone")}{" "}
                <strong>{t("whatsapp.editarPerfil")}</strong>{" "}
                {t("whatsapp.noMenuNome")}
              </p>
            </div>
          </article>

          <article className={`card ${styles.requisito}`}>
            <Landmark
              size={22}
              aria-hidden="true"
              className={styles.iconeRequisito}
            />

            <div>
              <h3>{t("whatsapp.contaTitulo")}</h3>

              <p className="texto-secundario">
                {t("whatsapp.contaTexto")}{" "}
                <strong>{t("whatsapp.carteiras")}</strong>.{" "}
                {t("whatsapp.transferenciasTexto")}
              </p>
            </div>
          </article>
        </div>
      </section>

      {/* Como funciona */}
      <section className={styles.secao} aria-labelledby="como">
        <h2 id="como">{t("whatsapp.comoFunciona")}</h2>

        <ol className={styles.passos}>
          <li className="card">
            <span className={styles.numeroPasso} aria-hidden="true">
              1
            </span>

            <Send size={20} aria-hidden="true" />

            <h3>{t("whatsapp.chamarBot")}</h3>

            <p className="texto-secundario">
              {t("whatsapp.chamarBotTexto").split(
                "a palavra de ativação"
              )[0]}
              <code className={styles.codigo}>
                {PALAVRA_ATIVACAO}
              </code>
              {t("whatsapp.chamarBotTexto").includes(
                "a palavra de ativação"
              )
                ? t("whatsapp.chamarBotTexto").split(
                    "a palavra de ativação"
                  )[1]
                : ""}
            </p>
          </li>

          <li className="card">
            <span className={styles.numeroPasso} aria-hidden="true">
              2
            </span>

            <ListOrdered size={20} aria-hidden="true" />

            <h3>{t("whatsapp.escolherOpcao")}</h3>

            <p className="texto-secundario">
              {t("whatsapp.escolherOpcaoTexto")}
            </p>
          </li>

          <li className="card">
            <span className={styles.numeroPasso} aria-hidden="true">
              3
            </span>

            <MessageCircle size={20} aria-hidden="true" />

            <h3>{t("whatsapp.responderPerguntas")}</h3>

            <p className="texto-secundario">
              {t("whatsapp.responderPerguntasTexto")}
            </p>
          </li>

          <li className="card">
            <span className={styles.numeroPasso} aria-hidden="true">
              4
            </span>

            <CircleCheck size={20} aria-hidden="true" />

            <h3>{t("whatsapp.confirmar")}</h3>

            <p className="texto-secundario">
              {t("whatsapp.confirmarTexto")}
            </p>
          </li>
        </ol>
      </section>

      {/* Opções do menu */}
      <section className={styles.secao} aria-labelledby="opcoes">
        <h2 id="opcoes">{t("whatsapp.opcoesTitulo")}</h2>

        <ul className={styles.opcoes}>
          {OPCOES.map(({ numero, icone: Icone, titulo, passos }) => (
            <li
              key={numero}
              className={`card ${styles.opcao}`}
            >
              <div className={styles.opcaoTopo}>
                <span
                  className={styles.opcaoNumero}
                  aria-hidden="true"
                >
                  {numero}
                </span>

                <Icone
                  size={20}
                  aria-hidden="true"
                  className={styles.opcaoIcone}
                />

                <h3>
                  <span className={styles.srOnly}>
                    {t("whatsapp.opcao")} {numero}:{" "}
                  </span>
                  {titulo}
                </h3>
              </div>

              <p
                className={`texto-secundario texto-pequeno ${styles.opcaoPassos}`}
              >
                {passos.join(" → ")}
              </p>
            </li>
          ))}
        </ul>
      </section>

      {/* Exemplo + comandos */}
      <div className={styles.grade2}>
        <section className={styles.secao} aria-labelledby="exemplo">
          <h2 id="exemplo">
            {t("whatsapp.exemploTitulo")}
          </h2>

          <p className="texto-secundario">
            {t("whatsapp.exemploAviso")}
          </p>

          <ol
            className={styles.chat}
            aria-label={t("whatsapp.exemploAria")}
          >
            {EXEMPLO.map((m, i) => (
              <li
                key={i}
                className={`${styles.balao} ${
                  m.de === "voce"
                    ? styles.balaoVoce
                    : styles.balaoBot
                }`}
              >
                <span className={styles.srOnly}>
                  {m.de === "voce"
                    ? `${t("whatsapp.voce")}: `
                    : `${t("whatsapp.bot")}: `}
                </span>

                {m.texto}
              </li>
            ))}
          </ol>
        </section>

        <div className={styles.coluna}>
          {/* Comandos */}
          <section className={styles.secao} aria-labelledby="comandos">
            <h2 id="comandos">
              {t("whatsapp.comandosTitulo")}
            </h2>

            <dl className={`card ${styles.comandos}`}>
              {COMANDOS.map(({ comando, descricao }) => (
                <div key={comando} className={styles.comando}>
                  <dt>
                    <code className={styles.codigo}>
                      {comando}
                    </code>
                  </dt>

                  <dd className="texto-secundario">
                    {descricao}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          {/* Valores */}
          <section className={styles.secao} aria-labelledby="valores">
            <h2 id="valores">
              {t("whatsapp.valoresTitulo")}
            </h2>

            <div className="card">
              <p className="texto-secundario">
                {t("whatsapp.valoresTexto")}
              </p>

              <p className={styles.valores}>
                {["50", "25,90", "25.90", "R$ 1.234,56"].map((v) => (
                  <code key={v} className={styles.codigo}>
                    {v}
                  </code>
                ))}
              </p>
            </div>
          </section>

          {/* Bom saber */}
          <section className={styles.secao} aria-labelledby="saber">
            <h2 id="saber">
              {t("whatsapp.bomSaber")}
            </h2>

            <ul className={`card ${styles.avisos}`}>
              {t("whatsapp.avisos", {
                returnObjects: true,
              }).map((aviso, i) => (
                <li key={i}>
                  <Info size={16} aria-hidden="true" />
                  {aviso}
                </li>
              ))}
            </ul>
          </section>
        </div>
      </div>
    </div>
  );
}

export default ComoUsarWhatsApp;

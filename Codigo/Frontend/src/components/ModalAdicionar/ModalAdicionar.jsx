import { useState } from "react";
import { useTranslation } from "react-i18next";
import { X, CreditCard, Landmark, Wallet } from "lucide-react";
import { BANCOS, bancoDe } from "../../data/bancos";
import styles from "./ModalAdicionar.module.css";

// Opções do seletor de banco, ordenadas pelo nome (A-Z).
const OPCOES_BANCO = Object.keys(BANCOS)
  .map((chave) => ({ chave, nome: bancoDe(chave).nome }))
  .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"));

/**
 * Modal para adicionar OU editar um item da carteira.
 * Etapa 1: escolher o tipo (apenas ao adicionar).
 * Etapa 2: campos básicos. Sem número completo, CVV ou senha.
 *
 * props:
 *  - aberto: boolean
 *  - onFechar: fecha o modal
 *  - onSalvar: (item) => void  — recebe o item montado (novo ou editado)
 *  - contas: lista de contas já cadastradas (para os seletores)
 *  - itemEditando: item existente para edição (ou null para adicionar)
 */
// Textos de cada tipo vêm do idioma (chaves em carteirasModal).
const tiposDisponiveis = [
  { tipo: "cartao", icone: CreditCard, nome: "carteirasModal.tipoCartaoNome", descricao: "carteirasModal.tipoCartaoDesc" },
  { tipo: "conta", icone: Landmark, nome: "carteirasModal.tipoContaNome", descricao: "carteirasModal.tipoContaDesc" },
  { tipo: "dinheiro", icone: Wallet, nome: "carteirasModal.tipoDinheiroNome", descricao: "carteirasModal.tipoDinheiroDesc" },
];

const formInicial = {
  apelido: "",
  // cartão
  subtipo: "credito",
  banco: "",
  bandeira: "",
  titular: "",
  validade: "",
  ultimosDigitos: "",
  limite: "",
  contaId: "",
  // conta
  instituicao: "",
  saldo: "",
  posicao: "",
  // dinheiro
  valor: "",
};

/** Número -> string editável no input (sem forçar formato de moeda). */
function numParaTexto(n) {
  return n == null ? "" : String(n);
}

// Posições de destaque (ordem fixa), iguais para contas e cartões.
const POSICOES_DESTAQUE = ["principal", "secundaria", "terciaria"];

/** Primeira posição de destaque ainda livre na lista; "" (não destacar) se as 3 ocupadas. */
function primeiraPosicaoLivre(itens) {
  const usadas = new Set(itens.map((c) => c.posicao).filter(Boolean));
  return POSICOES_DESTAQUE.find((p) => !usadas.has(p)) ?? "";
}

/** Monta o estado do formulário a partir de um item existente. */
function formDoItem(item) {
  if (!item) return formInicial;
  return {
    ...formInicial,
    apelido: item.apelido || "",
    subtipo: item.subtipo || "credito",
    banco: item.banco || "",
    bandeira: item.bandeira || "",
    titular: item.titular || "",
    validade: item.validade || "",
    ultimosDigitos: item.ultimosDigitos || "",
    limite: numParaTexto(item.limite),
    contaId: item.contaId || "",
    instituicao: item.instituicao || "",
    saldo: numParaTexto(item.saldo),
    posicao: item.posicao || "",
    valor: numParaTexto(item.tipo === "dinheiro" ? item.saldo : undefined),
  };
}

function ModalAdicionar({ aberto, onFechar, onSalvar, contas = [], cartoes = [], itemEditando = null, tipoInicial = null }) {
  const { t } = useTranslation();
  const editando = Boolean(itemEditando);
  // Estado inicializado a partir das props. O componente é remontado via
  // `key` no pai sempre que muda o alvo (adicionar x editar um item), então
  // não é preciso sincronizar com useEffect.
  const [tipoSelecionado, setTipoSelecionado] = useState(
    itemEditando ? itemEditando.tipo : tipoInicial
  );
  const [erros, setErros] = useState({});
  const [form, setForm] = useState(() => {
    if (itemEditando) return formDoItem(itemEditando);
    // Nova conta/cartão: já sugere a primeira posição de destaque livre,
    // contada na lista do próprio tipo (conta não conta cartão e vice-versa).
    if ((tipoInicial ?? null) === "conta") {
      return { ...formInicial, posicao: primeiraPosicaoLivre(contas) };
    }
    if ((tipoInicial ?? null) === "cartao") {
      return { ...formInicial, posicao: primeiraPosicaoLivre(cartoes) };
    }
    return formInicial;
  });

  if (!aberto) return null;

  function fecharResetando() {
    setTipoSelecionado(null);
    setForm(formInicial);
    onFechar();
  }

  function atualizar(campo, valor) {
    setForm((f) => ({ ...f, [campo]: valor }));
    // limpa a mensagem de erro do campo ao editá-lo
    setErros((e) => (e[campo] ? { ...e, [campo]: undefined } : e));
  }

  // Aceita "1.234,56" (pt) e "1,234.56" / "38.9" (en): quando os dois separadores
  // aparecem, o último é o decimal.
  function converterValor(texto) {
    if (texto === "" || texto == null) return undefined;
    let limpo = String(texto).replace(/[^\d,.-]/g, "");
    const virgula = limpo.lastIndexOf(",");
    const ponto = limpo.lastIndexOf(".");
    if (virgula > -1 && ponto > -1) {
      limpo =
        virgula > ponto
          ? limpo.replace(/\./g, "").replace(",", ".")
          : limpo.replace(/,/g, "");
    } else if (virgula > -1) {
      limpo = limpo.replace(",", ".");
    } else if (/^-?\d{1,3}(\.\d{3})+$/.test(limpo)) {
      limpo = limpo.replace(/\./g, ""); // "1.234" = mil duzentos e trinta e quatro
    }
    const n = parseFloat(limpo);
    return Number.isFinite(n) ? n : undefined;
  }

  function montarItem() {
    const base = { tipo: tipoSelecionado };
    // preserva id ao editar
    if (editando) base.id = itemEditando.id;

    if (tipoSelecionado === "cartao") {
      const digitos = form.ultimosDigitos.replace(/\D/g, "").slice(0, 4);
      const limite = converterValor(form.limite);
      return {
        ...base,
        apelido: form.apelido.trim() || t("carteiras.padraoCartao"),
        subtipo: form.subtipo,
        ...(form.banco ? { banco: form.banco } : {}),
        ...(form.bandeira ? { bandeira: form.bandeira } : {}),
        ...(form.titular.trim() ? { titular: form.titular.trim() } : {}),
        ...(form.validade.trim() ? { validade: form.validade.trim() } : {}),
        ...(digitos ? { ultimosDigitos: digitos } : {}),
        ...(form.subtipo === "credito" && limite != null ? { limite } : {}),
        ...(form.contaId ? { contaId: form.contaId } : {}),
        ...(editando && itemEditando.faturaAtual != null
          ? { faturaAtual: itemEditando.faturaAtual }
          : {}),
        posicao: form.posicao || null,
        tema: itemEditando?.tema || "roxo",
      };
    }

    if (tipoSelecionado === "conta") {
      // instituicao fica com o nome do banco (compatibilidade com cards antigos)
      const instituicao =
        form.banco && form.banco !== "outro"
          ? bancoDe(form.banco).nome
          : form.instituicao.trim();
      return {
        ...base,
        apelido: form.apelido.trim() || t("carteiras.conta"),
        ...(form.banco ? { banco: form.banco } : {}),
        ...(instituicao ? { instituicao } : {}),
        saldo: converterValor(form.saldo) ?? 0,
        posicao: form.posicao || null,
      };
    }

    // dinheiro
    return {
      ...base,
      apelido: form.apelido.trim() || t("carteiras.dinheiro"),
      saldo: converterValor(form.valor) ?? 0,
    };
  }

  // Valida os campos obrigatórios do cartão. Retorna um mapa campo->mensagem.
  function validarCartao() {
    const e = {};
    if (!form.apelido.trim()) e.apelido = t("carteirasModal.erroApelido");
    if (!form.subtipo) e.subtipo = t("carteirasModal.erroTipoCartao");
    if (!form.banco) e.banco = t("carteirasModal.erroBanco");
    if (!form.bandeira) e.bandeira = t("carteirasModal.erroBandeira");
    if (!/^\d{4}$/.test(form.ultimosDigitos))
      e.ultimosDigitos = t("carteirasModal.erroDigitos");
    // Limite obrigatório no crédito: precisa ser um número maior que zero.
    if (form.subtipo === "credito") {
      const limite = converterValor(form.limite);
      if (limite == null || limite <= 0)
        e.limite = t("carteirasModal.erroLimite");
    }
    return e;
  }

  // Obrigatórios da conta: apelido e banco.
  function validarConta() {
    const e = {};
    if (!form.apelido.trim()) e.apelido = t("carteirasModal.erroApelido");
    if (!form.banco) e.banco = t("carteirasModal.erroBanco");
    return e;
  }

  function handleSubmit(e) {
    e.preventDefault();

    if (tipoSelecionado === "cartao" || tipoSelecionado === "conta") {
      const novosErros =
        tipoSelecionado === "cartao" ? validarCartao() : validarConta();
      setErros(novosErros);
      if (Object.keys(novosErros).length > 0) return; // bloqueia o envio
    }

    if (onSalvar) onSalvar(montarItem());
    fecharResetando();
  }

  const tituloModal = editando
    ? t("carteirasModal.editarItem")
    : tipoSelecionado
    ? t("carteirasModal.dadosBasicos")
    : t("carteirasModal.oQueAdicionar");

  return (
    <div className={styles.overlay} onClick={fecharResetando}>
      <div
        className={styles.modal}
        role="dialog"
        aria-modal="true"
        aria-label={editando ? t("carteirasModal.ariaEditar") : t("carteirasModal.ariaAdicionar")}
        onClick={(e) => e.stopPropagation()}
      >
        <header className={styles.cabecalho}>
          <h2>{tituloModal}</h2>
          <button
            className={styles.botaoFechar}
            type="button"
            onClick={fecharResetando}
            aria-label={t("comum.fechar")}
          >
            <X size={20} />
          </button>
        </header>

        {/* Etapa 1: escolher o tipo (somente ao adicionar) */}
        {!tipoSelecionado && !editando && (
          <div className={styles.grade}>
            {tiposDisponiveis.map((opcao) => {
              const Icone = opcao.icone;
              return (
                <button
                  key={opcao.tipo}
                  type="button"
                  className={styles.opcao}
                  onClick={() => {
                    if (opcao.tipo === "conta") {
                      setForm((f) => ({
                        ...f,
                        posicao: primeiraPosicaoLivre(contas),
                      }));
                    } else if (opcao.tipo === "cartao") {
                      setForm((f) => ({
                        ...f,
                        posicao: primeiraPosicaoLivre(cartoes),
                      }));
                    }
                    setTipoSelecionado(opcao.tipo);
                  }}
                >
                  <span className={styles.opcaoIcone}>
                    <Icone size={22} />
                  </span>
                  <strong>{t(opcao.nome)}</strong>
                  <span className={styles.opcaoDescricao}>
                    {t(opcao.descricao)}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* Etapa 2: campos básicos por tipo */}
        {tipoSelecionado && (
          <form className={styles.form} onSubmit={handleSubmit}>
            <CamposPorTipo
              tipo={tipoSelecionado}
              form={form}
              atualizar={atualizar}
              contas={contas}
              erros={erros}
            />

            <div className={styles.formAcoes}>
              {!editando && !tipoInicial && (
                <button
                  type="button"
                  className={styles.btnVoltar}
                  onClick={() => setTipoSelecionado(null)}
                >
                  {t("comum.voltar")}
                </button>
              )}
              <button type="submit" className={styles.btnSalvar}>
                {t("comum.salvar")}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

function CamposPorTipo({ tipo, form, atualizar, contas, erros = {} }) {
  const { t } = useTranslation();
  const temContas = contas.length > 0;
  // classe do campo (adiciona borda vermelha quando há erro)
  const cls = (campo) =>
    `${styles.campo} ${erros[campo] ? styles.campoErro : ""}`;

  return (
    <>
      <div className={cls("apelido")}>
        <label htmlFor="apelido">{t("carteirasModal.apelido")}</label>
        <input
          id="apelido"
          type="text"
          placeholder={t("carteirasModal.apelidoPlaceholder")}
          value={form.apelido}
          onChange={(e) => atualizar("apelido", e.target.value)}
        />
        {erros.apelido && (
          <span className={styles.mensagemErro}>{erros.apelido}</span>
        )}
      </div>

      {tipo === "cartao" && (
        <>
          <div className={cls("subtipo")}>
            <label htmlFor="subtipo">{t("carteirasModal.tipoDoCartao")}</label>
            <select
              id="subtipo"
              value={form.subtipo}
              onChange={(e) => atualizar("subtipo", e.target.value)}
            >
              <option value="credito">{t("carteirasModal.credito")}</option>
              <option value="debito">{t("carteirasModal.debito")}</option>
            </select>
            {erros.subtipo && (
              <span className={styles.mensagemErro}>{erros.subtipo}</span>
            )}
          </div>

          <div className={cls("banco")}>
            <label htmlFor="banco">{t("carteirasModal.banco")}</label>
            <select
              id="banco"
              value={form.banco}
              onChange={(e) => atualizar("banco", e.target.value)}
            >
              <option value="" disabled>
                {t("carteirasModal.selecione")}
              </option>
              {OPCOES_BANCO.map((b) => (
                <option key={b.chave} value={b.chave}>
                  {b.nome}
                </option>
              ))}
              <option value="outro">{t("carteiras.outroBanco")}</option>
            </select>
            {erros.banco && (
              <span className={styles.mensagemErro}>{erros.banco}</span>
            )}
          </div>

          <div className={styles.campo}>
            <label htmlFor="titular">{t("carteirasModal.titular")}</label>
            <input
              id="titular"
              type="text"
              placeholder={t("carteirasModal.titularPlaceholder")}
              value={form.titular}
              onChange={(e) => atualizar("titular", e.target.value)}
            />
          </div>

          <div className={cls("bandeira")}>
            <label htmlFor="bandeira">{t("carteirasModal.bandeira")}</label>
            <select
              id="bandeira"
              value={form.bandeira}
              onChange={(e) => atualizar("bandeira", e.target.value)}
            >
              <option value="" disabled>
                {t("carteirasModal.selecione")}
              </option>
              <option value="visa">Visa</option>
              <option value="mastercard">Mastercard</option>
              <option value="elo">Elo</option>
              <option value="outra">{t("carteirasModal.outra")}</option>
            </select>
            {erros.bandeira && (
              <span className={styles.mensagemErro}>{erros.bandeira}</span>
            )}
          </div>

          <div className={cls("ultimosDigitos")}>
            <label htmlFor="digitos">{t("carteirasModal.ultimosDigitos")}</label>
            <input
              id="digitos"
              type="text"
              inputMode="numeric"
              maxLength={4}
              placeholder="0000"
              value={form.ultimosDigitos}
              onChange={(e) =>
                atualizar(
                  "ultimosDigitos",
                  e.target.value.replace(/\D/g, "").slice(0, 4)
                )
              }
            />
            {erros.ultimosDigitos && (
              <span className={styles.mensagemErro}>
                {erros.ultimosDigitos}
              </span>
            )}
          </div>

          {/* Limite: apenas para crédito */}
          {form.subtipo === "credito" && (
            <div className={cls("limite")}>
              <label htmlFor="limite">{t("carteirasModal.limite")}</label>
              <input
                id="limite"
                type="text"
                inputMode="decimal"
                placeholder={t("carteirasModal.placeholderValor")}
                value={form.limite}
                onChange={(e) => atualizar("limite", e.target.value)}
              />
              {erros.limite && (
                <span className={styles.mensagemErro}>{erros.limite}</span>
              )}
            </div>
          )}

          {/* Conta associada (crédito e débito) */}
          <div className={styles.campo}>
            <label htmlFor="contaCartao">{t("carteirasModal.contaAssociada")}</label>
            <select
              id="contaCartao"
              value={form.contaId}
              onChange={(e) => atualizar("contaId", e.target.value)}
              disabled={!temContas}
            >
              <option value="">
                {temContas ? t("carteirasModal.nenhuma") : t("carteirasModal.cadastreConta")}
              </option>
              {contas.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.apelido}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.campo}>
            <label htmlFor="posicaoCartao">{t("carteirasModal.posicaoNaCarteira")}</label>
            <select
              id="posicaoCartao"
              value={form.posicao}
              onChange={(e) => atualizar("posicao", e.target.value)}
            >
              <option value="principal">{t("carteirasContas.principal")}</option>
              <option value="secundaria">{t("carteirasContas.secundaria")}</option>
              <option value="terciaria">{t("carteirasContas.terciaria")}</option>
              <option value="">{t("carteirasModal.naoDestacar")}</option>
            </select>
          </div>

          <p className={styles.aviso}>
            {t("carteirasModal.avisoSeguranca")}
          </p>
        </>
      )}

      {tipo === "conta" && (
        <>
          <div className={cls("banco")}>
            <label htmlFor="bancoConta">{t("carteirasModal.banco")}</label>
            <select
              id="bancoConta"
              value={form.banco}
              onChange={(e) => atualizar("banco", e.target.value)}
            >
              <option value="" disabled>
                {t("carteirasModal.selecione")}
              </option>
              {OPCOES_BANCO.map((b) => (
                <option key={b.chave} value={b.chave}>
                  {b.nome}
                </option>
              ))}
              <option value="outro">{t("carteiras.outroBanco")}</option>
            </select>
            {erros.banco && (
              <span className={styles.mensagemErro}>{erros.banco}</span>
            )}
          </div>
          <div className={styles.campo}>
            <label htmlFor="posicao">{t("carteirasModal.posicaoNaCarteira")}</label>
            <select
              id="posicao"
              value={form.posicao}
              onChange={(e) => atualizar("posicao", e.target.value)}
            >
              <option value="principal">{t("carteirasContas.principal")}</option>
              <option value="secundaria">{t("carteirasContas.secundaria")}</option>
              <option value="terciaria">{t("carteirasContas.terciaria")}</option>
              <option value="">{t("carteirasModal.naoDestacar")}</option>
            </select>
          </div>
          <div className={styles.campo}>
            <label htmlFor="saldo">{t("carteirasModal.saldoInicial")}</label>
            <input
              id="saldo"
              type="text"
              inputMode="decimal"
              placeholder={t("carteirasModal.placeholderValor")}
              value={form.saldo}
              onChange={(e) => atualizar("saldo", e.target.value)}
            />
          </div>
        </>
      )}

      {tipo === "dinheiro" && (
        <div className={styles.campo}>
          <label htmlFor="valor">{t("carteirasModal.valorEspecie")}</label>
          <input
            id="valor"
            type="text"
            inputMode="decimal"
            placeholder={t("carteirasModal.placeholderValor")}
            value={form.valor}
            onChange={(e) => atualizar("valor", e.target.value)}
          />
        </div>
      )}

    </>
  );
}

export default ModalAdicionar;
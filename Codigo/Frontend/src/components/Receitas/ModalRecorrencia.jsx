import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pencil, Repeat, Trash2 } from "lucide-react";

import {
  converterValor,
  dataDaOcorrencia,
  formatarData,
  formatarMoeda,
  mudarMes,
  valorParaTexto,
} from "../../utils/Receitasutils";
import { CATEGORIAS, TAMANHO_MAX_COMENTARIO } from "../../pages/Receitas/Constantes";
import categoriasService, { TIPO_RECEITA } from "../../service/categoriasService";
import IconeCategoria from "./IconeCategoria";
import Modal from "./Modal";
import SeletorOpcoes from "../SeletorOpcoes/SeletorOpcoes";
import { opcoesDeCategoria, opcoesDeConta } from "../SeletorOpcoes/opcoes";
import styles from "../../pages/Receitas/Receitas.module.css";

// ---------- Formulário de edição de uma recorrência ----------

function FormRecorrencia({ recorrencia, carteiras = [], onCancelar, onSalvar }) {
  const { t } = useTranslation();

  const [form, setForm] = useState({
    descricao: recorrencia.descricao,
    categoria: recorrencia.categoria,
    carteira: recorrencia.carteira,
    carteiraId: recorrencia.carteiraId ?? "",
    valor: valorParaTexto(recorrencia.valor),
    diaDoMes: String(recorrencia.diaDoMes),
    comentario: recorrencia.comentario ?? "",
  });
  const [erros, setErros] = useState({});
  const [erroEnvio, setErroEnvio] = useState("");
  const [salvando, setSalvando] = useState(false);

  // Mesma lista do modal de lançamento: categorias do usuário (back-end),
  // com a lista fixa como reserva se a busca falhar.
  const [categoriasBanco, setCategoriasBanco] = useState(null);

  useEffect(() => {
    let ativo = true;
    categoriasService
      .listar(TIPO_RECEITA)
      .then((lista) => {
        if (ativo) setCategoriasBanco(lista.map((c) => c.nome));
      })
      .catch(() => {
        if (ativo) setCategoriasBanco(CATEGORIAS);
      });
    return () => {
      ativo = false;
    };
  }, []);

  const baseCategorias = categoriasBanco ?? CATEGORIAS;
  // A categoria atual da recorrência continua selecionável mesmo se não estiver na lista.
  const categorias =
    !form.categoria || baseCategorias.includes(form.categoria)
      ? baseCategorias
      : [...baseCategorias, form.categoria];

  const semCarteiras = carteiras.length === 0;
  const opcoesCarteira =
    !form.carteiraId && form.carteira
      ? [{ id: "", nome: form.carteira }, ...carteiras]
      : carteiras;

  function alterarCampo(event) {
    const { name, value } = event.target;
    setForm((atual) => ({ ...atual, [name]: value }));
    setErros((atual) => ({ ...atual, [name]: undefined }));
  }

  async function enviar(event) {
    event.preventDefault();

    const novosErros = {};
    const valor = converterValor(form.valor);
    const dia = Number(form.diaDoMes);

    if (!form.descricao.trim()) novosErros.descricao = t("lancamento.informeDescricao");
    if (!form.carteiraId) novosErros.carteira = t("lancamento.selecioneCarteira");
    if (!form.valor.trim() || !Number.isFinite(valor) || valor <= 0) {
      novosErros.valor = t("lancamento.valorMaiorQueZero");
    }
    if (!Number.isInteger(dia) || dia < 1 || dia > 31) {
      novosErros.diaDoMes = t("recorrencia.diaInvalido");
    }

    setErros(novosErros);
    if (Object.keys(novosErros).length > 0) return;

    setSalvando(true);
    setErroEnvio("");

    try {
      await onSalvar({
        descricao: form.descricao.trim(),
        categoria: form.categoria,
        carteira: form.carteira,
        carteiraId: form.carteiraId,
        valor,
        diaDoMes: dia,
        comentario: form.comentario.trim(),
      });
    } catch (erro) {
      setErroEnvio(erro.message || t("recorrencia.erroSalvar"));
      setSalvando(false);
    }
  }

  return (
    <form className={styles["receitas-form"]} onSubmit={enviar} noValidate>
      <p className={`texto-secundario texto-pequeno ${styles["receitas-form-campo-largo"]}`}>
        {t("recorrencia.notaEdicaoReceita")}
      </p>

      <div className={`form-group ${styles["receitas-form-campo-largo"]}`}>
        <label className="form-label" htmlFor="rec-descricao">
          {t("lancamento.descricao")}
        </label>
        <input
          id="rec-descricao"
          name="descricao"
          className="form-input"
          value={form.descricao}
          onChange={alterarCampo}
          autoFocus
        />
        {erros.descricao && (
          <span className={styles["receitas-erro-campo"]}>{erros.descricao}</span>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="rec-categoria">
          {t("lancamento.categoria")}
        </label>
        <SeletorOpcoes
          id="rec-categoria"
          valor={form.categoria}
          opcoes={opcoesDeCategoria(categorias, IconeCategoria)}
          onAlterar={(categoria) => setForm((atual) => ({ ...atual, categoria }))}
        />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="rec-carteira">
          {t("lancamento.carteira")}
        </label>
        <SeletorOpcoes
          id="rec-carteira"
          valor={form.carteiraId}
          opcoes={opcoesDeConta(opcoesCarteira)}
          desabilitado={semCarteiras}
          invalido={Boolean(erros.carteira)}
          onAlterar={(id) => {
            const opcao = opcoesCarteira.find((c) => c.id === id);
            setForm((atual) => ({
              ...atual,
              carteiraId: id,
              carteira: opcao ? opcao.nome : "",
            }));
            setErros((atual) => ({ ...atual, carteira: undefined }));
          }}
        />
        {semCarteiras && (
          <span className={styles["receitas-erro-campo"]}>
            {t("lancamento.contaObrigatoriaReceita")}
          </span>
        )}
        {erros.carteira && (
          <span className={styles["receitas-erro-campo"]}>{erros.carteira}</span>
        )}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="rec-valor">
          {t("lancamento.valorReais")}
        </label>
        <input
          id="rec-valor"
          name="valor"
          className="form-input"
          inputMode="decimal"
          value={form.valor}
          onChange={alterarCampo}
        />
        {erros.valor && <span className={styles["receitas-erro-campo"]}>{erros.valor}</span>}
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="rec-dia">
          {t("recorrencia.diaDoMes")}
        </label>
        <input
          id="rec-dia"
          name="diaDoMes"
          type="number"
          min={1}
          max={31}
          className="form-input"
          value={form.diaDoMes}
          onChange={alterarCampo}
        />
        {erros.diaDoMes && (
          <span className={styles["receitas-erro-campo"]}>{erros.diaDoMes}</span>
        )}
      </div>

      <div className={`form-group ${styles["receitas-form-campo-largo"]}`}>
        <label className="form-label" htmlFor="rec-comentario">
          {t("lancamento.comentario")}{" "}
          <span className="texto-secundario">{t("lancamento.opcional")}</span>
        </label>
        <textarea
          id="rec-comentario"
          name="comentario"
          className={`form-input ${styles["receitas-textarea"]}`}
          rows={2}
          maxLength={TAMANHO_MAX_COMENTARIO}
          value={form.comentario}
          onChange={alterarCampo}
        />
      </div>

      {erroEnvio && (
        <p
          className={`mensagem mensagem-erro ${styles["receitas-form-campo-largo"]}`}
          role="alert"
        >
          {erroEnvio}
        </p>
      )}

      <div className={`${styles["receitas-form-acoes"]} ${styles["receitas-form-campo-largo"]}`}>
        <button type="button" className="btn btn-secundario" onClick={onCancelar}>
          {t("comum.voltar")}
        </button>
        <button type="submit" className="btn btn-primario" disabled={salvando || semCarteiras}>
          {salvando ? t("comum.salvando") : t("lancamento.salvarAlteracoes")}
        </button>
      </div>
    </form>
  );
}

// ---------- Lista de recorrências ----------

function proximoLancamento(rec) {
  if (!rec.ativa || !rec.ultimoMes) return null;
  return dataDaOcorrencia(mudarMes(rec.ultimoMes, 1), rec.diaDoMes);
}

export default function ModalRecorrencias({
  recorrencias,
  carteiras = [],
  onAtualizar,
  onExcluir,
  onFechar,
}) {
  const { t, i18n } = useTranslation();

  const [editandoId, setEditandoId] = useState(null);
  const [erro, setErro] = useState("");
  const [ocupadoId, setOcupadoId] = useState(null);

  // A recorrência em edição vem sempre da lista atual (que o pai mantém atualizada)
  const editando = recorrencias.find((rec) => rec.id === editandoId) ?? null;

  const ordenadas = [...recorrencias].sort(
    (a, b) =>
      Number(b.ativa) - Number(a.ativa) ||
      a.descricao.localeCompare(b.descricao, i18n.language),
  );

  async function executar(id, acao) {
    setOcupadoId(id);
    setErro("");

    try {
      await acao();
    } catch (e) {
      setErro(e.message || t("categorias.erroAcao"));
    } finally {
      setOcupadoId(null);
    }
  }

  function excluir(rec) {
    if (
      !window.confirm(
        t("recorrencia.confirmarExcluirReceita", { descricao: rec.descricao }),
      )
    ) {
      return;
    }

    executar(rec.id, () => onExcluir(rec.id));
  }

  if (editando) {
    return (
      <Modal titulo={t("recorrencia.editarTitulo")} onFechar={onFechar}>
        <FormRecorrencia
          recorrencia={editando}
          carteiras={carteiras}
          onCancelar={() => setEditandoId(null)}
          onSalvar={async (dados) => {
            await onAtualizar(editando.id, dados);
            setEditandoId(null);
          }}
        />
      </Modal>
    );
  }

  return (
    <Modal titulo={t("recorrencia.tituloReceita")} onFechar={onFechar} largura={640}>
      <p className={`texto-secundario texto-pequeno ${styles["receitas-recorrencias-intro"]}`}>
        {t("recorrencia.introReceita")}
      </p>

      {erro && (
        <p className="mensagem mensagem-erro" role="alert">
          {erro}
        </p>
      )}

      {ordenadas.length === 0 ? (
        <div className={styles["receitas-painel-vazio"]}>
          <Repeat size={28} aria-hidden="true" />
          <p>{t("recorrencia.vazioReceita")}</p>
        </div>
      ) : (
        <ul className={styles["receitas-recorrencias-lista"]}>
          {ordenadas.map((rec) => {
            const proximo = proximoLancamento(rec);

            return (
              <li
                key={rec.id}
                className={`${styles["receitas-recorrencia"]} ${
                  rec.ativa ? "" : styles["receitas-recorrencia-pausada"]
                }`}
              >
                <span className={styles["receitas-distribuicao-icone"]}>
                  <IconeCategoria categoria={rec.categoria} />
                </span>

                <div className={styles["receitas-recorrencia-info"]}>
                  <strong>{rec.descricao}</strong>
                  <span>
                    {t("recorrencia.infoLinha", {
                      valor: formatarMoeda(rec.valor),
                      dia: rec.diaDoMes,
                      carteira: rec.carteira,
                    })}
                  </span>
                  <span className={styles["receitas-recorrencia-proximo"]}>
                    {rec.ativa
                      ? proximo
                        ? t("recorrencia.proximo", { data: formatarData(proximo) })
                        : t("recorrencia.ativa")
                      : t("recorrencia.pausada")}
                  </span>
                </div>

                <div className={styles["receitas-recorrencia-acoes"]}>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={rec.ativa}
                    aria-label={t("recorrencia.switchAria", {
                      descricao: rec.descricao,
                      estado: rec.ativa
                        ? t("recorrencia.estadoAtiva")
                        : t("recorrencia.estadoPausada"),
                    })}
                    title={rec.ativa ? t("recorrencia.pausar") : t("recorrencia.reativar")}
                    className={styles["receitas-switch"]}
                    disabled={ocupadoId === rec.id}
                    onClick={() =>
                      executar(rec.id, () => onAtualizar(rec.id, { ativa: !rec.ativa }))
                    }
                  >
                    <span className={styles["receitas-switch-bolinha"]} />
                  </button>

                  <button
                    type="button"
                    className={styles["receitas-botao-icone"]}
                    onClick={() => {
                      setErro("");
                      setEditandoId(rec.id);
                    }}
                    aria-label={t("recorrencia.editarAria", { descricao: rec.descricao })}
                    title={t("comum.editar")}
                  >
                    <Pencil size={16} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className={`${styles["receitas-botao-icone"]} ${styles["receitas-botao-excluir"]}`}
                    onClick={() => excluir(rec)}
                    disabled={ocupadoId === rec.id}
                    aria-label={t("recorrencia.excluirAria", { descricao: rec.descricao })}
                    title={t("comum.excluir")}
                  >
                    <Trash2 size={16} aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Modal>
  );
}
import { Calculator } from "lucide-react";
import { useTranslation } from "react-i18next";

import styles from "./Simulacao.module.css";
import { formatarMoeda } from "./calculoSimulacao";
import { CATEGORIAS } from "../Gastos/Constantes";
import { TIPO_GASTO, useCategorias } from "../../service/categoriasService";
import IconeCategoria from "../../components/Gastos/IconeCategoria";
import SeletorOpcoes from "../../components/SeletorOpcoes/SeletorOpcoes";
import { opcoesDeCategoria } from "../../components/SeletorOpcoes/opcoes";

// Mensagem de erro de um campo do formulário.
// `texto` é uma chave de tradução vinda de validar() (ex.: "simulacao.erroValor").
function ErroCampo({ texto }) {
  const { t } = useTranslation();
  if (!texto) return null;
  return (
    <span className={`mensagem mensagem-erro ${styles.erroCampo}`}>{t(texto)}</span>
  );
}

// Formulário "Dados da compra". Componente controlado: os valores e o
// callback de alteração vêm da página; aqui só cuidamos da apresentação.
function FormularioCompra({ form, erros, carteiras, aoAlterar, aoCalcular }) {
  const { t } = useTranslation();

  const { valor, categoria, forma, parcelas, juros, carteiraId } = form;
  const semCarteiras = carteiras.length === 0;

  // Mesma biblioteca de categorias de gasto do site (padrões enquanto carrega).
  const biblioteca = useCategorias(TIPO_GASTO);
  const nomesCategorias = biblioteca?.map((c) => c.nome) ?? CATEGORIAS;

  return (
    <form className={`card ${styles.formulario}`} onSubmit={aoCalcular} noValidate>
      <div>
        <h3>{t("simulacao.dadosCompra")}</h3>
        <p className="texto-secundario texto-pequeno">
          {t("simulacao.dadosCompraDica")}
        </p>
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="valor">
          {t("simulacao.valorCompra")}
        </label>
        <input
          id="valor"
          className="form-input"
          inputMode="decimal"
          placeholder={t("simulacao.valorPlaceholder")}
          value={valor}
          onChange={(e) => aoAlterar("valor", e.target.value)}
          aria-invalid={Boolean(erros.valor)}
        />
        <ErroCampo texto={erros.valor} />
      </div>

      <div className="form-group">
        <label className="form-label" htmlFor="categoria">
          {t("simulacao.categoria")}
        </label>
        <SeletorOpcoes
          id="categoria"
          valor={categoria}
          opcoes={opcoesDeCategoria(nomesCategorias, IconeCategoria)}
          placeholder={t("simulacao.categoriaPlaceholder")}
          onAlterar={(nova) => aoAlterar("categoria", nova)}
        />
      </div>

      <div className="form-group">
        <span className="form-label">{t("simulacao.formaPagamento")}</span>
        <div
          className={styles.toggle}
          role="group"
          aria-label={t("simulacao.formaPagamento")}
        >
          <button
            type="button"
            className={`${styles.toggleBotao} ${forma === "avista" ? styles.toggleAtivo : ""}`}
            aria-pressed={forma === "avista"}
            onClick={() => aoAlterar("forma", "avista")}
          >
            {t("simulacao.aVista")}
          </button>
          <button
            type="button"
            className={`${styles.toggleBotao} ${forma === "parcelado" ? styles.toggleAtivo : ""}`}
            aria-pressed={forma === "parcelado"}
            onClick={() => aoAlterar("forma", "parcelado")}
          >
            {t("simulacao.parcelado")}
          </button>
        </div>
      </div>

      {/* Nº de parcelas: só quando a forma for "parcelado" */}
      {forma === "parcelado" && (
        <>
          <div className="form-group">
            <label className="form-label" htmlFor="parcelas">
              {t("simulacao.numeroParcelas")}
            </label>
            <input
              id="parcelas"
              className="form-input"
              type="number"
              min="2"
              step="1"
              value={parcelas}
              onChange={(e) => aoAlterar("parcelas", e.target.value)}
              aria-invalid={Boolean(erros.parcelas)}
            />
            <ErroCampo texto={erros.parcelas} />
          </div>

          <div className="form-group">
            <label className="form-label" htmlFor="juros">
              {t("simulacao.jurosMes")}
            </label>
            <input
              id="juros"
              className="form-input"
              inputMode="decimal"
              placeholder={t("simulacao.jurosPlaceholder")}
              value={juros}
              onChange={(e) => aoAlterar("juros", e.target.value)}
              aria-invalid={Boolean(erros.juros)}
            />
            <ErroCampo texto={erros.juros} />
          </div>
        </>
      )}

      <div className="form-group">
        <label className="form-label" htmlFor="carteira">
          {t("simulacao.carteira")}
        </label>
        {semCarteiras ? (
          <p className="texto-secundario texto-pequeno">
            {t("simulacao.semCarteiras")}
          </p>
        ) : (
          <select
            id="carteira"
            className="form-input"
            value={carteiraId}
            onChange={(e) => aoAlterar("carteiraId", e.target.value)}
          >
            {carteiras.map((c) => (
              <option key={c.id} value={c.id}>
                {c.nome} — {formatarMoeda(c.saldo)}
              </option>
            ))}
          </select>
        )}
      </div>

      <button type="submit" className="btn btn-primario btn-full" disabled={semCarteiras}>
        <Calculator size={18} aria-hidden="true" />
        {t("simulacao.calcular")}
      </button>
    </form>
  );
}

export default FormularioCompra;
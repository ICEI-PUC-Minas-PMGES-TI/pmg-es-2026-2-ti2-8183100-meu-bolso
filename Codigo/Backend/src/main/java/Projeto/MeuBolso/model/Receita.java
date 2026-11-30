package Projeto.MeuBolso.model;

import java.math.BigDecimal;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Receita (transação de entrada) do usuário — coleção "receitas".
 *
 * Espelho simétrico de {@link Gasto}: enquanto o gasto é uma saída, a receita é
 * uma entrada. Mesmo contrato de campos que o front usa (service/receitasService.js):
 * descricao, categoria, carteira, data ("AAAA-MM-DD"), valor, comentario e,
 * quando veio de uma regra que se repete, o vínculo recorrenciaId.
 *
 * Valores monetários são BigDecimal (Decimal128 no MongoDB), evitando erros
 * de arredondamento de ponto flutuante.
 */
@Document(collection = "receitas")
public class Receita {
    @Id
    private String id;

    // Dono da receita. Indexado porque toda consulta filtra por usuário.
    @Indexed
    private String usuarioId;

    private String descricao;
    private String categoria;
    private String carteira;
    // Data no formato "AAAA-MM-DD" (mesmo contrato do front).
    private String data;
    private BigDecimal valor;
    private String comentario = "";

    // Preenchido quando a receita nasceu de uma recorrência; null se for avulsa.
    private String recorrenciaId;

    // Id da forma de recebimento (conta/dinheiro) na carteira.
    private String carteiraId;

    // Se a receita entra nos totais de Entradas/Saldo do mês. Receitas normais
    // contam (true). A devolução de dinheiro ao excluir uma meta é gravada como
    // receita só para aparecer no extrato da conta, mas NÃO é dinheiro novo:
    // vem como false para ficar fora dos totais. Documentos antigos sem o campo
    // (null) são tratados como contábeis — ver contabilEfetivo().
    private Boolean contabil;

    public Receita() {}

    public Receita(String usuarioId, String descricao, String categoria, String carteira,
                String data, BigDecimal valor, String comentario, String recorrenciaId) {
        this.usuarioId = usuarioId;
        this.descricao = descricao;
        this.categoria = categoria;
        this.carteira = carteira;
        this.data = data;
        this.valor = valor;
        this.comentario = comentario == null ? "" : comentario;
        this.recorrenciaId = recorrenciaId;
    }

    public String getId() { return id; }
    public String getUsuarioId() { return usuarioId; }
    public String getDescricao() { return descricao; }
    public String getCategoria() { return categoria; }
    public String getCarteira() { return carteira; }
    public String getData() { return data; }
    public BigDecimal getValor() { return valor; }
    public String getComentario() { return comentario; }
    public String getRecorrenciaId() { return recorrenciaId; }

    public void setId(String id) { this.id = id; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }
    public void setDescricao(String descricao) { this.descricao = descricao; }
    public void setCategoria(String categoria) { this.categoria = categoria; }
    public void setCarteira(String carteira) { this.carteira = carteira; }
    public void setData(String data) { this.data = data; }
    public void setValor(BigDecimal valor) { this.valor = valor; }
    public void setComentario(String comentario) { this.comentario = comentario == null ? "" : comentario; }
    public void setRecorrenciaId(String recorrenciaId) { this.recorrenciaId = recorrenciaId; }

    public String getCarteiraId() { return carteiraId; }
    public void setCarteiraId(String carteiraId) { this.carteiraId = carteiraId; }

    public Boolean getContabil() { return contabil; }
    public void setContabil(Boolean contabil) { this.contabil = contabil; }

    /** Documentos antigos sem o campo (null) contam nos totais. */
    public boolean contabilEfetivo() { return contabil == null || contabil; }
}

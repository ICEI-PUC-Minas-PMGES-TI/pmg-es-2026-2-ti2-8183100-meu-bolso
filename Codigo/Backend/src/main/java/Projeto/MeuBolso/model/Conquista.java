package Projeto.MeuBolso.model;

import java.math.BigDecimal;
import java.time.Instant;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

/**
 * Conquista permanente de uma meta concluída (coleção "conquistas").
 *
 * É um registro histórico: gravado uma única vez quando a meta atinge o alvo
 * e nunca sobrescrito. Sobrevive à exclusão da meta, por isso guarda uma cópia
 * dos dados (nome, valor, cor) em vez de só referenciar a meta.
 *
 * O _id é determinístico (usuarioId + metaId): garante no máximo uma conquista
 * por meta, mesmo que a conclusão seja reavaliada em vários caminhos.
 */
@Document(collection = "conquistas")
public class Conquista {

    @Id
    private String id;

    @Indexed
    private String usuarioId;

    private String metaId;
    private String nome;
    private BigDecimal valor;
    private String corArvore;

    // Cópia das datas da meta no momento da conclusão. criadaEm pode ser nula.
    private Instant criadaEm;
    private Instant concluidaEm;

    public Conquista() {}

    public Conquista(String usuarioId, String metaId, String nome, BigDecimal valor,
                     String corArvore, Instant criadaEm, Instant concluidaEm) {
        this.id = idDeterministico(usuarioId, metaId);
        this.usuarioId = usuarioId;
        this.metaId = metaId;
        this.nome = nome;
        this.valor = valor;
        this.corArvore = corArvore;
        this.criadaEm = criadaEm;
        this.concluidaEm = concluidaEm;
    }

    /** _id determinístico: uma conquista por (usuário, meta). */
    public static String idDeterministico(String usuarioId, String metaId) {
        return usuarioId + ":" + metaId;
    }

    public String getId() { return id; }
    public String getUsuarioId() { return usuarioId; }
    public String getMetaId() { return metaId; }
    public String getNome() { return nome; }
    public BigDecimal getValor() { return valor; }
    public String getCorArvore() { return corArvore; }
    public Instant getCriadaEm() { return criadaEm; }
    public Instant getConcluidaEm() { return concluidaEm; }

    public void setId(String id) { this.id = id; }
    public void setUsuarioId(String usuarioId) { this.usuarioId = usuarioId; }
    public void setMetaId(String metaId) { this.metaId = metaId; }
    public void setNome(String nome) { this.nome = nome; }
    public void setValor(BigDecimal valor) { this.valor = valor; }
    public void setCorArvore(String corArvore) { this.corArvore = corArvore; }
    public void setCriadaEm(Instant criadaEm) { this.criadaEm = criadaEm; }
    public void setConcluidaEm(Instant concluidaEm) { this.concluidaEm = concluidaEm; }
}

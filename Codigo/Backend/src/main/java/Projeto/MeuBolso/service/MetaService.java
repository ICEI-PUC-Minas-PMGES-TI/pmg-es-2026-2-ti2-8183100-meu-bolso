package Projeto.MeuBolso.service;

import Projeto.MeuBolso.model.Conquista;
import Projeto.MeuBolso.model.Meta;
import Projeto.MeuBolso.model.MovimentacaoMeta;
import Projeto.MeuBolso.repository.ConquistaRepository;
import Projeto.MeuBolso.repository.MetaRepository;
import Projeto.MeuBolso.repository.MovimentacaoMetaRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

/**
 * Regra de negócio das metas, independente do canal (site via JWT ou
 * chatbot via telefone). Os métodos recebem o usuarioId já resolvido.
 *
 * Metas movimentam apenas contas bancárias: o dinheiro físico é controlado
 * exclusivamente pelo modal de cédulas, então toda movimentação (depósito ou
 * retirada) valida e ajusta o saldo de uma conta. O controller delega para cá.
 */
@Service
public class MetaService {

    private final MetaRepository metaRepository;
    private final MovimentacaoMetaRepository movimentacaoRepository;
    private final ConquistaRepository conquistaRepository;
    private final CarteiraService carteiraService;
    private final Clock clock;

    public MetaService(MetaRepository metaRepository,
                       MovimentacaoMetaRepository movimentacaoRepository,
                       ConquistaRepository conquistaRepository,
                       CarteiraService carteiraService,
                       Clock clock) {
        this.metaRepository = metaRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.conquistaRepository = conquistaRepository;
        this.carteiraService = carteiraService;
        this.clock = clock;
    }

    /**
     * Marca a meta como concluída (uma única vez) quando valorAlvo > 0 e
     * valorAtual >= valorAlvo, e grava a conquista correspondente. Devolve a
     * meta (já com concluidaEm, se for o caso) SEM salvar — quem chama decide
     * o momento do save. Reserva (valorAlvo null) nunca conclui.
     *
     * Chamado por todo caminho que salva meta, para a regra valer sempre.
     */
    public Meta marcarConclusaoSeAtingiu(Meta meta) {
        if (meta.getConcluidaEm() != null) return meta; // já concluída: não reavalia
        if (meta.isReserva()) return meta;

        BigDecimal alvo = meta.getValorAlvo();
        BigDecimal atual = meta.getValorAtual() == null ? BigDecimal.ZERO : meta.getValorAtual();
        if (alvo == null || alvo.signum() <= 0 || atual.compareTo(alvo) < 0) return meta;

        meta.setConcluidaEm(Instant.now(clock));
        return meta;
    }

    /**
     * Grava a conquista da meta (idempotente: _id determinístico e nunca
     * sobrescreve). Deve ser chamada depois que a meta já tem id e concluidaEm.
     */
    public void registrarConquista(Meta meta) {
        if (meta.getConcluidaEm() == null) return;
        String id = Conquista.idDeterministico(meta.getUsuarioId(), meta.getId());
        if (conquistaRepository.existsById(id)) return;
        conquistaRepository.save(new Conquista(
            meta.getUsuarioId(), meta.getId(), meta.getNome(), meta.getValorAlvo(),
            meta.corArvoreEfetiva(), meta.getCriadaEm(), meta.getConcluidaEm()));
    }

    /**
     * Conclui metas antigas que já estão em 100% mas ainda sem concluidaEm
     * (ex.: atingiram o alvo antes desta funcionalidade existir). Chamado antes
     * de listar metas ou conquistas. Usa a data atual como conclusão.
     */
    public void concluirPendentes(String usuarioId) {
        List<Meta> metas = metaRepository.findByUsuarioId(usuarioId);
        for (Meta meta : metas) {
            if (meta.getConcluidaEm() != null) continue;
            Meta antes = meta; // referência; marcarConclusao muta e devolve a mesma
            marcarConclusaoSeAtingiu(meta);
            if (antes.getConcluidaEm() != null) {
                metaRepository.save(meta);
                registrarConquista(meta);
            }
        }
    }

    /**
     * Resultado de uma movimentação aplicada: a meta já atualizada e o
     * registro gravado no histórico.
     */
    public record MovimentacaoAplicada(Meta meta, MovimentacaoMeta movimentacao) {}

    /**
     * Registra uma movimentação (aporte/retirada) numa meta, numa única
     * operação: valida, ajusta o saldo da carteira, atualiza o valorAtual da
     * meta e grava o registro do histórico. Tudo vinculado ao usuário.
     *
     *  - deposito: sai da carteira (delta negativo) e entra na meta.
     *  - retirada: entra na carteira (delta positivo) e sai da meta.
     */
    public MovimentacaoAplicada movimentar(String usuarioId, String metaId, String tipo,
                                           BigDecimal valor, String carteiraId, String titulo) {
        Meta meta = metaRepository.findByIdAndUsuarioId(metaId, usuarioId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meta não encontrada."));

        boolean deposito = "deposito".equals(tipo);

        // Só conta bancária movimenta meta (dinheiro físico é controlado pelas cédulas).
        BigDecimal saldo = carteiraService.saldoDe(usuarioId, carteiraId);
        if (saldo == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Selecione uma conta bancária para a movimentação.");
        }
        if (deposito) {
            if (valor.compareTo(saldo) > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Saldo insuficiente na conta para este depósito.");
            }
        } else {
            if (valor.compareTo(meta.getValorAtual()) > 0) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A retirada não pode ser maior que o valor guardado na meta.");
            }
        }

        // Ajusta o saldo da carteira: depósito tira da carteira; retirada devolve.
        BigDecimal deltaCarteira = deposito ? valor.negate() : valor;
        boolean ajustou = carteiraService.ajustarSaldo(usuarioId, carteiraId, deltaCarteira);
        if (!ajustou) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Não foi possível ajustar o saldo da carteira.");
        }

        // Atualiza o valor guardado da meta.
        BigDecimal novoValor = deposito
            ? meta.getValorAtual().add(valor)
            : meta.getValorAtual().subtract(valor);
        meta.setValorAtual(novoValor);
        // Conclusão permanente: ao atingir o alvo, grava concluidaEm uma vez.
        // Retirada que reduza o valor não desfaz (marcar só avança de null).
        marcarConclusaoSeAtingiu(meta);
        Meta metaSalva = metaRepository.save(meta);
        registrarConquista(metaSalva);

        // Registra a movimentação no histórico.
        String tituloLimpo = titulo == null ? "" : titulo.trim();
        MovimentacaoMeta mov = movimentacaoRepository.save(
            new MovimentacaoMeta(usuarioId, metaId, carteiraId, tipo, valor, tituloLimpo));

        return new MovimentacaoAplicada(metaSalva, mov);
    }
}

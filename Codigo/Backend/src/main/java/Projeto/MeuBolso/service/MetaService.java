package Projeto.MeuBolso.service;

import Projeto.MeuBolso.model.Conquista;
import Projeto.MeuBolso.model.Gasto;
import Projeto.MeuBolso.model.Meta;
import Projeto.MeuBolso.model.MovimentacaoMeta;
import Projeto.MeuBolso.model.Receita;
import Projeto.MeuBolso.repository.ConquistaRepository;
import Projeto.MeuBolso.repository.GastoRepository;
import Projeto.MeuBolso.repository.MetaRepository;
import Projeto.MeuBolso.repository.MovimentacaoMetaRepository;
import Projeto.MeuBolso.repository.ReceitaRepository;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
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
    private final GastoRepository gastoRepository;
    private final ReceitaRepository receitaRepository;
    private final CarteiraService carteiraService;
    private final Clock clock;

    public MetaService(MetaRepository metaRepository,
                       MovimentacaoMetaRepository movimentacaoRepository,
                       ConquistaRepository conquistaRepository,
                       GastoRepository gastoRepository,
                       ReceitaRepository receitaRepository,
                       CarteiraService carteiraService,
                       Clock clock) {
        this.metaRepository = metaRepository;
        this.movimentacaoRepository = movimentacaoRepository;
        this.conquistaRepository = conquistaRepository;
        this.gastoRepository = gastoRepository;
        this.receitaRepository = receitaRepository;
        this.carteiraService = carteiraService;
        this.clock = clock;
    }

    /**
     * true quando a meta (objetivo, não reserva) atingiu o alvo:
     * valorAlvo > 0 e valorAtual >= valorAlvo. A reserva de emergência nunca
     * "atinge" (não tem alvo), então nunca conclui.
     */
    public boolean atingiuAlvo(Meta meta) {
        if (meta.isReserva()) return false;
        BigDecimal alvo = meta.getValorAlvo();
        BigDecimal atual = meta.getValorAtual() == null ? BigDecimal.ZERO : meta.getValorAtual();
        return alvo != null && alvo.signum() > 0 && atual.compareTo(alvo) >= 0;
    }

    /**
     * Conclui a meta por decisão explícita do usuário (atingir o alvo não
     * conclui mais sozinho). Valida que a meta existe, não é reserva, atingiu
     * o alvo e ainda não está concluída; grava concluidaEm uma única vez e
     * registra a conquista (para o Pomar). Devolve a meta já salva.
     */
    public Meta concluirManualmente(String usuarioId, String metaId) {
        Meta meta = metaRepository.findByIdAndUsuarioId(metaId, usuarioId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meta não encontrada."));

        if (meta.isReserva()) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                "A reserva de emergência não é concluída.");
        }
        if (meta.getConcluidaEm() != null) {
            return meta; // já concluída: idempotente
        }
        if (!atingiuAlvo(meta)) {
            throw new ResponseStatusException(HttpStatus.UNPROCESSABLE_ENTITY,
                "A meta ainda não atingiu o valor-alvo.");
        }

        meta.setConcluidaEm(Instant.now(clock));
        Meta salva = metaRepository.save(meta);
        registrarConquista(salva);
        return salva;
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
     * Antes a conclusão era automática: atingir o alvo marcava concluidaEm em
     * qualquer listagem. Agora a conclusão é uma DECISÃO DO USUÁRIO (ver
     * {@link #concluirManualmente}), então este método não conclui mais nada.
     * Mantido (sem efeito) para não alterar os pontos que o chamavam.
     */
    public void concluirPendentes(String usuarioId) {
        // Sem efeito: a conclusão agora é manual.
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
        // Atingir o alvo NÃO conclui mais a meta: a conclusão é uma decisão do
        // usuário (POST /api/metas/{id}/concluir). Aqui só salvamos o valor.
        //
        // Desconclusão: se uma retirada deixa uma meta já concluída abaixo do
        // valor-alvo, ela volta a ficar ativa (concluidaEm = null) e a conquista
        // correspondente é removida (o Pomar reflete o estado atual).
        if (!deposito && meta.getConcluidaEm() != null && !atingiuAlvo(meta)) {
            meta.setConcluidaEm(null);
            conquistaRepository.deleteById(Conquista.idDeterministico(usuarioId, metaId));
        }
        Meta metaSalva = metaRepository.save(meta);

        // Registra a movimentação no histórico.
        String tituloLimpo = titulo == null ? "" : titulo.trim();
        MovimentacaoMeta mov = movimentacaoRepository.save(
            new MovimentacaoMeta(usuarioId, metaId, carteiraId, tipo, valor, tituloLimpo));

        return new MovimentacaoAplicada(metaSalva, mov);
    }

    /** Para onde vai o dinheiro guardado ao excluir uma meta. */
    public enum DestinoExclusao { CARTEIRA, GASTO }

    /**
     * Exclui uma meta decidindo o que fazer com o dinheiro ainda guardado:
     *  - CARTEIRA: devolve o valor a uma conta bancária (exige carteiraId) e
     *    registra a devolução no histórico da meta antes de excluir.
     *  - GASTO: registra o valor como um gasto (categoria "Outros", em dinheiro)
     *    sem debitar nenhuma conta — o dinheiro já havia saído da conta no
     *    depósito, então aqui ele apenas deixa de ser uma reserva e vira
     *    despesa consumida.
     *
     * Meta sem saldo (valorAtual = 0) é excluída direto, qualquer que seja o
     * destino. Como não há transação, as etapas são ordenadas para só excluir
     * depois de o dinheiro ter um destino.
     */
    public void excluirComDestino(String usuarioId, String metaId,
                                  DestinoExclusao destino, String carteiraId) {
        Meta meta = metaRepository.findByIdAndUsuarioId(metaId, usuarioId)
            .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Meta não encontrada."));

        BigDecimal guardado = meta.getValorAtual() == null ? BigDecimal.ZERO : meta.getValorAtual();

        if (guardado.signum() > 0) {
            if (destino == DestinoExclusao.CARTEIRA) {
                // Devolve o valor à conta escolhida (delta positivo).
                BigDecimal saldo = carteiraService.saldoDe(usuarioId, carteiraId);
                if (saldo == null) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Selecione uma conta bancária para devolver o dinheiro.");
                }
                boolean ajustou = carteiraService.ajustarSaldo(usuarioId, carteiraId, guardado);
                if (!ajustou) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                        "Não foi possível devolver o dinheiro à conta.");
                }
                // Registra a devolução como uma RECEITA avulsa (entrada na
                // conta). NÃO usamos MovimentacaoMeta aqui: ela é vinculada à
                // meta e seria apagada junto com ela logo abaixo, sumindo do
                // histórico. A receita persiste e aparece nas movimentações da
                // conta. O saldo já foi ajustado acima, então gravamos a
                // receita direto no repositório (sem reaplicar na carteira).
                String dataDevolucao = LocalDate.now(clock).toString(); // "AAAA-MM-DD"
                Receita receita = new Receita(
                    usuarioId,
                    "Devolução da meta " + meta.getNome(),
                    "Outros",
                    carteiraService.apelidoDaConta(usuarioId, carteiraId),
                    dataDevolucao,
                    guardado,
                    "Dinheiro devolvido ao excluir a meta",
                    null);
                receita.setCarteiraId(carteiraId);
                // Devolução não é dinheiro novo: aparece no extrato da conta,
                // mas fica fora dos totais de Entradas/Saldo do mês.
                receita.setContabil(false);
                receitaRepository.save(receita);
            } else {
                // Registra como gasto, sem mexer em conta (o valor já saíra da
                // conta no depósito). Forma de pagamento "Dinheiro".
                String data = LocalDate.now(clock).toString(); // "AAAA-MM-DD"
                Gasto gasto = new Gasto(
                    usuarioId,
                    "Meta: " + meta.getNome(),
                    CategoriaService.CATEGORIA_METAS,
                    "Dinheiro",
                    data,
                    guardado,
                    "Dinheiro guardado na meta excluída",
                    null);
                gasto.setCarteiraId(null);
                gastoRepository.save(gasto);
            }
        }

        // Zera e exclui a meta e o histórico de movimentações.
        meta.setValorAtual(BigDecimal.ZERO);
        metaRepository.delete(meta);
        movimentacaoRepository.deleteByMetaIdAndUsuarioId(metaId, usuarioId);
        // A conquista (se houver) é um registro permanente e NÃO é apagada:
        // a árvore do Pomar sobrevive à exclusão da meta (decisão existente).
    }
}

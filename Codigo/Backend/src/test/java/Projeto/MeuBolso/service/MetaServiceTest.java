package Projeto.MeuBolso.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import Projeto.MeuBolso.model.Meta;
import Projeto.MeuBolso.model.MovimentacaoMeta;
import Projeto.MeuBolso.repository.ConquistaRepository;
import Projeto.MeuBolso.repository.GastoRepository;
import Projeto.MeuBolso.repository.MetaRepository;
import Projeto.MeuBolso.repository.MovimentacaoMetaRepository;
import Projeto.MeuBolso.repository.ReceitaRepository;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Optional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.server.ResponseStatusException;

@ExtendWith(MockitoExtension.class)
class MetaServiceTest {

    private static final String USUARIO = "u1";
    private static final String META_ID = "m1";
    private static final String CONTA = "conta-1";

    @Mock
    MetaRepository metaRepository;

    @Mock
    MovimentacaoMetaRepository movimentacaoRepository;

    @Mock
    CarteiraService carteiraService;

    @Mock
    ConquistaRepository conquistaRepository;

    @Mock
    GastoRepository gastoRepository;

    @Mock
    ReceitaRepository receitaRepository;

    MetaService service;

    Meta meta;

    @BeforeEach
    void preparar() {
        Clock clock = Clock.fixed(Instant.parse("2026-01-01T12:00:00Z"), ZoneOffset.UTC);
        service = new MetaService(metaRepository, movimentacaoRepository,
            conquistaRepository, gastoRepository, receitaRepository, carteiraService, clock);
        meta = new Meta(USUARIO, "Viagem", new BigDecimal("1000"), null, "alta");
        meta.setId(META_ID);
        meta.setValorAtual(new BigDecimal("100"));
    }

    @Test
    void depositoDebitaAContaECreditaAMeta() {
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("50");
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor.negate())).thenReturn(true);
        var r = service.movimentar(USUARIO, META_ID, "deposito", valor, CONTA, "  Aporte  ");
        assertThat(r.meta().getValorAtual()).isEqualByComparingTo("150");
        assertThat(r.movimentacao().getTipo()).isEqualTo("deposito");
        assertThat(r.movimentacao().getTitulo()).isEqualTo("Aporte");
        verify(carteiraService).ajustarSaldo(USUARIO, CONTA, valor.negate());
    }

    @Test
    void retiradaCreditaAContaEDebitaAMeta() {
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("40");
        lenient().when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor)).thenReturn(true);
        var r = service.movimentar(USUARIO, META_ID, "retirada", valor, CONTA, null);
        assertThat(r.meta().getValorAtual()).isEqualByComparingTo("60");
        assertThat(r.movimentacao().getTipo()).isEqualTo("retirada");
    }

    @Test
    void tituloNuloViraTextoVazio() {
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("10");
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor.negate())).thenReturn(true);
        var r = service.movimentar(USUARIO, META_ID, "deposito", valor, CONTA, null);
        assertThat(r.movimentacao().getTitulo()).isEmpty();
    }

    @Test
    void depositoMaiorQueOSaldoFalhaSemEfeitos() {
        metaExiste();
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("30"));
        assertThat(falha("deposito", "50", CONTA).getStatusCode().value()).isEqualTo(400);
        semEfeitos();
    }

    @Test
    void retiradaMaiorQueOValorDaMetaFalhaSemEfeitos() {
        metaExiste();
        lenient().when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        assertThat(falha("retirada", "150", CONTA).getStatusCode().value()).isEqualTo(400);
        semEfeitos();
    }

    @Test
    void carteiraInvalidaOuDinheiroFisicoFalhaSemEfeitos() {
        metaExiste();
        // saldoDe devolve null (padrão do mock): não é uma conta bancária.
        assertThat(falha("deposito", "10", "din-1").getStatusCode().value()).isEqualTo(400);
        semEfeitos();
    }

    @Test
    void falhaAoAjustarACarteiraNaoGravaNada() {
        metaExiste();
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        when(carteiraService.ajustarSaldo(any(), any(), any())).thenReturn(false);
        assertThat(falha("deposito", "10", CONTA).getStatusCode().value()).isEqualTo(400);
        verify(metaRepository, never()).save(any());
        verifyNoInteractions(movimentacaoRepository);
    }

    @Test
    void metaDeOutroUsuarioOuInexistenteRetorna404() {
        when(metaRepository.findByIdAndUsuarioId(META_ID, USUARIO)).thenReturn(Optional.empty());
        assertThat(falha("deposito", "10", CONTA).getStatusCode().value()).isEqualTo(404);
        verifyNoInteractions(carteiraService);
        verifyNoInteractions(movimentacaoRepository);
    }

    // ---------- conclusão manual ----------

    @Test
    void atingirOAlvoNaoConcluiNemGravaConquista() {
        // Alvo 1000, já em 950: um aporte de 50 leva a 1000 (atinge o alvo).
        meta.setValorAtual(new BigDecimal("950"));
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("50");
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("500"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor.negate())).thenReturn(true);

        var r = service.movimentar(USUARIO, META_ID, "deposito", valor, CONTA, null);

        assertThat(r.meta().getValorAtual()).isEqualByComparingTo("1000");
        // Atingir o alvo não conclui mais sozinho: concluidaEm segue nula e
        // nenhuma conquista é gravada.
        assertThat(r.meta().getConcluidaEm()).isNull();
        verifyNoInteractions(conquistaRepository);
    }

    @Test
    void concluirManualmenteGravaDataEConquista() {
        meta.setValorAtual(new BigDecimal("1000")); // alvo atingido
        metaExiste();
        when(metaRepository.save(any(Meta.class))).thenAnswer(i -> i.getArgument(0));
        when(conquistaRepository.existsById(any())).thenReturn(false);

        Meta r = service.concluirManualmente(USUARIO, META_ID);

        assertThat(r.getConcluidaEm()).isNotNull();
        verify(conquistaRepository).save(any());
    }

    @Test
    void concluirSemAtingirOAlvoFalha422() {
        meta.setValorAtual(new BigDecimal("100")); // abaixo do alvo 1000
        metaExiste();
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
            () -> service.concluirManualmente(USUARIO, META_ID));
        assertThat(e.getStatusCode().value()).isEqualTo(422);
        verify(metaRepository, never()).save(any());
        verifyNoInteractions(conquistaRepository);
    }

    @Test
    void concluirMetaInexistenteRetorna404() {
        when(metaRepository.findByIdAndUsuarioId(META_ID, USUARIO)).thenReturn(Optional.empty());
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
            () -> service.concluirManualmente(USUARIO, META_ID));
        assertThat(e.getStatusCode().value()).isEqualTo(404);
        verifyNoInteractions(conquistaRepository);
    }

    @Test
    void retiradaAbaixoDoAlvoDesconcluiEApagaAConquista() {
        // Meta concluída (alvo 1000, valorAtual 1000, concluidaEm preenchido).
        meta.setValorAtual(new BigDecimal("1000"));
        meta.setConcluidaEm(Instant.parse("2026-01-01T12:00:00Z"));
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("200"); // deixa em 800 (< 1000)
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("0"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor)).thenReturn(true);

        var r = service.movimentar(USUARIO, META_ID, "retirada", valor, CONTA, null);

        assertThat(r.meta().getValorAtual()).isEqualByComparingTo("800");
        assertThat(r.meta().getConcluidaEm()).isNull(); // voltou a ativa
        verify(conquistaRepository).deleteById(USUARIO + ":" + META_ID);
    }

    @Test
    void retiradaQueMantemOAlvoNaoDesconclui() {
        // Alvo 1000, valorAtual 1200, concluída. Retira 100 -> 1100 (>= alvo).
        meta.setValorAtual(new BigDecimal("1200"));
        meta.setConcluidaEm(Instant.parse("2026-01-01T12:00:00Z"));
        metaExiste();
        gravacaoOk();
        BigDecimal valor = new BigDecimal("100");
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("0"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, valor)).thenReturn(true);

        var r = service.movimentar(USUARIO, META_ID, "retirada", valor, CONTA, null);

        assertThat(r.meta().getConcluidaEm()).isNotNull(); // segue concluída
        verify(conquistaRepository, never()).deleteById(any());
    }

    // ---------- exclusão com destino do dinheiro ----------

    @Test
    void excluirDevolvendoParaCarteiraCreditaAContaERegistraReceita() {
        meta.setValorAtual(new BigDecimal("300"));
        metaExiste();
        when(carteiraService.saldoDe(USUARIO, CONTA)).thenReturn(new BigDecimal("0"));
        when(carteiraService.ajustarSaldo(USUARIO, CONTA, new BigDecimal("300"))).thenReturn(true);

        service.excluirComDestino(USUARIO, META_ID,
            MetaService.DestinoExclusao.CARTEIRA, CONTA);

        verify(carteiraService).ajustarSaldo(USUARIO, CONTA, new BigDecimal("300"));
        // A devolução é gravada como RECEITA (persiste) e NÃO como
        // MovimentacaoMeta (que seria apagada junto com a meta).
        verify(receitaRepository).save(any());
        verify(movimentacaoRepository, never()).save(any(MovimentacaoMeta.class));
        verify(metaRepository).delete(meta);
        verify(movimentacaoRepository).deleteByMetaIdAndUsuarioId(META_ID, USUARIO);
    }

    @Test
    void excluirComoGastoRegistraGastoSemMexerNaConta() {
        meta.setValorAtual(new BigDecimal("150"));
        metaExiste();

        service.excluirComDestino(USUARIO, META_ID,
            MetaService.DestinoExclusao.GASTO, null);

        verify(gastoRepository).save(any());
        verify(carteiraService, never()).ajustarSaldo(any(), any(), any());
        verify(metaRepository).delete(meta);
        verify(movimentacaoRepository).deleteByMetaIdAndUsuarioId(META_ID, USUARIO);
    }

    @Test
    void excluirDevolverSemContaValidaFalha400() {
        meta.setValorAtual(new BigDecimal("300"));
        metaExiste();
        // saldoDe devolve null (padrão do mock): conta inexistente.
        ResponseStatusException e = assertThrows(ResponseStatusException.class,
            () -> service.excluirComDestino(USUARIO, META_ID,
                MetaService.DestinoExclusao.CARTEIRA, "conta-invalida"));
        assertThat(e.getStatusCode().value()).isEqualTo(400);
        verify(metaRepository, never()).delete(any());
    }

    @Test
    void excluirMetaSemSaldoNaoMexeEmDinheiro() {
        meta.setValorAtual(BigDecimal.ZERO);
        metaExiste();

        service.excluirComDestino(USUARIO, META_ID,
            MetaService.DestinoExclusao.CARTEIRA, null);

        verify(carteiraService, never()).ajustarSaldo(any(), any(), any());
        verifyNoInteractions(gastoRepository);
        verify(metaRepository).delete(meta);
    }

    // ---------- auxiliares ----------

    private void metaExiste() {
        when(metaRepository.findByIdAndUsuarioId(META_ID, USUARIO)).thenReturn(Optional.of(meta));
    }

    private void gravacaoOk() {
        when(metaRepository.save(any(Meta.class))).thenAnswer(i -> i.getArgument(0));
        when(movimentacaoRepository.save(any(MovimentacaoMeta.class))).thenAnswer(i -> i.getArgument(0));
    }

    private ResponseStatusException falha(String tipo, String valor, String carteiraId) {
        return assertThrows(ResponseStatusException.class,
            () -> service.movimentar(USUARIO, META_ID, tipo, new BigDecimal(valor), carteiraId, null));
    }

    private void semEfeitos() {
        assertThat(meta.getValorAtual()).isEqualByComparingTo("100");
        verify(carteiraService, never()).ajustarSaldo(any(), any(), any());
        verify(metaRepository, never()).save(any());
        verifyNoInteractions(movimentacaoRepository);
    }
}

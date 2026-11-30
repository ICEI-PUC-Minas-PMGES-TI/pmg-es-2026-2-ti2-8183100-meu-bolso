package Projeto.MeuBolso.exception;

import Projeto.MeuBolso.util.Mensagens;

import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

/**
 * Handler global de erros da API.
 *
 * A resposta de erro sempre tem o formato { codigo, mensagem }:
 *  - "codigo": uma chave estável (ex.: "erro.gasto.naoEncontrado") que o
 *    frontend pode usar para tratar casos específicos sem depender do texto.
 *  - "mensagem": o texto JÁ TRADUZIDO para o idioma da requisição (Accept-Language).
 *
 * Erros de validação (@Valid) devolvem também a lista de campos, cada um com a
 * mensagem já traduzida pelo Bean Validation ligado ao MessageSource.
 */
@RestControllerAdvice
public class RestExceptionHandler {

    private final Mensagens mensagens;

    public RestExceptionHandler(Mensagens mensagens) {
        this.mensagens = mensagens;
    }

    /** Exceções de negócio que carregam uma chave de i18n. */
    @ExceptionHandler(NegocioException.class)
    public ResponseEntity<Map<String, Object>> tratarNegocio(NegocioException ex) {
        String mensagem = mensagens.get(ex.getChave(), ex.getArgs());
        return ResponseEntity.status(ex.getStatus()).body(corpo(ex.getChave(), mensagem));
    }

    /**
     * ResponseStatusException (uso legado em controllers/services). O "reason"
     * pode ser uma chave de i18n (ex.: "erro.gasto.naoEncontrado") ou um texto
     * pronto. Se for chave conhecida, traduz; senão, repassa como veio.
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> tratarStatus(ResponseStatusException ex) {
        String reason = ex.getReason();
        String codigo = reason != null ? reason : "erro.generico";
        String mensagem;
        if (reason != null && pareceChave(reason)) {
            mensagem = mensagens.get(reason);
        } else {
            mensagem = reason != null ? reason : mensagens.get("erro.generico");
        }
        return ResponseEntity.status(ex.getStatusCode()).body(corpo(codigo, mensagem));
    }

    /** Erros de validação de corpo (@Valid). */
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> tratarValidacao(MethodArgumentNotValidException ex) {
        List<Map<String, String>> campos = new ArrayList<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            Map<String, String> campo = new LinkedHashMap<>();
            campo.put("campo", fe.getField());
            // A mensagem já vem traduzida (Bean Validation ligado ao MessageSource).
            campo.put("mensagem", fe.getDefaultMessage());
            campos.add(campo);
        }

        Map<String, Object> corpo = corpo("validacao.falhou", mensagens.get("erro.generico"));
        // A primeira mensagem de campo serve como "mensagem" principal amigável.
        if (!campos.isEmpty()) {
            corpo.put("mensagem", campos.get(0).get("mensagem"));
        }
        corpo.put("errors", campos);
        return ResponseEntity.badRequest().body(corpo);
    }

    /** Rede de segurança: qualquer erro não previsto vira 500 traduzido. */
    @ExceptionHandler(Exception.class)
    public ResponseEntity<Map<String, Object>> tratarGenerico(Exception ex) {
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
            .body(corpo("erro.generico", mensagens.get("erro.generico")));
    }

    private static Map<String, Object> corpo(String codigo, String mensagem) {
        Map<String, Object> corpo = new LinkedHashMap<>();
        corpo.put("codigo", codigo);
        corpo.put("mensagem", mensagem);
        return corpo;
    }

    // Heurística simples: "erro.algo" / "validacao.algo" com pontos e sem espaço.
    private static boolean pareceChave(String texto) {
        return texto.matches("[a-zA-Z]+(\\.[a-zA-Z]+)+") && !texto.contains(" ");
    }
}

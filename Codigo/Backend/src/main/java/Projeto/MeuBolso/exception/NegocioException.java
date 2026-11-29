package Projeto.MeuBolso.exception;

import org.springframework.http.HttpStatus;

/**
 * Exceção de regra de negócio que carrega uma CHAVE de i18n (não um texto
 * pronto). O {@link RestExceptionHandler} resolve a chave para o idioma da
 * requisição e monta a resposta { codigo, mensagem }.
 *
 * Ex.: throw new NegocioException(HttpStatus.NOT_FOUND, "erro.gasto.naoEncontrado");
 *      throw new NegocioException(HttpStatus.BAD_REQUEST, "erro.categoria.naoRemovivel", nome);
 */
public class NegocioException extends RuntimeException {

    private final HttpStatus status;
    private final String chave;
    private final transient Object[] args;

    public NegocioException(HttpStatus status, String chave, Object... args) {
        super(chave);
        this.status = status;
        this.chave = chave;
        this.args = args;
    }

    public HttpStatus getStatus() {
        return status;
    }

    public String getChave() {
        return chave;
    }

    public Object[] getArgs() {
        return args;
    }
}

package Projeto.MeuBolso.util;

import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Component;

/**
 * Atalho para resolver mensagens de i18n pelo idioma da requisição atual.
 *
 * Lê o Locale de {@link LocaleContextHolder}, preenchido pelo
 * AcceptHeaderLocaleResolver a partir do header Accept-Language. Use
 * get("chave", arg0, arg1) para obter o texto já traduzido.
 */
@Component
public class Mensagens {

    private final MessageSource messageSource;

    public Mensagens(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    /** Texto traduzido para o idioma da requisição; a chave vira texto se não existir. */
    public String get(String chave, Object... args) {
        return messageSource.getMessage(chave, args, chave, LocaleContextHolder.getLocale());
    }

    /** Variante com Locale explícito (útil em envio de e-mail assíncrono). */
    public String get(java.util.Locale locale, String chave, Object... args) {
        return messageSource.getMessage(chave, args, chave, locale);
    }
}

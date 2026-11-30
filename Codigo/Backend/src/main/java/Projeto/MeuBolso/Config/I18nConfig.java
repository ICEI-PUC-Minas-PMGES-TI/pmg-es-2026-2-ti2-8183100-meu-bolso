package Projeto.MeuBolso.Config;

import java.util.List;
import java.util.Locale;
import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;
import org.springframework.web.servlet.LocaleResolver;
import org.springframework.web.servlet.i18n.AcceptHeaderLocaleResolver;

/**
 * Internacionalização (i18n) da API.
 *
 * O idioma de cada requisição vem do header Accept-Language enviado pelo
 * frontend (pt-BR ou en-US). O {@link AcceptHeaderLocaleResolver} resolve esse
 * header para um dos idiomas suportados; sem header válido, cai no padrão pt-BR.
 *
 * O {@link LocalValidatorFactoryBean} liga o Bean Validation ao MessageSource,
 * para que anotações como @NotBlank(message = "{validacao.nome.obrigatorio}")
 * leiam os textos de i18n/messages_*.properties no idioma da requisição.
 */
@Configuration
public class I18nConfig {

    private static final Locale PT_BR = Locale.forLanguageTag("pt-BR");

    @Bean
    public LocaleResolver localeResolver() {
        AcceptHeaderLocaleResolver resolver = new AcceptHeaderLocaleResolver();
        resolver.setSupportedLocales(List.of(PT_BR, Locale.US));
        resolver.setDefaultLocale(PT_BR);
        return resolver;
    }

    @Bean
    public LocalValidatorFactoryBean getValidator(MessageSource messageSource) {
        LocalValidatorFactoryBean bean = new LocalValidatorFactoryBean();
        bean.setValidationMessageSource(messageSource);
        return bean;
    }
}

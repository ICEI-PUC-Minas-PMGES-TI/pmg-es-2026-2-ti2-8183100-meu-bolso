package Projeto.MeuBolso.service;

import Projeto.MeuBolso.email.EnviadorEmail;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Service;
import org.springframework.web.util.HtmlUtils;

@Service
public class EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailService.class);

    // Mesma paleta usada no resumo semanal (cores do site).
    private static final String VERDE = "#7fa878";
    private static final String VERDE_ESCURO = "#476b43";
    private static final String VERDE_FUNDO = "#f4f8f3";
    private static final String PRETO = "#101817";
    private static final String CINZA_TEXTO = "#747c77";

    private final EnviadorEmail enviador;

    @Value("${app.recovery.token-minutes}")
    private long validadeMinutos;

    public EmailService(EnviadorEmail enviador) {
        this.enviador = enviador;
    }

    /**
     * Envia o e-mail com o link de recuperação. Roda em segundo plano (@Async);
     * se falhar, só registra no log (não revela nada para quem fez o pedido).
     */
    @Async
    public void enviarLinkRecuperacao(String para, String nome, String link) {
        try {
            enviador.enviarHtml(
                para,
                "Meu Bolso - Recuperação de senha",
                montarTexto(nome, link),
                montarHtml(nome, link));
        } catch (Exception e) {
            // Nunca logar o link (ele contém o token).
            log.error("Falha ao enviar e-mail de recuperação: {}", e.getMessage());
        }
    }

    /** Versão texto simples (fallback para leitores que não mostram HTML). */
    private String montarTexto(String nome, String link) {
        return "Olá, " + nome + "!\n\n"
            + "Recebemos um pedido para redefinir a senha da sua conta no Meu Bolso.\n"
            + "Para criar uma nova senha, acesse o link abaixo (vale por "
            + validadeMinutos + " minutos e só pode ser usado uma vez):\n\n"
            + link + "\n\n"
            + "Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.\n\n"
            + "Equipe Meu Bolso";
    }

    /** Escape de tudo que vem de fora (nome do usuário e link). */
    private static String esc(String texto) {
        return HtmlUtils.htmlEscape(texto == null ? "" : texto);
    }

    /** Versão HTML, no mesmo estilo visual do resumo semanal. */
    private String montarHtml(String nome, String link) {
        String linkEsc = esc(link);
        return "<!DOCTYPE html><html lang=\"pt-BR\"><body style=\"margin:0;padding:0;background:"
            + VERDE_FUNDO + ";font-family:Arial,Helvetica,sans-serif;\">"
            + "<table role=\"presentation\" width=\"100%\" cellpadding=\"0\" cellspacing=\"0\"><tr>"
            + "<td align=\"center\" style=\"padding:24px 12px;\">"
            + "<table role=\"presentation\" width=\"560\" cellpadding=\"0\" cellspacing=\"0\" "
            + "style=\"max-width:560px;width:100%;background:#ffffff;border-radius:16px;overflow:hidden;\">"

            // Cabeçalho verde com a marca
            + "<tr><td style=\"background:" + VERDE + ";padding:20px 28px;\">"
            + "<span style=\"font-size:20px;font-weight:700;color:#ffffff;\">Meu Bolso</span></td></tr>"

            // Corpo
            + "<tr><td style=\"padding:28px;\">"
            + "<p style=\"margin:0 0 4px;font-size:18px;font-weight:700;color:" + PRETO + ";\">Olá, "
            + esc(nome) + "!</p>"
            + "<p style=\"margin:0 0 20px;font-size:14px;line-height:1.6;color:#202a28;\">"
            + "Recebemos um pedido para redefinir a senha da sua conta no Meu Bolso. "
            + "Para criar uma nova senha, clique no botão abaixo. O link vale por "
            + validadeMinutos + " minutos e só pode ser usado uma vez.</p>"

            // Botão
            + "<table role=\"presentation\" cellpadding=\"0\" cellspacing=\"0\" style=\"margin:0 0 20px;\"><tr>"
            + "<td style=\"border-radius:10px;background:" + VERDE + ";\">"
            + "<a href=\"" + linkEsc + "\" style=\"display:inline-block;padding:13px 28px;"
            + "font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;\">Redefinir minha senha</a>"
            + "</td></tr></table>"

            // Fallback do link em texto
            + "<p style=\"margin:0 0 18px;font-size:12px;line-height:1.6;color:" + CINZA_TEXTO + ";\">"
            + "Se o botão não funcionar, copie e cole este endereço no navegador:<br>"
            + "<a href=\"" + linkEsc + "\" style=\"color:" + VERDE_ESCURO + ";word-break:break-all;\">"
            + linkEsc + "</a></p>"

            + "<p style=\"margin:0;font-size:13px;line-height:1.6;color:" + CINZA_TEXTO + ";\">"
            + "Se você não fez esse pedido, ignore este e-mail: sua senha continua a mesma.</p>"

            + "</td></tr>"

            // Rodapé
            + "<tr><td style=\"padding:0 28px 24px;\">"
            + "<p style=\"margin:0;font-size:12px;color:" + CINZA_TEXTO + ";\">Equipe Meu Bolso</p>"
            + "</td></tr>"

            + "</table></td></tr></table></body></html>";
    }
}

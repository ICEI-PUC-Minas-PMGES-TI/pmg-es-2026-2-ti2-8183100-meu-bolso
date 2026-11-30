package Projeto.MeuBolso.i18n;

import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assertions.fail;

import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Properties;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;

/**
 * Garante a consistência dos três arquivos de mensagens:
 *  - messages.properties (fallback pt)
 *  - messages_pt.properties
 *  - messages_en.properties
 *
 * Falha se alguma chave existir em um arquivo e faltar em outro, ou se a
 * quantidade de argumentos {n} divergir entre os três para a mesma chave.
 */
class MensagensI18nTest {

    private static final String[] ARQUIVOS = {
        "i18n/messages.properties",
        "i18n/messages_pt.properties",
        "i18n/messages_en.properties",
    };

    private static final Pattern ARG = Pattern.compile("\\{(\\d+)\\}");

    private Properties carregar(String recurso) throws IOException {
        Properties p = new Properties();
        try (InputStream in = getClass().getClassLoader().getResourceAsStream(recurso)) {
            assertTrue(in != null, "Arquivo não encontrado no classpath: " + recurso);
            // UTF-8 (Properties.load(Reader) respeita o encoding do Reader).
            p.load(new InputStreamReader(in, StandardCharsets.UTF_8));
        }
        return p;
    }

    @Test
    void todasAsChavesExistemNosTresArquivos() throws IOException {
        Properties base = carregar(ARQUIVOS[0]);
        Properties pt = carregar(ARQUIVOS[1]);
        Properties en = carregar(ARQUIVOS[2]);

        Set<String> uniao = new TreeSet<>();
        uniao.addAll(base.stringPropertyNames());
        uniao.addAll(pt.stringPropertyNames());
        uniao.addAll(en.stringPropertyNames());

        List<String> problemas = new ArrayList<>();
        for (String chave : uniao) {
            if (!base.containsKey(chave)) problemas.add("Falta em messages.properties: " + chave);
            if (!pt.containsKey(chave)) problemas.add("Falta em messages_pt.properties: " + chave);
            if (!en.containsKey(chave)) problemas.add("Falta em messages_en.properties: " + chave);
        }

        if (!problemas.isEmpty()) {
            fail("Chaves inconsistentes entre os arquivos de mensagens:\n" + String.join("\n", problemas));
        }
    }

    @Test
    void argumentosNumericosSaoConsistentes() throws IOException {
        Properties base = carregar(ARQUIVOS[0]);
        Properties pt = carregar(ARQUIVOS[1]);
        Properties en = carregar(ARQUIVOS[2]);

        List<String> problemas = new ArrayList<>();
        for (String chave : new TreeSet<>(base.stringPropertyNames())) {
            Set<Integer> aBase = args(base.getProperty(chave));
            Set<Integer> aPt = args(pt.getProperty(chave, ""));
            Set<Integer> aEn = args(en.getProperty(chave, ""));

            if (!aBase.equals(aPt) || !aBase.equals(aEn)) {
                problemas.add("Argumentos {n} diferentes na chave '" + chave + "': "
                    + "base=" + aBase + " pt=" + aPt + " en=" + aEn);
            }
        }

        if (!problemas.isEmpty()) {
            fail("Inconsistência de argumentos entre os arquivos de mensagens:\n"
                + String.join("\n", problemas));
        }
    }

    private static Set<Integer> args(String texto) {
        Set<Integer> indices = new LinkedHashSet<>();
        if (texto == null) return indices;
        Matcher m = ARG.matcher(texto);
        while (m.find()) {
            indices.add(Integer.parseInt(m.group(1)));
        }
        return indices;
    }
}

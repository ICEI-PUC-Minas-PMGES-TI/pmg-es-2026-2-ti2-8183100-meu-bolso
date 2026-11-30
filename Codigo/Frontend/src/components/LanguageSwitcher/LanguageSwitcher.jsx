
import { useState } from "react";
import { Globe } from "lucide-react";
import { useTranslation } from "react-i18next";

import i18n, { IDIOMAS } from "../../i18n";
import { idiomaAtual } from "../../utils/localizacao";
import styles from "./LanguageSwitcher.module.css";

export default function LanguageSwitcher() {
	const { t } = useTranslation();
	const [aberto, setAberto] = useState(false);
	const atual = idiomaAtual();

	function trocarIdioma(idioma, evento) {
		i18n.changeLanguage(idioma);
		setAberto(false);
		evento.currentTarget.blur();
	}

	return (
		<div
			className={`${styles.switcher} ${aberto ? styles.aberto : ""}`}
			role="group"
			aria-label={t("idioma.grupo")}
		>
			<button
				type="button"
				className={styles.globoBotao}
				aria-label={t("idioma.grupo")}
				aria-expanded={aberto}
				onClick={() => setAberto(!aberto)}
			>
				<Globe size={18} aria-hidden="true" className={styles.globo} />
			</button>

			<div className={styles.opcoes}>
				{IDIOMAS.map((idioma) => {
					const ativo = idioma === atual;
					const nome = t(`idioma.${idioma}`);

					return (
						<button
							key={idioma}
							type="button"
							lang={idioma}
							className={`${styles.botao} ${ativo ? styles.ativo : ""}`}
							aria-pressed={ativo}
							aria-label={t("idioma.trocarPara", { idioma: nome })}
							title={t("idioma.trocarPara", { idioma: nome })}
							onClick={(evento) => trocarIdioma(idioma, evento)}
						>
							{idioma.toUpperCase()}
						</button>
					);
				})}
			</div>
		</div>
	);
}

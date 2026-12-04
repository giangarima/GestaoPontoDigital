/**
 * @module lib/assistente-widget
 * @description Liga o chat do assistente de RH (widget do serviço do assistente,
 * servido pelo OnTime em /api/admin/assistente/widget.js) para o admin logado.
 * Devolve a função que desliga o widget (logout ou saída da área autenticada).
 */

interface AssistenteRH {
	iniciar(opcoes: Record<string, unknown>): void;
	encerrar(): void;
}

declare global {
	interface Window {
		AssistenteRH?: AssistenteRH;
	}
}

const SCRIPT = '/api/admin/assistente/widget.js';
let carregando: Promise<AssistenteRH> | null = null;

/** Baixa o script uma vez só; as chamadas seguintes reaproveitam a mesma promessa. */
function carregar(): Promise<AssistenteRH> {
	carregando ??= new Promise((ok, falha) => {
		if (window.AssistenteRH) return ok(window.AssistenteRH);
		const tag = document.createElement('script');
		tag.src = SCRIPT;
		tag.async = true;
		tag.onload = () =>
			window.AssistenteRH ? ok(window.AssistenteRH) : falha(new Error('widget sem AssistenteRH'));
		tag.onerror = () => {
			tag.remove();
			carregando = null; // permite tentar de novo na próxima vez
			falha(new Error('falha ao baixar o widget'));
		};
		document.head.appendChild(tag);
	});
	return carregando;
}

export function ligarAssistente(): () => void {
	let ativo = true;
	carregar()
		.then((assistente) => {
			if (!ativo) return;
			assistente.iniciar({
				// Proxy do OnTime: confere o admin e repassa ao assistente.
				endpoint: '/api/admin/assistente',
				headers: () => ({ Authorization: `Bearer ${localStorage.getItem('auth_token') ?? ''}` }),
				subtitulo: 'Dúvidas sobre o OnTime e o ponto',
				boasVindas:
					'Pergunte como fazer algo no OnTime: lançar batida esquecida, cadastrar escala, gerar arquivos para a fiscalização…',
				notaSemBase:
					'Isto não está na base do assistente. Procure o suporte do OnTime ou o jurídico.'
			});
		})
		// Sem assistente (ASSISTENTE_URL vazio ou serviço fora do ar): o OnTime segue sem o chat.
		.catch((e) => console.warn('[assistente]', e.message));

	return () => {
		ativo = false;
		window.AssistenteRH?.encerrar();
	};
}

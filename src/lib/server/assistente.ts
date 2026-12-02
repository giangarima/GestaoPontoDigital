/**
 * @module lib/server/assistente
 * @description Ponte com o assistente de RH (serviço separado, repositório
 * unisenac-suporte-llm). O OnTime repassa a pergunta e serve o widget do chat
 * (`widget.js` do assistente): o navegador fala só com o OnTime, e a base de
 * conhecimento e a chave da LLM ficam no serviço do assistente.
 *
 * O endereço vem de `ASSISTENTE_URL`, lido a cada chamada (como o SMTP em
 * `mailer.ts`) para não capturar `undefined` antes do `.env` carregar.
 */

/** Mesmo limite do serviço do assistente (`LIMITE_TEXTO` em server.js). */
export const LIMITE_PERGUNTA = 1000;
const TIMEOUT_MS = 70_000;

export interface RespostaAssistente {
	resposta: string;
	/** A base não tinha a resposta: o widget sugere o suporte ou o jurídico. */
	semBase: boolean;
}

export class AssistenteErro extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
	}
}

/** Id da conversa gerado pelo widget (UUID). Curto e sem símbolos: vai para a chave da sessão. */
const SESSAO_VALIDA = /^[\w-]{1,40}$/;

export interface PerguntaValida {
	pergunta: string;
	/** "Nova conversa" no widget troca o id, e o assistente começa sem histórico. */
	sessao: string;
}

/** Valida o corpo `{ pergunta, sessao? }` enviado pelo widget. Devolve os dados limpos ou o erro. */
export function validarPergunta(corpo: unknown): PerguntaValida | { erro: string } {
	const { pergunta, sessao = 'padrao' } = (corpo ?? {}) as {
		pergunta?: unknown;
		sessao?: unknown;
	};
	if (typeof pergunta !== 'string' || !pergunta.trim()) {
		return { erro: 'Escreva a sua pergunta.' };
	}
	const limpa = pergunta.trim();
	if (limpa.length > LIMITE_PERGUNTA) {
		return { erro: `A pergunta passa de ${LIMITE_PERGUNTA} caracteres.` };
	}
	if (typeof sessao !== 'string' || !SESSAO_VALIDA.test(sessao)) {
		return { erro: 'Sessão inválida.' };
	}
	return { pergunta: limpa, sessao };
}

function enderecoBase(): string {
	const base = process.env.ASSISTENTE_URL;
	if (!base) throw new AssistenteErro('Assistente não configurado (ASSISTENTE_URL).', 503);
	return base.replace(/\/+$/, '');
}

type CorpoAssistente = Partial<RespostaAssistente> & { erro?: string };

/**
 * Pergunta ao assistente. `sessao` identifica a conversa (usuário + id do widget):
 * o serviço guarda as últimas trocas por sessão.
 */
export async function perguntarAoAssistente(
	sessao: string,
	pergunta: string,
	fetcher: typeof fetch = fetch
): Promise<RespostaAssistente> {
	const base = enderecoBase();

	let r: Response;
	try {
		r = await fetcher(`${base}/api/pergunta`, {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ sessao, pergunta }),
			signal: AbortSignal.timeout(TIMEOUT_MS)
		});
	} catch {
		throw new AssistenteErro('O assistente não respondeu. Tente de novo em instantes.', 502);
	}

	const dados = (await r.json().catch(() => null)) as CorpoAssistente | null;
	if (!r.ok || !dados || typeof dados.resposta !== 'string') {
		throw new AssistenteErro(
			dados?.erro ?? 'O assistente não conseguiu responder agora. Tente de novo.',
			r.status === 400 ? 400 : 502
		);
	}
	return { resposta: dados.resposta, semBase: dados.semBase === true };
}

/** Código do widget do chat, baixado do serviço do assistente. */
export async function buscarWidget(fetcher: typeof fetch = fetch): Promise<string> {
	const base = enderecoBase();
	try {
		const r = await fetcher(`${base}/widget.js`, { signal: AbortSignal.timeout(10_000) });
		if (r.ok) return await r.text();
	} catch {
		// cai no erro abaixo
	}
	throw new AssistenteErro('Não consegui carregar o widget do assistente.', 502);
}

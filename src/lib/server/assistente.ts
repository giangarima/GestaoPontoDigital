/**
 * @module lib/server/assistente
 * @description Ponte com o assistente de RH (serviço separado, repositório
 * unisenac-suporte-llm). O OnTime só repassa a pergunta: a base de conhecimento
 * e a chave da LLM ficam no serviço do assistente, nunca no navegador.
 *
 * O endereço vem de `ASSISTENTE_URL`, lido a cada chamada (como o SMTP em
 * `mailer.ts`) para não capturar `undefined` antes do `.env` carregar.
 */

/** Mesmo limite do serviço do assistente (`LIMITE_TEXTO` em server.js). */
export const LIMITE_PERGUNTA = 1000;
const TIMEOUT_MS = 70_000;

export interface RespostaAssistente {
	resposta: string;
	/** A base não tinha a resposta: a tela sugere o suporte ou o jurídico. */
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

/** Id da conversa gerado pela tela (UUID). Curto e sem símbolos: vai para a chave da sessão. */
const CONVERSA_VALIDA = /^[\w-]{1,40}$/;

export interface PerguntaValida {
	pergunta: string;
	/** "Nova conversa" na tela troca o id, e o assistente começa sem histórico. */
	conversa: string;
}

/** Valida o corpo `{ pergunta, conversa? }`. Devolve os dados limpos ou a mensagem de erro. */
export function validarPergunta(corpo: unknown): PerguntaValida | { erro: string } {
	const { pergunta, conversa = 'padrao' } = (corpo ?? {}) as {
		pergunta?: unknown;
		conversa?: unknown;
	};
	if (typeof pergunta !== 'string' || !pergunta.trim()) {
		return { erro: 'Escreva a sua pergunta.' };
	}
	const limpa = pergunta.trim();
	if (limpa.length > LIMITE_PERGUNTA) {
		return { erro: `A pergunta passa de ${LIMITE_PERGUNTA} caracteres.` };
	}
	if (typeof conversa !== 'string' || !CONVERSA_VALIDA.test(conversa)) {
		return { erro: 'Conversa inválida.' };
	}
	return { pergunta: limpa, conversa };
}

type CorpoAssistente = Partial<RespostaAssistente> & { erro?: string };

/**
 * Pergunta ao assistente. `sessao` identifica a conversa (o id do usuário):
 * o serviço guarda as últimas trocas por sessão.
 */
export async function perguntarAoAssistente(
	sessao: string,
	pergunta: string,
	fetcher: typeof fetch = fetch
): Promise<RespostaAssistente> {
	const base = process.env.ASSISTENTE_URL;
	if (!base) throw new AssistenteErro('Assistente não configurado (ASSISTENTE_URL).', 503);

	let r: Response;
	try {
		r = await fetcher(`${base.replace(/\/+$/, '')}/api/pergunta`, {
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

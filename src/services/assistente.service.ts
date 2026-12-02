/**
 * @module services/assistente.service
 * @description Chat do assistente de RH (só admin). O navegador fala só com o
 * OnTime; o servidor repassa a pergunta ao serviço do assistente.
 */

import { post } from './api';

export interface RespostaAssistente {
	resposta: string;
	/** A base não tinha a resposta. */
	semBase: boolean;
}

export const assistenteService = {
	perguntar: (pergunta: string, conversa: string) =>
		post<RespostaAssistente>('/admin/assistente', { pergunta, conversa })
};

/** Mensagem de erro do `jsonError` do servidor, ou um texto padrão. */
export function mensagemDeErro(e: unknown): string {
	const err = e as { details?: { error?: string } } | null;
	return err?.details?.error ?? 'Não consegui falar com o assistente. Tente de novo.';
}

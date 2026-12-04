/**
 * @endpoint POST /api/admin/assistente
 * @description Pergunta ao assistente de RH (serviço separado, em `ASSISTENTE_URL`).
 * Chamado pelo widget do chat. Body: `{ pergunta, sessao? }` → `{ resposta, semBase }`.
 * A sessão no assistente é `usuario:sessao`: cada admin tem a própria memória, e
 * "Nova conversa" no widget troca o id.
 */
import type { RequestHandler } from '@sveltejs/kit';
import { AssistenteErro, perguntarAoAssistente, validarPergunta } from '@/lib/server/assistente';
import { requireAdmin, jsonError, jsonOk } from '../../_lib/auth-helpers';

export const POST: RequestHandler = async ({ request }) => {
	let usuario;
	try {
		usuario = requireAdmin(request);
	} catch (response) {
		return response as Response;
	}

	const corpo = await request.json().catch(() => null);
	const validado = validarPergunta(corpo);
	if ('erro' in validado) return jsonError(validado.erro, 400);

	try {
		const resposta = await perguntarAoAssistente(
			`${usuario.id}:${validado.sessao}`,
			validado.pergunta
		);
		return jsonOk(resposta);
	} catch (e) {
		if (e instanceof AssistenteErro) return jsonError(e.message, e.status);
		throw e;
	}
};

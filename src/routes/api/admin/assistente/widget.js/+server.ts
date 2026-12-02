/**
 * @endpoint GET /api/admin/assistente/widget.js
 * @description Serve o widget do chat (botão flutuante + painel), baixado do serviço
 * do assistente. Passar pelo OnTime deixa o assistente sem endereço público: o
 * navegador só conhece o OnTime.
 *
 * Carregado por `<script src>`, que não manda o header Authorization: a autenticação
 * vem do cookie `auth_token` (o hook já barra quem não tem; aqui exige admin).
 */
import type { RequestHandler } from '@sveltejs/kit';
import { AssistenteErro, buscarWidget } from '@/lib/server/assistente';
import { jsonError } from '../../../_lib/auth-helpers';

export const GET: RequestHandler = async ({ locals }) => {
	if (locals.user?.role !== 'admin') {
		return jsonError('Acesso restrito a administradores', 403);
	}
	try {
		return new Response(await buscarWidget(), {
			headers: {
				'Content-Type': 'text/javascript; charset=utf-8',
				'Cache-Control': 'private, max-age=300'
			}
		});
	} catch (e) {
		if (e instanceof AssistenteErro) return jsonError(e.message, e.status);
		throw e;
	}
};

import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
	AssistenteErro,
	LIMITE_PERGUNTA,
	buscarWidget,
	perguntarAoAssistente,
	validarPergunta
} from './assistente';

describe('validarPergunta', () => {
	it('recusa pergunta ausente, vazia ou só com espaços', () => {
		expect(validarPergunta(null)).toEqual({ erro: 'Escreva a sua pergunta.' });
		expect(validarPergunta({ pergunta: '' })).toEqual({ erro: 'Escreva a sua pergunta.' });
		expect(validarPergunta({ pergunta: '   ' })).toEqual({ erro: 'Escreva a sua pergunta.' });
	});

	it('recusa pergunta acima do limite', () => {
		const r = validarPergunta({ pergunta: 'a'.repeat(LIMITE_PERGUNTA + 1) });
		expect(r).toHaveProperty('erro');
	});

	it('limpa os espaços e usa a sessão padrão', () => {
		expect(validarPergunta({ pergunta: '  Como lanço?  ' })).toEqual({
			pergunta: 'Como lanço?',
			sessao: 'padrao'
		});
	});

	it('aceita um UUID como sessão e recusa ids com símbolos', () => {
		const sessao = '3f1c2a4e-9b7d-4c2e-8a51-0d6f7e8b9c10';
		expect(validarPergunta({ pergunta: 'oi', sessao })).toEqual({ pergunta: 'oi', sessao });
		expect(validarPergunta({ pergunta: 'oi', sessao: 'a:b' })).toEqual({
			erro: 'Sessão inválida.'
		});
		expect(validarPergunta({ pergunta: 'oi', sessao: 123 })).toEqual({
			erro: 'Sessão inválida.'
		});
	});
});

describe('perguntarAoAssistente', () => {
	const urlOriginal = process.env.ASSISTENTE_URL;
	beforeEach(() => {
		process.env.ASSISTENTE_URL = 'http://assistente.local/';
	});
	afterEach(() => {
		process.env.ASSISTENTE_URL = urlOriginal;
	});

	const responde = (status: number, corpo: unknown) =>
		(async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch;

	it('repassa sessão e pergunta e devolve a resposta', async () => {
		let chamada: { url: string; corpo: unknown } | undefined;
		const fetcher = (async (url: string, init: RequestInit) => {
			chamada = { url, corpo: JSON.parse(init.body as string) };
			return new Response(JSON.stringify({ resposta: 'Em Ajustes…', semBase: false }));
		}) as unknown as typeof fetch;

		const r = await perguntarAoAssistente('u1:c1', 'Como lanço?', fetcher);
		expect(r).toEqual({ resposta: 'Em Ajustes…', semBase: false });
		expect(chamada?.url).toBe('http://assistente.local/api/pergunta');
		expect(chamada?.corpo).toEqual({ sessao: 'u1:c1', pergunta: 'Como lanço?' });
	});

	it('sem ASSISTENTE_URL responde 503', async () => {
		delete process.env.ASSISTENTE_URL;
		await expect(perguntarAoAssistente('s', 'p', responde(200, {}))).rejects.toMatchObject({
			status: 503
		});
	});

	it('falha de rede vira 502', async () => {
		const fetcher = (async () => {
			throw new TypeError('fetch failed');
		}) as unknown as typeof fetch;
		const erro = await perguntarAoAssistente('s', 'p', fetcher).catch((e) => e);
		expect(erro).toBeInstanceOf(AssistenteErro);
		expect(erro.status).toBe(502);
	});

	it('400 do assistente repassa a mensagem dele', async () => {
		await expect(
			perguntarAoAssistente('s', 'p', responde(400, { erro: 'Pergunta acima de 1000 caracteres.' }))
		).rejects.toMatchObject({ status: 400, message: 'Pergunta acima de 1000 caracteres.' });
	});

	it('erro da LLM ou corpo sem resposta vira 502', async () => {
		await expect(
			perguntarAoAssistente('s', 'p', responde(502, { erro: 'Não consegui falar com a LLM.' }))
		).rejects.toMatchObject({ status: 502 });
		await expect(perguntarAoAssistente('s', 'p', responde(200, {}))).rejects.toMatchObject({
			status: 502
		});
	});

	it('semBase só é true quando o assistente diz true', async () => {
		const r = await perguntarAoAssistente(
			's',
			'p',
			responde(200, { resposta: 'x', semBase: 'sim' })
		);
		expect(r.semBase).toBe(false);
	});
});

describe('buscarWidget', () => {
	const urlOriginal = process.env.ASSISTENTE_URL;
	beforeEach(() => {
		process.env.ASSISTENTE_URL = 'http://assistente.local';
	});
	afterEach(() => {
		process.env.ASSISTENTE_URL = urlOriginal;
	});

	it('baixa o widget.js do assistente', async () => {
		let url = '';
		const fetcher = (async (u: string) => {
			url = u;
			return new Response('window.AssistenteRH = {};');
		}) as unknown as typeof fetch;
		expect(await buscarWidget(fetcher)).toBe('window.AssistenteRH = {};');
		expect(url).toBe('http://assistente.local/widget.js');
	});

	it('assistente fora do ar ou 404 vira 502', async () => {
		const fora = (async () => {
			throw new TypeError('fetch failed');
		}) as unknown as typeof fetch;
		const naoAchou = (async () => new Response('', { status: 404 })) as unknown as typeof fetch;
		await expect(buscarWidget(fora)).rejects.toMatchObject({ status: 502 });
		await expect(buscarWidget(naoAchou)).rejects.toMatchObject({ status: 502 });
	});

	it('sem ASSISTENTE_URL responde 503', async () => {
		delete process.env.ASSISTENTE_URL;
		await expect(buscarWidget()).rejects.toMatchObject({ status: 503 });
	});
});

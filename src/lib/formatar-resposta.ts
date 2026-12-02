/**
 * @module lib/formatar-resposta
 * @description Converte o markdown simples das respostas do assistente em HTML.
 * Escapa TUDO antes de formatar: o texto vem de uma LLM e nunca pode virar HTML
 * cru (`{@html}` sem isso abriria espaço para XSS).
 */

const ESCAPES: Record<string, string> = {
	'&': '&amp;',
	'<': '&lt;',
	'>': '&gt;',
	'"': '&quot;',
	"'": '&#39;'
};

const escapar = (texto: string) => texto.replace(/[&<>"']/g, (c) => ESCAPES[c]);

/** `**negrito**` e `` `código` `` dentro de uma linha já escapada. */
const emLinha = (linha: string) =>
	linha.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');

const ITEM = /^\s*(?:[-*•]|\d+[.)])\s+(.*)$/;

export function formatarResposta(texto: string): string {
	const blocos: string[] = [];
	// Lista aberta: tipo e itens acumulados até a primeira linha que não é item.
	let tagLista: 'ul' | 'ol' | null = null;
	let itens: string[] = [];
	const fecharLista = () => {
		if (tagLista) {
			blocos.push(`<${tagLista}>${itens.map((i) => `<li>${i}</li>`).join('')}</${tagLista}>`);
		}
		tagLista = null;
		itens = [];
	};

	for (const linha of escapar(texto.trim()).split('\n')) {
		const item = linha.match(ITEM);
		if (item) {
			const tag = /^\s*\d/.test(linha) ? 'ol' : 'ul';
			if (tagLista !== tag) fecharLista();
			tagLista = tag;
			itens.push(emLinha(item[1]));
		} else {
			fecharLista();
			if (linha.trim()) blocos.push(`<p>${emLinha(linha.replace(/^#+\s*/, ''))}</p>`);
		}
	}
	fecharLista();
	return blocos.join('');
}

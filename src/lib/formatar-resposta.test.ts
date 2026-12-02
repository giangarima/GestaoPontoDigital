import { describe, expect, it } from 'vitest';
import { formatarResposta } from './formatar-resposta';

describe('formatarResposta', () => {
	it('escapa HTML vindo da LLM', () => {
		const html = formatarResposta('<script>alert(1)</script> **<img src=x onerror=y>**');
		expect(html).not.toContain('<script>');
		expect(html).not.toContain('<img');
		expect(html).toContain('&lt;script&gt;');
	});

	it('converte negrito e parágrafos', () => {
		expect(formatarResposta('Vá em **Ajustes**.\n\nDepois salve.')).toBe(
			'<p>Vá em <strong>Ajustes</strong>.</p><p>Depois salve.</p>'
		);
	});

	it('agrupa listas numeradas e com marcador', () => {
		expect(formatarResposta('1. Abra\n2. Salve\n- dica')).toBe(
			'<ol><li>Abra</li><li>Salve</li></ol><ul><li>dica</li></ul>'
		);
	});
});

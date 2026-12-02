<!--
  @component AssistenteChat
  @description Botão flutuante + painel do assistente de RH (só admin). Fica no
  AppShell, que não desmonta ao navegar: a conversa continua de uma tela para outra.
-->
<script lang="ts">
	import { tick } from 'svelte';
	import Icon from '@/components/ui/Icon.svelte';
	import { formatarResposta } from '@/lib/formatar-resposta';
	import { assistenteService, mensagemDeErro } from '@/services/assistente.service';

	/** Mesmo limite do servidor (`LIMITE_PERGUNTA` em lib/server/assistente.ts). */
	const LIMITE = 1000;

	const SUGESTOES = [
		'O funcionário esqueceu de bater a saída. Como lanço?',
		'O colaborador bateu o ponto duas vezes. O que faço?',
		'Como cadastro uma escala 12x36?',
		'O fiscal pediu os arquivos. O que entrego?'
	];

	type Mensagem =
		| { de: 'eu'; texto: string }
		| { de: 'assistente'; texto: string; semBase: boolean }
		| { de: 'erro'; texto: string };

	let aberto = $state(false);
	let mensagens = $state<Mensagem[]>([]);
	let texto = $state('');
	let aguardando = $state(false);
	let conversa = crypto.randomUUID();

	let campo = $state<HTMLTextAreaElement>();
	let lista = $state<HTMLDivElement>();

	async function rolarParaFim(): Promise<void> {
		await tick();
		lista?.scrollTo({ top: lista.scrollHeight, behavior: 'smooth' });
	}

	async function abrir(): Promise<void> {
		aberto = true;
		await tick();
		campo?.focus();
	}

	function novaConversa(): void {
		mensagens = [];
		conversa = crypto.randomUUID(); // o assistente começa sem histórico
		campo?.focus();
	}

	async function enviar(pergunta = texto): Promise<void> {
		const limpa = pergunta.trim();
		if (!limpa || aguardando || limpa.length > LIMITE) return;
		mensagens.push({ de: 'eu', texto: limpa });
		texto = '';
		aguardando = true;
		rolarParaFim();
		try {
			const r = await assistenteService.perguntar(limpa, conversa);
			mensagens.push({ de: 'assistente', texto: r.resposta, semBase: r.semBase });
		} catch (e) {
			mensagens.push({ de: 'erro', texto: mensagemDeErro(e) });
		} finally {
			aguardando = false;
			await rolarParaFim();
			campo?.focus();
		}
	}

	function aoTeclar(e: KeyboardEvent): void {
		if (e.key === 'Enter' && !e.shiftKey) {
			e.preventDefault();
			enviar();
		}
	}

	function aoTeclarJanela(e: KeyboardEvent): void {
		if (aberto && e.key === 'Escape') aberto = false;
	}
</script>

<svelte:window onkeydown={aoTeclarJanela} />

{#if !aberto}
	<button
		class="fab"
		onclick={abrir}
		aria-label="Abrir o assistente de RH"
		title="Assistente de RH"
	>
		<Icon name="chat" size={22} />
	</button>
{:else}
	<section class="painel" aria-label="Assistente de RH">
		<header class="painel__topo">
			<div>
				<h2 class="painel__titulo">Assistente de RH</h2>
				<p class="painel__sub">Dúvidas sobre o OnTime e o ponto</p>
			</div>
			<div class="painel__acoes">
				{#if mensagens.length}
					<button class="painel__nova" onclick={novaConversa} disabled={aguardando}>
						Nova conversa
					</button>
				{/if}
				<button class="painel__fechar" onclick={() => (aberto = false)} aria-label="Fechar">
					<Icon name="x" size={18} />
				</button>
			</div>
		</header>

		<div class="painel__mensagens" bind:this={lista} aria-live="polite">
			{#if !mensagens.length}
				<p class="boas-vindas">
					Pergunte como fazer algo no OnTime: lançar batida esquecida, cadastrar escala, gerar
					arquivos para a fiscalização…
				</p>
				<div class="sugestoes">
					{#each SUGESTOES as s (s)}
						<button class="sugestao" onclick={() => enviar(s)}>{s}</button>
					{/each}
				</div>
			{/if}

			{#each mensagens as m, i (i)}
				{#if m.de === 'eu'}
					<div class="msg msg--eu">{m.texto}</div>
				{:else if m.de === 'assistente'}
					<div class="msg msg--assistente">
						<!-- formatarResposta escapa o texto antes de formatar -->
						<!-- eslint-disable-next-line svelte/no-at-html-tags -->
						{@html formatarResposta(m.texto)}
						{#if m.semBase}
							<p class="msg__nota">
								Isto não está na base do assistente. Procure o suporte do OnTime ou o jurídico.
							</p>
						{/if}
					</div>
				{:else}
					<div class="msg msg--erro">{m.texto}</div>
				{/if}
			{/each}

			{#if aguardando}
				<div class="msg msg--assistente msg--pensando">Pensando…</div>
			{/if}
		</div>

		<form
			class="painel__form"
			onsubmit={(e) => {
				e.preventDefault();
				enviar();
			}}
		>
			<textarea
				bind:this={campo}
				bind:value={texto}
				onkeydown={aoTeclar}
				maxlength={LIMITE}
				rows="2"
				placeholder="Escreva a sua dúvida…"
				aria-label="Sua pergunta"
			></textarea>
			<div class="painel__rodape">
				<span class="contador" class:contador--cheio={texto.length >= LIMITE}>
					{texto.length}/{LIMITE}
				</span>
				<button class="enviar" type="submit" disabled={aguardando || !texto.trim()}>Enviar</button>
			</div>
		</form>
	</section>
{/if}

<style>
	.fab {
		position: fixed;
		right: 1.5rem;
		bottom: 1.5rem;
		width: 52px;
		height: 52px;
		border-radius: var(--radius-pill);
		border: none;
		background: var(--color-primary);
		color: var(--color-on-primary);
		box-shadow: var(--shadow-primary);
		display: inline-flex;
		align-items: center;
		justify-content: center;
		cursor: pointer;
		z-index: 150;
		transition: background 0.15s;
	}

	.fab:hover {
		background: var(--color-primary-hover);
	}

	.painel {
		position: fixed;
		right: 1.5rem;
		bottom: 1.5rem;
		width: min(380px, calc(100vw - 3rem));
		height: min(600px, calc(100vh - 3rem));
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-lg);
		box-shadow: var(--shadow-elev);
		display: flex;
		flex-direction: column;
		z-index: 200;
		overflow: hidden;
	}

	.painel__topo {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 0.5rem;
		padding: 0.875rem 1rem;
		border-bottom: 1px solid var(--color-border-soft);
	}

	.painel__titulo {
		margin: 0;
		font-size: 1rem;
		font-weight: 700;
		color: var(--color-text);
	}

	.painel__sub {
		margin: 0.125rem 0 0;
		font-size: 0.75rem;
		color: var(--color-text-subtle);
	}

	.painel__acoes {
		display: flex;
		align-items: center;
		gap: 0.25rem;
	}

	.painel__nova,
	.painel__fechar {
		background: none;
		border: none;
		cursor: pointer;
		font-family: inherit;
		color: var(--color-text-muted);
		border-radius: var(--radius-sm);
		padding: 0.375rem 0.5rem;
	}

	.painel__nova {
		font-size: 0.75rem;
		font-weight: 600;
	}

	.painel__fechar {
		display: inline-flex;
	}

	.painel__nova:hover:not(:disabled),
	.painel__fechar:hover {
		background: var(--color-hover);
		color: var(--color-text);
	}

	.painel__mensagens {
		flex: 1;
		overflow-y: auto;
		padding: 1rem;
		display: flex;
		flex-direction: column;
		gap: 0.75rem;
	}

	.boas-vindas {
		margin: 0;
		font-size: 0.875rem;
		color: var(--color-text-muted);
	}

	.sugestoes {
		display: flex;
		flex-direction: column;
		gap: 0.5rem;
	}

	.sugestao {
		text-align: left;
		background: var(--color-primary-soft);
		color: var(--color-primary-soft-fg);
		border: none;
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.75rem;
		font-family: inherit;
		font-size: 0.8125rem;
		cursor: pointer;
	}

	.sugestao:hover {
		filter: brightness(0.97);
	}

	.msg {
		max-width: 88%;
		padding: 0.625rem 0.875rem;
		border-radius: var(--radius-md);
		font-size: 0.875rem;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.msg--eu {
		align-self: flex-end;
		background: var(--color-primary);
		color: var(--color-on-primary);
		white-space: pre-wrap;
	}

	.msg--assistente {
		align-self: flex-start;
		background: var(--color-surface-muted);
		color: var(--color-text);
		border: 1px solid var(--color-border-soft);
	}

	.msg--assistente :global(p) {
		margin: 0 0 0.5rem;
	}

	.msg--assistente :global(ul),
	.msg--assistente :global(ol) {
		margin: 0 0 0.5rem;
		padding-left: 1.25rem;
	}

	.msg--assistente :global(:last-child) {
		margin-bottom: 0;
	}

	.msg--pensando {
		color: var(--color-text-subtle);
		font-style: italic;
	}

	.msg--erro {
		align-self: flex-start;
		background: var(--color-danger-bg);
		color: var(--color-danger-strong);
		border: 1px solid var(--color-danger-border);
	}

	.msg__nota {
		margin: 0.5rem 0 0;
		padding: 0.375rem 0.5rem;
		font-size: 0.75rem;
		background: var(--color-warning-bg);
		color: var(--color-warning-strong);
		border-radius: var(--radius-sm);
	}

	.painel__form {
		border-top: 1px solid var(--color-border-soft);
		padding: 0.75rem 1rem;
	}

	textarea {
		width: 100%;
		box-sizing: border-box;
		resize: none;
		font-family: inherit;
		font-size: 0.875rem;
		color: var(--color-text);
		background: var(--color-surface);
		border: 1px solid var(--color-border);
		border-radius: var(--radius-sm);
		padding: 0.5rem 0.625rem;
	}

	textarea:focus {
		outline: none;
		border-color: var(--color-primary);
		box-shadow: 0 0 0 3px var(--color-primary-ring);
	}

	.painel__rodape {
		display: flex;
		align-items: center;
		justify-content: space-between;
		margin-top: 0.5rem;
	}

	.contador {
		font-size: 0.7rem;
		color: var(--color-text-subtle);
	}

	.contador--cheio {
		color: var(--color-danger);
	}

	.enviar {
		background: var(--color-primary);
		color: var(--color-on-primary);
		border: none;
		border-radius: var(--radius-sm);
		padding: 0.4rem 1rem;
		font-family: inherit;
		font-size: 0.8125rem;
		font-weight: 600;
		cursor: pointer;
	}

	.enviar:hover:not(:disabled) {
		background: var(--color-primary-hover);
	}

	.enviar:disabled,
	.painel__nova:disabled {
		opacity: 0.5;
		cursor: not-allowed;
	}

	/* Mobile: o botão sobe acima do bottom-nav; o painel ocupa a tela toda. */
	@media (max-width: 639px) {
		.fab {
			right: 1rem;
			bottom: 5rem;
		}

		.painel {
			inset: 0;
			width: auto;
			height: auto;
			border: none;
			border-radius: 0;
		}
	}
</style>

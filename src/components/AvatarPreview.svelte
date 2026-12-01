<script lang="ts">
	import { onMount } from 'svelte';
	import { animationFor, composeAvatar, drawFrame, drawSheet } from '../avatar/compose';
	import { categoryLabel, directionLabel, optionLabel } from '../avatar/labels';
	import type { AvatarConfig, AvatarManifest, AvatarPalette } from '../avatar/types';
	import { defaultConfig, randomConfig, validateConfig, validateManifest, validatePalette } from '../avatar/validate';
	import { publicUrl } from '../lib/publicUrl';

	const enlargedScale = 6;
	const sheetScale = 2;

	let manifest = $state<AvatarManifest | null>(null);
	let palette = $state<AvatarPalette | null>(null);
	let config = $state<AvatarConfig | null>(null);
	let direction = $state('down');
	let motion = $state<'idle' | 'walk'>('idle');
	let status = $state('Carregando o avatar…');
	let composed = $state<HTMLCanvasElement | null>(null);
	let nativeCanvas = $state<HTMLCanvasElement | null>(null);
	let largeCanvas = $state<HTMLCanvasElement | null>(null);
	let sheetCanvas = $state<HTMLCanvasElement | null>(null);

	function assetUrl(relativePath: string): string {
		const manifestUrl = new URL(publicUrl('avatars/manifest.json'), window.location.href);
		return new URL(relativePath, manifestUrl).href;
	}

	function categoryIds(source: AvatarManifest): string[] {
		const ids = Object.keys(source.defaultAvatar);

		for (const id of Object.keys(source.categories)) {
			if (!ids.includes(id)) {
				ids.push(id);
			}
		}

		return ids;
	}

	function controlDisabled(source: AvatarManifest, current: AvatarConfig, categoryId: string): boolean {
		if (categoryId === 'hairColor') {
			const hair = source.categories.hair?.options.find((option) => option.id === current.hair);
			return !hair?.assets || Object.keys(hair.assets).length === 0;
		}

		if (categoryId === 'bottom' || categoryId === 'bottomColor') {
			return source.compositionRules.hidesBottom.includes(current.top);
		}

		return false;
	}

	onMount(() => {
		let cancelled = false;

		async function start(): Promise<void> {
			const manifestUrl = publicUrl('avatars/manifest.json');
			const manifestResponse = await fetch(manifestUrl);

			if (!manifestResponse.ok) {
				throw new Error(`Manifest request failed with ${manifestResponse.status}.`);
			}

			const nextManifest = validateManifest(await manifestResponse.json());
			const paletteUrl = new URL(
				nextManifest.paletteFile ?? 'palette.json',
				new URL(manifestUrl, window.location.href),
			);
			const paletteResponse = await fetch(paletteUrl);

			if (!paletteResponse.ok) {
				throw new Error(`Palette request failed with ${paletteResponse.status}.`);
			}

			const nextPalette = validatePalette(await paletteResponse.json());
			const nextConfig = defaultConfig(nextManifest);
			validateConfig(nextManifest, nextPalette, nextConfig);

			if (cancelled) {
				return;
			}

			manifest = nextManifest;
			palette = nextPalette;
			direction = nextManifest.directionOrder[0] ?? 'down';
			config = nextConfig;
			status = '';
		}

		start().catch((error: unknown) => {
			console.error(error);
			if (!cancelled) {
				status = 'Não foi possível carregar o avatar.';
			}
		});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		if (!manifest || !palette || !config) {
			return;
		}

		const currentManifest = manifest;
		const currentPalette = palette;
		const currentConfig = config;
		let cancelled = false;

		composeAvatar(currentManifest, currentPalette, currentConfig, assetUrl)
			.then((sheet) => {
				if (!cancelled) {
					composed = sheet;
				}
			})
			.catch((error: unknown) => {
				console.error(error);
				if (!cancelled) {
					status = 'Não foi possível compor o avatar.';
				}
			});

		return () => {
			cancelled = true;
		};
	});

	$effect(() => {
		if (!manifest || !composed || !nativeCanvas || !largeCanvas) {
			return;
		}

		const frames = animationFor(manifest, direction, motion).frames;
		const sheet = composed;
		const currentManifest = manifest;
		let index = 0;

		const paint = (): void => {
			const frame = frames[index] ?? frames[0];
			drawFrame(nativeCanvas, sheet, currentManifest, frame);
			drawFrame(largeCanvas, sheet, currentManifest, frame);
		};

		paint();

		if (motion === 'idle' || frames.length < 2) {
			return;
		}

		const frameRate = animationFor(currentManifest, direction, motion).frameRate;
		const timer = window.setInterval(() => {
			index = (index + 1) % frames.length;
			paint();
		}, 1000 / frameRate);

		return () => {
			window.clearInterval(timer);
		};
	});

	$effect(() => {
		if (!composed || !sheetCanvas) {
			return;
		}

		drawSheet(sheetCanvas, composed);
	});

	function choose(categoryId: string, value: string): void {
		if (!config) {
			return;
		}

		config = { ...config, [categoryId]: value };
	}

	function restore(): void {
		if (!manifest) {
			return;
		}

		config = defaultConfig(manifest);
	}

	function randomize(): void {
		if (!manifest) {
			return;
		}

		config = randomConfig(manifest);
	}
</script>

<main class="bench">
	<header>
		<p class="wordmark">beta kit</p>
		<h1>prévia técnica do avatar</h1>
	</header>

	{#if status}
		<p class="status">{status}</p>
	{/if}

	{#if manifest && config}
		<form class="fields">
			{#each categoryIds(manifest) as categoryId (categoryId)}
				{@const category = manifest.categories[categoryId]}
				<label>
					<span>{categoryLabel(categoryId, category.label)}</span>
					<select
						value={config[categoryId]}
						disabled={controlDisabled(manifest, config, categoryId)}
						onchange={(event) => choose(categoryId, event.currentTarget.value)}
					>
						{#each category.options as option (option.id)}
							<option value={option.id}>{optionLabel(option.id, option.label)}</option>
						{/each}
					</select>
				</label>
			{/each}

			<label>
				<span>Direção</span>
				<select bind:value={direction}>
					{#each manifest.directionOrder as id (id)}
						<option value={id}>{directionLabel(id)}</option>
					{/each}
				</select>
			</label>

			<label>
				<span>Animação</span>
				<select bind:value={motion}>
					<option value="idle">Parado</option>
					<option value="walk">Caminhando</option>
				</select>
			</label>
		</form>

		<div class="actions">
			<button type="button" onclick={restore}>Restaurar avatar padrão</button>
			<button type="button" onclick={randomize}>Aleatorizar avatar</button>
		</div>

		<div class="views">
			<figure>
				<div class="stage">
					<canvas
						bind:this={nativeCanvas}
						class="pixels"
						style:width="{manifest.frameWidth}px"
						style:height="{manifest.frameHeight}px"
						aria-label="Avatar em resolução nativa"
					></canvas>
				</div>
				<figcaption>Resolução nativa</figcaption>
			</figure>

			<figure>
				<div class="stage">
					<canvas
						bind:this={largeCanvas}
						class="pixels"
						style:width="{manifest.frameWidth * enlargedScale}px"
						style:height="{manifest.frameHeight * enlargedScale}px"
						aria-label="Avatar ampliado"
					></canvas>
				</div>
				<figcaption>Ampliado {enlargedScale}×</figcaption>
			</figure>

			<figure class="sheet-figure">
				<div class="stage sheet-stage">
					<canvas
						bind:this={sheetCanvas}
						class="pixels"
						style:width="{manifest.sheetWidth * sheetScale}px"
						style:height="{manifest.sheetHeight * sheetScale}px"
						aria-label="Spritesheet completo"
					></canvas>
				</div>
				<figcaption>
					Spritesheet {manifest.sheetWidth} × {manifest.sheetHeight} px, escala {sheetScale}×
				</figcaption>
			</figure>
		</div>
	{/if}
</main>

<style>
	.bench {
		box-sizing: border-box;
		max-width: 960px;
		margin: 0 auto;
		padding: var(--space-6);
		color: var(--color-fg-strong);
		font-family: var(--font-body);
	}

	.wordmark {
		display: inline-block;
		margin: 0 0 var(--space-4);
		padding: var(--space-2) var(--space-4);
		background: var(--color-bg-highlight);
		color: var(--color-fg-on-highlight);
		border: var(--stroke-button) solid var(--color-border);
		border-radius: var(--radius-none);
		box-shadow: var(--shadow-hard-sm);
		font-family: var(--font-wordmark);
		font-size: var(--text-heading-sm);
		font-weight: var(--weight-bold);
		line-height: var(--leading-none);
	}

	h1 {
		margin: 0 0 var(--space-5);
		font-family: var(--font-display);
		font-size: var(--text-heading-lg);
		font-weight: var(--weight-regular);
		line-height: var(--leading-tight);
	}

	.status {
		margin: 0 0 var(--space-4);
		font-size: var(--text-body-md);
	}

	.fields {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(11rem, 1fr));
		gap: var(--space-3);
		margin: 0;
	}

	label {
		display: flex;
		flex-direction: column;
		gap: var(--space-1);
		min-width: 0;
	}

	label span {
		font-family: var(--font-label);
		font-size: var(--text-body-sm);
		letter-spacing: var(--tracking-label);
		text-transform: uppercase;
	}

	select {
		box-sizing: border-box;
		width: 100%;
		min-height: var(--space-8);
		padding: 0 var(--space-2);
		background: var(--color-white);
		color: var(--color-fg-strong);
		border: var(--stroke-1) solid var(--color-border);
		border-radius: var(--radius-none);
		font-family: var(--font-body);
		font-size: var(--text-body-md);
	}

	select:disabled {
		opacity: 0.4;
	}

	select:focus-visible,
	button:focus-visible {
		outline: var(--stroke-2) solid var(--color-border);
		outline-offset: var(--space-2);
	}

	.actions {
		display: flex;
		flex-wrap: wrap;
		gap: var(--space-3);
		margin-top: var(--space-5);
	}

	button {
		padding: var(--space-3) var(--space-4);
		background: var(--color-bg-highlight);
		color: var(--color-fg-on-highlight);
		border: var(--stroke-button) solid var(--color-border);
		border-radius: var(--radius-none);
		box-shadow: var(--shadow-hard-sm);
		font-family: var(--font-subheading);
		font-size: var(--text-body-md);
		font-weight: var(--weight-bold);
		line-height: var(--leading-none);
		cursor: pointer;
	}

	button:hover {
		transform: translateY(var(--motion-hover-offset));
		box-shadow: var(--shadow-hard);
	}

	button:active {
		transform: translate(var(--motion-press-offset), var(--motion-press-offset));
		box-shadow: none;
	}

	.views {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-start;
		gap: var(--space-5);
		margin-top: var(--space-6);
	}

	figure {
		margin: 0;
	}

	.stage {
		display: inline-block;
		padding: var(--space-3);
		background-color: var(--color-white);
		background-image:
			linear-gradient(45deg, var(--color-paper) 25%, transparent 25%),
			linear-gradient(-45deg, var(--color-paper) 25%, transparent 25%),
			linear-gradient(45deg, transparent 75%, var(--color-paper) 75%),
			linear-gradient(-45deg, transparent 75%, var(--color-paper) 75%);
		background-size: 16px 16px;
		background-position: 0 0, 0 8px, 8px -8px, -8px 0;
		border: var(--stroke-1) solid var(--color-border);
	}

	.sheet-stage {
		overflow: auto;
		max-width: 100%;
	}

	.pixels {
		display: block;
		image-rendering: pixelated;
		image-rendering: crisp-edges;
	}

	figcaption {
		margin-top: var(--space-2);
		color: var(--color-fg);
		font-size: var(--text-body-sm);
	}

	@media (prefers-reduced-motion: reduce) {
		button {
			transition: none;
		}

		button:hover,
		button:active {
			transform: none;
		}
	}
</style>

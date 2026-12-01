<script lang="ts">
	import { onMount } from 'svelte';
	import { publicUrl } from '../lib/publicUrl';
	import { createMakerspaceGame } from '../map/createMakerspaceGame';
	import type { MapManifest } from '../map/createMakerspaceGame';

	let host: HTMLDivElement | undefined = $state();
	let status = $state('Carregando o mapa…');

	function resolveManifest(manifestUrl: string, manifest: MapManifest): MapManifest {
		const base = new URL(manifestUrl, window.location.href);

		return {
			...manifest,
			mapUrl: new URL(manifest.mapUrl, base).href,
			tilesets: manifest.tilesets.map((tileset) => ({
				...tileset,
				imageUrl: new URL(tileset.imageUrl, base).href,
			})),
		};
	}

	onMount(() => {
		let game: ReturnType<typeof createMakerspaceGame> | undefined;
		let cancelled = false;

		async function start(): Promise<void> {
			const manifestUrl = publicUrl('maps/manifest.json');
			const response = await fetch(manifestUrl);

			if (!response.ok) {
				throw new Error(`Manifest request failed with ${response.status}.`);
			}

			const manifest = resolveManifest(manifestUrl, (await response.json()) as MapManifest);

			if (cancelled || !host) {
				return;
			}

			game = createMakerspaceGame(host, manifest, {
				onReady: () => {
					status = '';
				},
				onError: (detail) => {
					console.error(detail);
					status = 'Não foi possível carregar o mapa.';
				},
			});
		}

		start().catch((error: unknown) => {
			console.error(error);
			if (!cancelled) {
				status = 'Não foi possível carregar o mapa.';
			}
		});

		return () => {
			cancelled = true;
			game?.destroy(true);
		};
	});
</script>

<div class="preview" bind:this={host}></div>
{#if status}
	<p class="status">{status}</p>
{/if}

<style>
	.preview {
		position: fixed;
		inset: 0;
		background: var(--color-bg-brand);
	}

	.preview :global(canvas) {
		image-rendering: pixelated;
		image-rendering: crisp-edges;
	}

	.status {
		position: fixed;
		z-index: 1;
		margin: var(--space-4);
		color: var(--color-fg-on-brand);
		background: var(--color-bg-brand);
		font-family: var(--font-body);
		font-size: var(--text-body-md);
		line-height: var(--leading-body);
	}

	:global(html),
	:global(body) {
		margin: 0;
		height: 100%;
		overflow: hidden;
		background: var(--color-bg-brand);
	}
</style>

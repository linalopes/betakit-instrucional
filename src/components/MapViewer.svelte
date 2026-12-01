<script lang="ts">
	import { onMount } from 'svelte';
	import { loadParticipantAvatar } from '../avatar/participant';
	import { publicUrl } from '../lib/publicUrl';
	import OrientationNotice from './OrientationNotice.svelte';
	import { createMakerspaceGame } from '../map/createMakerspaceGame';
	import type { MakerspaceSession } from '../map/createMakerspaceGame';
	import type { MapManifest } from '../map/createMakerspaceGame';

	let host: HTMLDivElement | undefined = $state();
	let status = $state('Carregando o mapa…');
	let ready = $state(false);
	let canZoomIn = $state(false);
	let canZoomOut = $state(false);
	let portrait = $state(
		typeof window !== 'undefined' && window.matchMedia('(orientation: portrait)').matches,
	);
	let session: MakerspaceSession | undefined;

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
		const orientation = window.matchMedia('(orientation: portrait)');
		const syncOrientation = (): void => {
			portrait = orientation.matches;
		};
		syncOrientation();
		orientation.addEventListener('change', syncOrientation);

		let cancelled = false;

		async function start(): Promise<void> {
			const manifestUrl = publicUrl('maps/manifest.json');
			const [mapResult, avatarResult] = await Promise.allSettled([
				fetch(manifestUrl).then(async (response) => {
					if (!response.ok) {
						throw new Error(`Manifest request failed with ${response.status}.`);
					}

					return resolveManifest(manifestUrl, (await response.json()) as MapManifest);
				}),
				loadParticipantAvatar(),
			]);

			if (cancelled || !host) {
				return;
			}

			if (avatarResult.status === 'rejected') {
				throw new Error('avatar');
			}

			if (mapResult.status === 'rejected') {
				throw mapResult.reason;
			}

			session = createMakerspaceGame(host, mapResult.value, avatarResult.value, {
				onReady: () => {
					status = '';
					ready = true;
				},
				onError: (detail) => {
					console.error(detail);
					status = 'Não foi possível carregar o mapa.';
					ready = false;
				},
				onCameraChange: (availability) => {
					canZoomIn = availability.canZoomIn;
					canZoomOut = availability.canZoomOut;
				},
			});
		}

		start().catch((error: unknown) => {
			console.error(error);
			if (!cancelled) {
				status =
					error instanceof Error && error.message === 'avatar'
						? 'Não foi possível carregar o avatar.'
						: 'Não foi possível carregar o mapa.';
			}
		});

		return () => {
			orientation.removeEventListener('change', syncOrientation);
			cancelled = true;
			ready = false;
			session?.destroy();
			session = undefined;
		};
	});

	function zoomIn(): void {
		session?.zoomIn();
	}

	function zoomOut(): void {
		session?.zoomOut();
	}

	function fitMap(): void {
		session?.fitMap();
	}
</script>

<div class="stage" inert={portrait}>
	<div class="preview" bind:this={host}></div>
	{#if status}
		<p class="status">{status}</p>
	{/if}
	<div class="controls">
		<button type="button" aria-label="Aproximar" disabled={!ready || !canZoomIn} onclick={zoomIn}>+</button>
		<button type="button" aria-label="Afastar" disabled={!ready || !canZoomOut} onclick={zoomOut}>−</button>
		<button type="button" aria-label="Enquadrar mapa" disabled={!ready} onclick={fitMap}>
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<path d="M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5" />
			</svg>
		</button>
	</div>
</div>
<OrientationNotice />

<style>
	.preview {
		position: fixed;
		inset: 0;
		background: var(--color-bg-brand);
		touch-action: none;
		overscroll-behavior: none;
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

	.controls {
		position: fixed;
		z-index: 2;
		right: max(var(--space-4), env(safe-area-inset-right));
		bottom: max(var(--space-4), env(safe-area-inset-bottom));
		display: flex;
		gap: var(--space-2);
		touch-action: manipulation;
	}

	.controls button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: var(--space-8);
		height: var(--space-8);
		padding: 0;
		background: var(--color-bg-highlight);
		color: var(--color-fg-on-highlight);
		border: var(--stroke-button) solid var(--color-border);
		border-radius: var(--radius-none);
		box-shadow: var(--shadow-hard-sm);
		font-family: var(--font-subheading);
		font-size: var(--text-heading-sm);
		font-weight: var(--weight-bold);
		line-height: var(--leading-none);
		cursor: pointer;
		user-select: none;
		transition:
			transform var(--motion-duration-fast) var(--motion-ease),
			box-shadow var(--motion-duration-fast) var(--motion-ease);
	}

	.controls button svg {
		width: var(--space-5);
		height: var(--space-5);
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: square;
		stroke-linejoin: miter;
	}

	.controls button:hover:not(:disabled) {
		transform: translateY(var(--motion-hover-offset));
		box-shadow: var(--shadow-hard);
	}

	.controls button:active:not(:disabled) {
		transform: translate(var(--motion-press-offset), var(--motion-press-offset));
		box-shadow: none;
	}

	.controls button:focus-visible {
		outline: var(--stroke-2) solid var(--color-border);
		outline-offset: var(--space-2);
	}

	.controls button:disabled {
		opacity: 0.4;
		box-shadow: none;
		cursor: default;
	}

	@media (orientation: portrait) {
		.stage {
			pointer-events: none;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.controls button {
			transition: none;
		}

		.controls button:hover:not(:disabled),
		.controls button:active:not(:disabled) {
			transform: none;
		}
	}
</style>

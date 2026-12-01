<script lang="ts">
	import { onMount } from 'svelte';
	import { loadParticipantAvatar } from '../avatar/participant';
	import { publicUrl } from '../lib/publicUrl';
	import OrientationNotice from './OrientationNotice.svelte';
	import { createMakerspaceGame } from '../map/createMakerspaceGame';
	import type { MakerspaceSession } from '../map/createMakerspaceGame';
	import type { MapManifest } from '../map/createMakerspaceGame';
	import { COVER_FADE_MS } from '../map/spatialNavigation';

	let host: HTMLDivElement | undefined = $state();
	let status = $state('Carregando o mapa…');
	let ready = $state(false);
	let canZoomIn = $state(false);
	let canZoomOut = $state(false);
	let roomTitle = $state('');
	let covered = $state(false);
	let walkHint = $state(true);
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

	function interactiveTarget(target: EventTarget | null): boolean {
		if (!(target instanceof HTMLElement) || target === document.body) {
			return false;
		}

		const tag = target.tagName;
		return (
			tag === 'BUTTON' ||
			tag === 'A' ||
			tag === 'INPUT' ||
			tag === 'SELECT' ||
			tag === 'TEXTAREA' ||
			target.isContentEditable
		);
	}

	function handoff(event?: MouseEvent): void {
		if (!event || event.detail === 0) {
			return;
		}

		host?.focus({ preventScroll: true });
	}

	function showOverview(event?: MouseEvent): void {
		session?.fitMap();
		handoff(event);
	}

	onMount(() => {
		const orientation = window.matchMedia('(orientation: portrait)');
		const syncOrientation = (): void => {
			portrait = orientation.matches;
		};
		syncOrientation();
		orientation.addEventListener('change', syncOrientation);
		const handoffFromMap = (): void => {
			host?.focus({ preventScroll: true });
		};
		host?.addEventListener('pointerdown', handoffFromMap);

		let cancelled = false;
		let coverTimer = 0;
		let coverLocked = false;

		const onEscape = (event: KeyboardEvent): void => {
			if (event.key !== 'Escape' || portrait || !ready) {
				return;
			}

			if (interactiveTarget(event.target) || interactiveTarget(document.activeElement)) {
				return;
			}

			showOverview();
		};

		window.addEventListener('keydown', onEscape);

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
				onSpatialChange: (view) => {
					roomTitle = view.mode === 'room' ? view.title : '';
				},
				onDestination: () => {
					walkHint = false;
				},
				onCover: (apply) => {
					if (cancelled || coverLocked) {
						return;
					}

					coverLocked = true;
					const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

					const finish = (): void => {
						coverLocked = false;
						covered = false;
					};

					if (reduced) {
						apply();
						finish();
						return;
					}

					covered = true;
					coverTimer = window.setTimeout(() => {
						if (!cancelled) {
							apply();
						}

						covered = false;
						coverTimer = window.setTimeout(finish, COVER_FADE_MS);
					}, COVER_FADE_MS);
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
			host?.removeEventListener('pointerdown', handoffFromMap);
			window.removeEventListener('keydown', onEscape);
			window.clearTimeout(coverTimer);
			cancelled = true;
			ready = false;
			covered = false;
			session?.destroy();
			session = undefined;
		};
	});

	function zoomIn(event: MouseEvent): void {
		session?.zoomIn();
		handoff(event);
	}

	function zoomOut(event: MouseEvent): void {
		session?.zoomOut();
		handoff(event);
	}

	function fitMap(event: MouseEvent): void {
		showOverview(event);
	}
</script>

<div class="stage" inert={portrait}>
	<div class="preview" bind:this={host} tabindex="-1"></div>
	<div class="cover" class:on={covered}></div>
	{#if roomTitle}
		<div class="room-bar">
			<button type="button" onclick={showOverview}>
				<svg viewBox="0 0 24 24" aria-hidden="true">
					<path d="M19 12H5M5 12l6-6M5 12l6 6" />
				</svg>
				mapa geral
			</button>
			<p class="room-title" aria-live="polite">{roomTitle}</p>
		</div>
	{/if}
	{#if status}
		<p class="status">{status}</p>
	{/if}
	{#if ready && walkHint && !portrait}
		<p class="hint">Toque no chão para caminhar.</p>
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

	.preview:focus {
		outline: none;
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

	.cover {
		position: fixed;
		z-index: 3;
		inset: 0;
		background: var(--color-bg-brand);
		opacity: 0;
		pointer-events: none;
		transition: opacity 150ms linear;
	}

	.cover.on {
		opacity: 1;
		pointer-events: auto;
	}

	.room-bar {
		position: fixed;
		z-index: 2;
		top: max(var(--space-4), env(safe-area-inset-top));
		left: max(var(--space-4), env(safe-area-inset-left));
		right: max(var(--space-4), env(safe-area-inset-right));
		display: flex;
		align-items: flex-start;
		gap: var(--space-3);
		pointer-events: none;
	}

	.room-title {
		min-width: 0;
		margin: 0;
		padding: var(--space-3) var(--space-4);
		overflow: hidden;
		color: var(--color-fg-on-highlight);
		background: var(--color-bg-highlight);
		border: var(--stroke-button) solid var(--color-border);
		border-radius: var(--radius-none);
		box-shadow: var(--shadow-hard-sm);
		font-family: var(--font-subheading);
		font-size: var(--text-body-md);
		font-weight: var(--weight-bold);
		line-height: var(--leading-none);
		white-space: nowrap;
		text-overflow: ellipsis;
		pointer-events: none;
	}

	.hint {
		position: fixed;
		z-index: 2;
		left: max(var(--space-4), env(safe-area-inset-left));
		bottom: max(var(--space-4), env(safe-area-inset-bottom));
		max-width: 16rem;
		margin: 0;
		padding: var(--space-2) var(--space-3);
		color: var(--color-fg-on-highlight);
		background: var(--color-bg-highlight);
		border: var(--stroke-button) solid var(--color-border);
		box-shadow: var(--shadow-hard-sm);
		font-family: var(--font-body);
		font-size: var(--text-body-sm);
		line-height: var(--leading-body);
		pointer-events: none;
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

	.room-bar button,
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

	.room-bar button {
		width: auto;
		height: var(--space-8);
		padding: 0 var(--space-4);
		gap: var(--space-2);
		font-size: var(--text-body-md);
		pointer-events: auto;
	}

	.room-bar button svg,
	.controls button svg {
		width: var(--space-5);
		height: var(--space-5);
		fill: none;
		stroke: currentColor;
		stroke-width: 2;
		stroke-linecap: square;
		stroke-linejoin: miter;
	}

	.room-bar button:hover:not(:disabled),
	.controls button:hover:not(:disabled) {
		transform: translateY(var(--motion-hover-offset));
		box-shadow: var(--shadow-hard);
	}

	.room-bar button:active:not(:disabled),
	.controls button:active:not(:disabled) {
		transform: translate(var(--motion-press-offset), var(--motion-press-offset));
		box-shadow: none;
	}

	.room-bar button:focus-visible,
	.controls button:focus-visible {
		outline: var(--stroke-2) solid var(--color-border);
		outline-offset: var(--space-2);
	}

	.room-bar button:disabled,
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
		.cover,
		.room-bar button,
		.controls button {
			transition: none;
		}

		.room-bar button:hover:not(:disabled),
		.room-bar button:active:not(:disabled),
		.controls button:hover:not(:disabled),
		.controls button:active:not(:disabled) {
			transform: none;
		}
	}
</style>

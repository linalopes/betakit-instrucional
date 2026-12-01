<section class="notice" aria-labelledby="orientation-title">
	<div class="stack">
		<p class="wordmark">beta kit</p>
		<svg class="mark" viewBox="0 0 120 120" aria-hidden="true">
			<g
				class="arrow"
				fill="none"
				stroke="var(--color-white)"
				stroke-width="4"
				stroke-linecap="square"
				stroke-linejoin="miter"
			>
				<path d="M24 32H96V76" />
				<path d="M84 64H108V88H84" />
			</g>
			<g class="phone">
				<rect
					x="46"
					y="28"
					width="28"
					height="64"
					fill="var(--color-yellow)"
					stroke="var(--color-ink)"
					stroke-width="3"
				/>
				<rect
					x="52"
					y="36"
					width="16"
					height="40"
					fill="var(--color-bg-brand)"
					stroke="var(--color-ink)"
					stroke-width="2"
				/>
				<rect x="56" y="82" width="8" height="3" fill="var(--color-ink)" />
			</g>
		</svg>
		<h1 id="orientation-title">gire seu dispositivo</h1>
		<p class="support">O makerspace foi pensado para ser explorado na horizontal.</p>
	</div>
</section>

<style>
	.notice {
		display: none;
		position: fixed;
		z-index: 4;
		inset: 0;
		box-sizing: border-box;
		padding:
			max(var(--space-6), env(safe-area-inset-top))
			max(var(--space-5), env(safe-area-inset-right))
			max(var(--space-6), env(safe-area-inset-bottom))
			max(var(--space-5), env(safe-area-inset-left));
		background: var(--color-bg-brand);
		color: var(--color-fg-on-brand);
	}

	.stack {
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		justify-content: center;
		gap: var(--space-5);
		width: min(100%, 28rem);
		margin: auto;
	}

	.wordmark {
		margin: 0;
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

	.mark {
		width: var(--space-16);
		height: var(--space-16);
	}

	.phone {
		transform-box: fill-box;
		transform-origin: center;
		animation: turn 3.2s var(--motion-ease) infinite;
	}

	h1 {
		margin: 0;
		max-width: 12em;
		color: var(--color-fg-on-brand);
		font-family: var(--font-display);
		font-size: var(--text-heading-lg);
		font-weight: var(--weight-regular);
		line-height: var(--leading-tight);
		text-wrap: balance;
	}

	.support {
		margin: 0;
		max-width: 24em;
		color: var(--color-fg-on-brand);
		font-family: var(--font-body);
		font-size: var(--text-body-lg);
		font-weight: var(--weight-regular);
		line-height: var(--leading-body);
		text-wrap: balance;
	}

	@media (orientation: portrait) {
		.notice {
			display: flex;
		}
	}

	@media (max-height: 640px) {
		.stack {
			gap: var(--space-4);
		}

		.mark {
			width: var(--space-12);
			height: var(--space-12);
		}

		h1 {
			font-size: var(--text-heading-md);
		}

		.support {
			font-size: var(--text-body-md);
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.phone {
			animation: none;
			transform: rotate(90deg);
		}
	}

	@keyframes turn {
		0%,
		18% {
			transform: rotate(0deg);
		}

		48%,
		72% {
			transform: rotate(90deg);
		}

		100% {
			transform: rotate(0deg);
		}
	}
</style>

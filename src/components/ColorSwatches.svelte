<script lang="ts">
	interface SwatchOption {
		id: string;
		label: string;
		color: string;
	}

	interface Props {
		name: string;
		options: SwatchOption[];
		value: string;
		label?: string;
		labelId?: string;
		onSelect: (id: string) => void;
	}

	let { name, options, value, label, labelId, onSelect }: Props = $props();
</script>

<div
	class="swatches"
	role="radiogroup"
	aria-label={labelId ? undefined : label}
	aria-labelledby={labelId}
>
	{#each options as option (option.id)}
		<label class="hit">
			<input
				type="radio"
				{name}
				value={option.id}
				checked={value === option.id}
				aria-label={option.label}
				onchange={() => onSelect(option.id)}
			/>
			<span class="dot" style:background={option.color}></span>
		</label>
	{/each}
</div>

<style>
	.swatches {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
	}

	.hit {
		position: relative;
		display: grid;
		place-items: center;
		width: 44px;
		height: 44px;
		cursor: pointer;
	}

	input {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip: rect(0, 0, 0, 0);
		white-space: nowrap;
		border: 0;
	}

	.dot {
		width: 28px;
		height: 28px;
		box-sizing: border-box;
		border: var(--stroke-1) solid var(--color-border);
		border-radius: var(--radius-pill);
		box-shadow: 0 0 0 var(--space-1) var(--color-bg-editorial);
	}

	.hit:has(input:checked) .dot {
		box-shadow:
			0 0 0 var(--space-1) var(--color-bg-editorial),
			0 0 0 calc(var(--space-1) + var(--stroke-button)) var(--color-border);
	}

	.hit:focus-within .dot {
		outline: var(--stroke-2) solid var(--color-border);
		outline-offset: var(--space-1);
	}
</style>

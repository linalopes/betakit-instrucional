import type {
	AvatarCategory,
	AvatarConfig,
	AvatarManifest,
	AvatarPalette,
	PaletteRamp,
} from './types';

const TONES = ['outline', 'shadow', 'base', 'highlight'] as const;
const HEX = /^#[0-9A-Fa-f]{6}$/;

function fail(message: string): never {
	throw new Error(message);
}

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function numberField(record: Record<string, unknown>, key: string): number {
	const value = record[key];

	if (typeof value !== 'number' || !Number.isFinite(value)) {
		fail(`Avatar manifest field ${key} must be a finite number.`);
	}

	return value;
}

function ramp(value: unknown, label: string): PaletteRamp {
	if (!isRecord(value)) {
		fail(`${label} must be a colour ramp.`);
	}

	const colours = {} as PaletteRamp;

	for (const tone of TONES) {
		const colour = value[tone];

		if (typeof colour !== 'string' || !HEX.test(colour)) {
			fail(`${label} ${tone} must be a #RRGGBB colour.`);
		}

		colours[tone] = colour;
	}

	return colours;
}

export function validateManifest(value: unknown): AvatarManifest {
	if (!isRecord(value)) {
		fail('Avatar manifest must be an object.');
	}

	const frameWidth = numberField(value, 'frameWidth');
	const frameHeight = numberField(value, 'frameHeight');
	const sheetWidth = numberField(value, 'sheetWidth');
	const sheetHeight = numberField(value, 'sheetHeight');
	const columns = numberField(value, 'columns');
	const rows = numberField(value, 'rows');
	const frameCount = numberField(value, 'frameCount');

	if (columns * frameWidth !== sheetWidth || rows * frameHeight !== sheetHeight) {
		fail('Avatar sheet size does not match the frame grid.');
	}

	if (columns * rows !== frameCount) {
		fail('Avatar frame count does not match the frame grid.');
	}

	if (!Array.isArray(value.layers) || !isRecord(value.categories) || !isRecord(value.defaultAvatar)) {
		fail('Avatar manifest is missing layers, categories, or the default avatar.');
	}

	if (!isRecord(value.compositionRules) || !Array.isArray(value.compositionRules.hidesBottom)) {
		fail('Avatar manifest is missing composition rules.');
	}

	if (!Array.isArray(value.directionOrder) || value.directionOrder.length === 0) {
		fail('Avatar manifest is missing direction order.');
	}

	if (!isRecord(value.animations) || !isRecord(value.animations.definitions)) {
		fail('Avatar manifest is missing animation definitions.');
	}

	const anchor = value.anchor;

	if (!isRecord(anchor) || typeof anchor.x !== 'number' || typeof anchor.y !== 'number') {
		fail('Avatar manifest is missing its anchor.');
	}

	return value as unknown as AvatarManifest;
}

export function validatePalette(value: unknown): AvatarPalette {
	if (!isRecord(value) || !isRecord(value.palettes)) {
		fail('Avatar palette must contain a palettes object.');
	}

	for (const [groupName, group] of Object.entries(value.palettes)) {
		if (!isRecord(group)) {
			fail(`Palette group ${groupName} must be an object.`);
		}

		ramp(group.reference, `${groupName} reference`);

		if (!isRecord(group.options)) {
			fail(`Palette group ${groupName} has no options.`);
		}

		for (const [optionName, option] of Object.entries(group.options)) {
			if (!isRecord(option)) {
				fail(`Palette option ${groupName}/${optionName} must be an object.`);
			}

			ramp(option.ramp, `${groupName}/${optionName}`);
		}
	}

	return value as unknown as AvatarPalette;
}

export function categoryById(manifest: AvatarManifest, categoryId: string): AvatarCategory {
	const category = manifest.categories[categoryId];

	if (!category || !Array.isArray(category.options)) {
		fail(`Unknown avatar category ${categoryId}.`);
	}

	return category;
}

export function optionById(category: AvatarCategory, optionId: string) {
	const option = category.options.find((entry) => entry.id === optionId);

	if (!option) {
		fail(`Unknown avatar option ${optionId}.`);
	}

	return option;
}

export function validateConfig(
	manifest: AvatarManifest,
	palette: AvatarPalette,
	config: AvatarConfig,
): void {
	for (const [categoryId, category] of Object.entries(manifest.categories)) {
		const selected = config[categoryId];

		if (typeof selected !== 'string') {
			fail(`Avatar configuration is missing ${categoryId}.`);
		}

		const option = optionById(category, selected);

		if (option.paletteOption) {
			const group = palette.palettes[category.paletteGroup ?? ''];

			if (!group?.options[option.paletteOption]) {
				fail(`Avatar option ${categoryId}/${selected} has no palette ramp.`);
			}
		}
	}
}

export function defaultConfig(manifest: AvatarManifest): AvatarConfig {
	return { ...manifest.defaultAvatar };
}

export function randomConfig(
	manifest: AvatarManifest,
	random: () => number = Math.random,
): AvatarConfig {
	const config: AvatarConfig = {};

	for (const [categoryId, category] of Object.entries(manifest.categories)) {
		const index = Math.min(category.options.length - 1, Math.floor(random() * category.options.length));
		config[categoryId] = category.options[index].id;
	}

	return config;
}

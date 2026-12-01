import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'design/avatars/production');
const outputDir = path.join(root, 'public/avatars');
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
const TONES = ['outline', 'shadow', 'base', 'highlight'];

function fail(message) {
	console.error(`prepare-avatars: ${message}`);
	process.exit(1);
}

function assertInside(parent, target) {
	const relative = path.relative(parent, target);
	if (relative.startsWith('..') || path.isAbsolute(relative)) {
		fail(`Refusing to read a path outside the avatar source: ${target}`);
	}
}

async function readJson(file) {
	try {
		return JSON.parse(await readFile(file, 'utf8'));
	} catch (error) {
		fail(`Could not read ${path.relative(root, file)}: ${error.message}`);
	}
}

function requireNumber(value, label) {
	if (typeof value !== 'number' || !Number.isFinite(value)) {
		fail(`${label} must be a finite number.`);
	}
}

function requireHex(value, label) {
	if (typeof value !== 'string' || !/^#[0-9A-Fa-f]{6}$/.test(value)) {
		fail(`${label} must be a #RRGGBB colour.`);
	}
}

function sourceFile(relativePath) {
	if (typeof relativePath !== 'string' || relativePath.startsWith('/') || relativePath.includes('..')) {
		fail(`Asset path is not a relative file: ${relativePath}`);
	}

	const file = path.resolve(sourceDir, ...relativePath.split('/'));
	assertInside(sourceDir, file);
	return file;
}

function pngSize(buffer, file) {
	if (buffer.length < 24 || !buffer.subarray(0, 8).equals(PNG_SIGNATURE)) {
		fail(`${file} is not a PNG image.`);
	}

	return {
		width: buffer.readUInt32BE(16),
		height: buffer.readUInt32BE(20),
	};
}

const manifestPath = path.join(sourceDir, 'manifest.json');
const manifest = await readJson(manifestPath);

requireNumber(manifest.frameWidth, 'frameWidth');
requireNumber(manifest.frameHeight, 'frameHeight');
requireNumber(manifest.sheetWidth, 'sheetWidth');
requireNumber(manifest.sheetHeight, 'sheetHeight');
requireNumber(manifest.columns, 'columns');
requireNumber(manifest.rows, 'rows');
requireNumber(manifest.frameCount, 'frameCount');

if (manifest.columns * manifest.frameWidth !== manifest.sheetWidth) {
	fail('Sheet width does not match columns × frame width.');
}

if (manifest.rows * manifest.frameHeight !== manifest.sheetHeight) {
	fail('Sheet height does not match rows × frame height.');
}

if (manifest.columns * manifest.rows !== manifest.frameCount) {
	fail('Frame count does not match columns × rows.');
}

if (!Array.isArray(manifest.layers) || !manifest.categories || !manifest.defaultAvatar) {
	fail('Manifest is missing layers, categories, or the default avatar.');
}

if (!Array.isArray(manifest.compositionRules?.hidesBottom)) {
	fail('Manifest is missing compositionRules.hidesBottom.');
}

const paletteName = manifest.paletteFile ?? 'palette.json';
const palette = await readJson(sourceFile(paletteName));

if (!palette.palettes || typeof palette.palettes !== 'object') {
	fail('Palette file has no palettes object.');
}

for (const [groupName, group] of Object.entries(palette.palettes)) {
	if (!group.reference || !group.options) {
		fail(`Palette group ${groupName} is missing its reference or options.`);
	}

	for (const tone of TONES) {
		requireHex(group.reference[tone], `${groupName} reference ${tone}`);
	}

	for (const [optionName, option] of Object.entries(group.options)) {
		if (!option.ramp) {
			fail(`Palette option ${groupName}/${optionName} has no ramp.`);
		}

		for (const tone of TONES) {
			requireHex(option.ramp[tone], `${groupName}/${optionName} ${tone}`);
		}
	}
}

const sheets = new Map();

function addSheet(relativePath) {
	if (!relativePath) {
		return;
	}

	sheets.set(relativePath, sourceFile(relativePath));
}

for (const layer of manifest.layers) {
	if (typeof layer.id !== 'string' || typeof layer.order !== 'number') {
		fail('Every layer needs an id and an order.');
	}

	addSheet(layer.fixedAsset);

	if (layer.paletteGroup && !palette.palettes[layer.paletteGroup]) {
		fail(`Layer ${layer.id} references missing palette group ${layer.paletteGroup}.`);
	}
}

for (const [categoryName, category] of Object.entries(manifest.categories)) {
	if (!Array.isArray(category.options) || category.options.length === 0) {
		fail(`Category ${categoryName} has no options.`);
	}

	const ids = new Set();

	for (const option of category.options) {
		if (typeof option.id !== 'string' || ids.has(option.id)) {
			fail(`Category ${categoryName} has a missing or duplicate option id.`);
		}

		ids.add(option.id);

		if (option.assets) {
			for (const asset of Object.values(option.assets)) {
				addSheet(asset);
			}
		}

		if (option.paletteOption && !palette.palettes[category.paletteGroup]?.options[option.paletteOption]) {
			fail(`Option ${categoryName}/${option.id} references missing palette ${option.paletteOption}.`);
		}
	}

	const selected = manifest.defaultAvatar[categoryName];

	if (!ids.has(selected)) {
		fail(`Default avatar selects unknown ${categoryName} option ${selected}.`);
	}
}

if (sheets.size === 0) {
	fail('Manifest does not reference any spritesheets.');
}

for (const [relativePath, file] of sheets) {
	const buffer = await readFile(file);
	const size = pngSize(buffer, relativePath);

	if (size.width !== manifest.sheetWidth || size.height !== manifest.sheetHeight) {
		fail(
			`${relativePath} is ${size.width}×${size.height}; expected ${manifest.sheetWidth}×${manifest.sheetHeight}.`,
		);
	}
}

await rm(outputDir, { recursive: true, force: true });

for (const [relativePath, file] of sheets) {
	const target = path.join(outputDir, ...relativePath.split('/'));
	await mkdir(path.dirname(target), { recursive: true });
	await copyFile(file, target);
}

await copyFile(manifestPath, path.join(outputDir, 'manifest.json'));
await writeFile(
	path.join(outputDir, path.basename(paletteName)),
	`${JSON.stringify(palette)}\n`,
);

console.log(`prepare-avatars: ${sheets.size} spritesheets -> public/avatars/`);

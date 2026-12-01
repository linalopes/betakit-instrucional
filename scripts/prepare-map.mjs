import { copyFile, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceDir = path.join(root, 'design/tiled/production');
const outputDir = path.join(root, 'public/maps');
const GID_MASK = 0x1fffffff;
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

function fail(message) {
	console.error(`prepare-map: ${message}`);
	process.exit(1);
}

function assertInside(parent, target) {
	const relative = path.relative(parent, target);
	if (relative.startsWith('..') || path.isAbsolute(relative)) {
		fail(`Refusing to read a path outside the Tiled source: ${target}`);
	}
}

async function readJson(file) {
	try {
		return JSON.parse(await readFile(file, 'utf8'));
	} catch (error) {
		fail(`Could not read ${path.relative(root, file)}: ${error.message}`);
	}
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

const entries = await readdir(sourceDir);
const maps = entries.filter((entry) => entry.endsWith('.tmj'));

if (maps.length !== 1) {
	fail(
		`Expected one .tmj map in design/tiled/production/, found ${maps.length}: ${maps.join(', ') || '(none)'}.`,
	);
}

const mapFile = path.join(sourceDir, maps[0]);
const map = await readJson(mapFile);

if (map.infinite) {
	fail('Infinite maps are not supported.');
}

if (map.orientation !== 'orthogonal') {
	fail(`Unsupported map orientation: ${map.orientation}.`);
}

if (!Array.isArray(map.layers) || !Array.isArray(map.tilesets)) {
	fail('The map has no layers or tilesets.');
}

for (const layer of map.layers) {
	if (layer.type === 'group' || layer.type === 'imagelayer') {
		fail(`Unsupported layer "${layer.name}" of type ${layer.type}.`);
	}

	if (layer.type === 'tilelayer' && (layer.encoding || layer.compression)) {
		fail(
			`Tile layer "${layer.name}" uses encoding "${layer.encoding ?? ''}". This script expects an uncompressed JSON array.`,
		);
	}
}

const embeddedTilesets = [];
const manifestTilesets = [];

for (const reference of map.tilesets) {
	if (!reference.source) {
		fail('A tileset is already embedded. This script only resolves external .tsj tilesets.');
	}

	const tilesetFile = path.resolve(path.dirname(mapFile), reference.source);
	assertInside(sourceDir, tilesetFile);
	const tileset = await readJson(tilesetFile);

	if (!tileset.image) {
		fail(`Tileset ${reference.source} has no single image. Image collections are not supported.`);
	}

	const imageFile = path.resolve(path.dirname(tilesetFile), tileset.image);
	assertInside(sourceDir, imageFile);
	const imageBuffer = await readFile(imageFile).catch(() => {
		fail(`Missing tileset image: ${path.relative(sourceDir, imageFile)}`);
	});
	const size = pngSize(imageBuffer, path.relative(sourceDir, imageFile));

	if (size.width !== tileset.imagewidth || size.height !== tileset.imageheight) {
		fail(
			`${path.relative(sourceDir, imageFile)} is ${size.width}x${size.height}, but ${tileset.name} declares ${tileset.imagewidth}x${tileset.imageheight}.`,
		);
	}

	const columns = tileset.columns;
	const rows = tileset.imageheight / tileset.tileheight;

	if (
		tileset.imagewidth % tileset.tilewidth !== 0 ||
		tileset.imageheight % tileset.tileheight !== 0 ||
		columns * rows !== tileset.tilecount
	) {
		fail(`Tileset ${tileset.name} is not aligned to its ${tileset.tilewidth}px grid.`);
	}

	const imageName = path.basename(tileset.image);
	embeddedTilesets.push({
		...tileset,
		firstgid: reference.firstgid,
		image: `tilesets/${imageName}`,
	});
	manifestTilesets.push({
		name: tileset.name,
		imageUrl: `/maps/tilesets/${imageName}`,
		imageFile,
		imageName,
	});
}

embeddedTilesets.sort((a, b) => a.firstgid - b.firstgid);

for (let index = 0; index < embeddedTilesets.length; index += 1) {
	const tileset = embeddedTilesets[index];
	const next = embeddedTilesets[index + 1];
	const end = tileset.firstgid + tileset.tilecount;

	if (next && next.firstgid < end) {
		fail(`Tileset ${tileset.name} overlaps ${next.name}.`);
	}
}

function tilesetFor(gid) {
	return embeddedTilesets.find(
		(tileset) => gid >= tileset.firstgid && gid < tileset.firstgid + tileset.tilecount,
	);
}

for (const layer of map.layers) {
	if (layer.type !== 'tilelayer') {
		continue;
	}

	if (!Array.isArray(layer.data)) {
		fail(`Tile layer "${layer.name}" has no data array.`);
	}

	if (layer.data.length !== map.width * map.height) {
		fail(
			`Tile layer "${layer.name}" has ${layer.data.length} cells; the map is ${map.width}x${map.height}.`,
		);
	}

	for (const value of layer.data) {
		const gid = value & GID_MASK;
		if (gid !== 0 && !tilesetFor(gid)) {
			fail(`Tile layer "${layer.name}" references missing gid ${gid}.`);
		}
	}
}

await rm(outputDir, { recursive: true, force: true });
await mkdir(path.join(outputDir, 'tilesets'), { recursive: true });

for (const tileset of manifestTilesets) {
	await copyFile(tileset.imageFile, path.join(outputDir, 'tilesets', tileset.imageName));
}

const runtimeMap = {
	...map,
	tilesets: embeddedTilesets,
};

const runtimeName = `${path.basename(maps[0], '.tmj')}.json`;
await writeFile(path.join(outputDir, runtimeName), JSON.stringify(runtimeMap));

const manifest = {
	mapUrl: `/maps/${runtimeName}`,
	backgroundColor: map.backgroundcolor ?? '#EEEADE',
	width: map.width,
	height: map.height,
	tileWidth: map.tilewidth,
	tileHeight: map.tileheight,
	tilesets: manifestTilesets.map(({ name, imageUrl }) => ({ name, imageUrl })),
};

await writeFile(path.join(outputDir, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);

const layerNames = map.layers.map((layer) => `${layer.name} (${layer.type})`).join(', ');
console.log(
	`prepare-map: ${maps[0]} ${map.width}x${map.height} @ ${map.tilewidth}px -> public/maps/${runtimeName}`,
);
console.log(`prepare-map: layers: ${layerNames}`);

import Phaser from 'phaser';

export type MapManifest = {
	mapUrl: string;
	backgroundColor: string;
	width: number;
	height: number;
	tileWidth: number;
	tileHeight: number;
	tilesets: {
		name: string;
		imageUrl: string;
	}[];
};

type TiledText = {
	text?: string;
	pixelsize?: number;
	bold?: boolean;
	color?: string;
	fontfamily?: string;
	halign?: 'left' | 'center' | 'right';
	valign?: 'top' | 'center' | 'bottom';
	wrap?: boolean;
};

type TiledObject = {
	visible?: boolean;
	rotation?: number;
	x: number;
	y: number;
	width: number;
	height: number;
	text?: TiledText;
};

type TiledLayer = {
	type: string;
	visible?: boolean;
	color?: string;
	objects?: TiledObject[];
};

type TiledMap = {
	layers?: TiledLayer[];
};

type MapHooks = {
	onReady: () => void;
	onError: (detail: string) => void;
};

const LABEL_STROKE = 2;
const LABEL_SHADOW = 3;

function hexColor(value: string): number {
	return Number.parseInt(value.replace('#', ''), 16);
}

function origin(alignment: string | undefined, center: string): number {
	if (alignment === center) {
		return 0.5;
	}

	if (alignment === 'right' || alignment === 'bottom') {
		return 1;
	}

	return 0;
}

class MakerspaceScene extends Phaser.Scene {
	private failed = false;

	constructor(
		private readonly manifest: MapManifest,
		private readonly hooks: MapHooks,
	) {
		super('makerspace');
	}

	preload(): void {
		this.load.tilemapTiledJSON('makerspace', this.manifest.mapUrl);

		for (const tileset of this.manifest.tilesets) {
			this.load.image(tileset.name, tileset.imageUrl);
		}

		this.load.on('loaderror', (file: { key: string }) => {
			this.fail(`Could not load map asset "${file.key}".`);
		});
	}

	create(): void {
		if (this.failed) {
			return;
		}

		try {
			const map = this.make.tilemap({ key: 'makerspace' });
			const tilesets = this.manifest.tilesets.map((entry) => {
				const tileset = map.addTilesetImage(entry.name, entry.name);

				if (!tileset) {
					throw new Error(`Tileset "${entry.name}" did not match a loaded image.`);
				}

				return tileset;
			});

			for (const name of map.getTileLayerNames()) {
				const layer = map.getLayer(name);

				if (!layer || layer.visible === false) {
					continue;
				}

				const created = map.createLayer(name, tilesets);

				if (!created) {
					throw new Error(`Could not create tile layer "${name}".`);
				}
			}

			this.drawSignage();
			this.hooks.onReady();
		} catch (error) {
			const detail = error instanceof Error ? error.message : 'Could not create the map.';
			this.fail(detail);
		}
	}

	private fail(detail: string): void {
		if (this.failed) {
			return;
		}

		this.failed = true;
		this.hooks.onError(detail);
	}

	private drawSignage(): void {
		const cached = this.cache.tilemap.get('makerspace') as { data?: TiledMap } | undefined;
		const layers = cached?.data?.layers ?? [];
		const graphics = this.add.graphics();
		graphics.setDepth(1000);

		for (const layer of layers) {
			if (layer.type !== 'objectgroup' || layer.visible === false || !layer.objects) {
				continue;
			}

			for (const object of layer.objects) {
				if (object.visible === false || !object.text?.text) {
					continue;
				}

				this.drawLabel(graphics, object, layer.color);
			}
		}
	}

	private drawLabel(graphics: Phaser.GameObjects.Graphics, object: TiledObject, layerColor: string | undefined): void {
		const text = object.text;
		const content = text?.text;

		if (!text || !content) {
			return;
		}

		const x = Math.round(object.x);
		const y = Math.round(object.y);
		const width = Math.round(object.width);
		const height = Math.round(object.height);
		const ink = hexColor(text.color ?? '#0D0E12');
		const left = x - LABEL_STROKE;
		const top = y - LABEL_STROKE;
		const outerWidth = width + LABEL_STROKE * 2;
		const outerHeight = height + LABEL_STROKE * 2;

		graphics.fillStyle(ink, 1);
		graphics.fillRect(left + LABEL_SHADOW, top + LABEL_SHADOW, outerWidth, outerHeight);
		graphics.fillRect(left, top, outerWidth, outerHeight);

		if (layerColor) {
			graphics.fillStyle(hexColor(layerColor), 1);
			graphics.fillRect(x, y, width, height);
		}

		const originX = origin(text.halign, 'center');
		const originY = origin(text.valign, 'center');
		const label = this.add.text(x + width * originX, y + height * originY, content, {
			fontFamily: text.fontfamily ?? 'sans-serif',
			fontSize: `${text.pixelsize ?? 16}px`,
			fontStyle: text.bold ? 'bold' : 'normal',
			color: text.color ?? '#0D0E12',
			align: text.halign ?? 'left',
			resolution: 1,
			wordWrap: text.wrap ? { width } : undefined,
		});

		label.setOrigin(originX, originY);
		label.setDepth(1001);

		if (object.rotation) {
			label.setAngle(object.rotation);
		}
	}
}

export function createMakerspaceGame(
	parent: HTMLElement,
	manifest: MapManifest,
	hooks: MapHooks,
): Phaser.Game {
	return new Phaser.Game({
		type: Phaser.AUTO,
		parent,
		width: manifest.width * manifest.tileWidth,
		height: manifest.height * manifest.tileHeight,
		backgroundColor: manifest.backgroundColor,
		pixelArt: true,
		banner: false,
		audio: { noAudio: true },
		scale: {
			mode: Phaser.Scale.FIT,
			autoCenter: Phaser.Scale.CENTER_BOTH,
		},
		scene: new MakerspaceScene(manifest, hooks),
	});
}

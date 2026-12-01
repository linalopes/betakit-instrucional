import Phaser from 'phaser';
import type { ParticipantAvatar } from '../avatar/participant';
import { AvatarPresence, type AvatarPose } from './avatarPresence';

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

export type CameraAvailability = {
	canZoomIn: boolean;
	canZoomOut: boolean;
};

type MapHooks = {
	onReady: () => void;
	onError: (detail: string) => void;
	onCameraChange: (availability: CameraAvailability) => void;
};

export type MakerspaceSession = {
	zoomIn: () => void;
	zoomOut: () => void;
	fitMap: () => void;
	getAvatarPose: () => AvatarPose | null;
	destroy: () => void;
};

/** Maximum zoom as a multiple of the fitted zoom. Adjust after review. */
const MAX_ZOOM_FACTOR = 4;
const BUTTON_ZOOM_FACTOR = 1.25;
const WHEEL_ZOOM_SENSITIVITY = 0.0015;
const DRAG_THRESHOLD = 4;
const FOLLOW_RESPONSE = 8;

type Gesture = 'idle' | 'drag' | 'pinch';

type HeldView = {
	zoom: number;
	fitted: boolean;
	centerX: number;
	centerY: number;
};

function portraitViewport(): boolean {
	return window.matchMedia('(orientation: portrait)').matches;
}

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

class MapCamera {
	private fitZoom = 1;
	private maxZoom = MAX_ZOOM_FACTOR;
	private gesture: Gesture = 'idle';
	private lastX = 0;
	private lastY = 0;
	private dragDistance = 0;
	private pinchDistance = 1;
	private pinchMidX = 0;
	private pinchMidY = 0;
	private canZoomIn = false;
	private canZoomOut = false;
	private listening = false;
	private heldView: HeldView | null = null;
	private followSuspended = false;

	constructor(
		private readonly scene: Phaser.Scene,
		private readonly worldWidth: number,
		private readonly worldHeight: number,
		private readonly onChange: (availability: CameraAvailability) => void,
	) {}

	start(): void {
		const parent = this.scene.game.canvas.parentElement;
		const brand = parent ? readTokenColor(parent, '--color-purple') : undefined;

		if (brand !== undefined) {
			this.scene.cameras.main.setBackgroundColor(brand);
		}

		this.scene.input.on('pointerdown', this.onPointerDown);
		this.scene.input.on('pointermove', this.onPointerMove);
		this.scene.input.on('pointerup', this.onPointerUp);
		this.scene.input.on('pointerupoutside', this.onPointerUp);
		this.scene.input.on('gameout', this.onPointerUp);
		this.scene.input.on('wheel', this.onWheel);
		this.scene.scale.on('resize', this.onResize);
		this.listening = true;
		this.fitMap();
	}

	stop(): void {
		if (!this.listening) {
			return;
		}

		this.listening = false;
		this.gesture = 'idle';
		this.heldView = null;
		this.followSuspended = false;
		this.scene.input.off('pointerdown', this.onPointerDown);
		this.scene.input.off('pointermove', this.onPointerMove);
		this.scene.input.off('pointerup', this.onPointerUp);
		this.scene.input.off('pointerupoutside', this.onPointerUp);
		this.scene.input.off('gameout', this.onPointerUp);
		this.scene.input.off('wheel', this.onWheel);
		this.scene.scale.off('resize', this.onResize);
	}

	zoomIn(): void {
		this.zoomBy(BUTTON_ZOOM_FACTOR);
	}

	zoomOut(): void {
		this.zoomBy(1 / BUTTON_ZOOM_FACTOR);
	}

	fitMap(): void {
		const camera = this.scene.cameras.main;
		this.updateLimits(camera.width, camera.height);

		if (camera.width < 1 || camera.height < 1) {
			return;
		}

		camera.setZoom(this.fitZoom);
		this.center();
		this.clampScroll();
		this.publish();
	}

	resumeFollow(): void {
		this.followSuspended = false;
	}

	follow(worldX: number, worldY: number, delta: number): void {
		if (this.followSuspended || portraitViewport() || this.gesture !== 'idle') {
			return;
		}

		const camera = this.scene.cameras.main;

		if (this.isFitted(camera.zoomX) || camera.width < 1 || camera.height < 1) {
			return;
		}

		const currentX = camera.scrollX + camera.width / 2;
		const currentY = camera.scrollY + camera.height / 2;
		const seconds = Math.min(Math.max(delta, 0), 100) / 1000;
		const blend = 1 - Math.exp(-FOLLOW_RESPONSE * seconds);
		camera.scrollX = currentX + (worldX - currentX) * blend - camera.width / 2;
		camera.scrollY = currentY + (worldY - currentY) * blend - camera.height / 2;
		this.clampScroll();
	}

	private zoomBy(factor: number): void {
		const camera = this.scene.cameras.main;
		this.zoomAround(camera.zoomX * factor, camera.width / 2, camera.height / 2);
	}

	private readonly onPointerDown = (): void => {
		const pointers = this.downPointers();

		if (pointers.length >= 2) {
			this.beginPinch(pointers[0], pointers[1]);
			return;
		}

		const pointer = pointers[0];

		if (!pointer) {
			return;
		}

		this.gesture = 'drag';
		this.lastX = pointer.x;
		this.lastY = pointer.y;
		this.dragDistance = 0;
	};

	private readonly onPointerMove = (): void => {
		const pointers = this.downPointers();

		if (pointers.length >= 2) {
			if (this.gesture !== 'pinch') {
				this.beginPinch(pointers[0], pointers[1]);
				return;
			}

			this.updatePinch(pointers[0], pointers[1]);
			return;
		}

		const pointer = pointers[0];

		if (this.gesture !== 'drag' || !pointer) {
			return;
		}

		const dx = pointer.x - this.lastX;
		const dy = pointer.y - this.lastY;
		this.dragDistance += Math.hypot(dx, dy);

		if (this.dragDistance < DRAG_THRESHOLD) {
			return;
		}

		this.suspendFollow();
		this.panBy(dx, dy);
		this.lastX = pointer.x;
		this.lastY = pointer.y;
	};

	private readonly onPointerUp = (): void => {
		const pointers = this.downPointers();

		if (pointers.length >= 2) {
			this.beginPinch(pointers[0], pointers[1]);
			return;
		}

		if (pointers.length === 1) {
			this.gesture = 'drag';
			this.lastX = pointers[0].x;
			this.lastY = pointers[0].y;
			this.dragDistance = 0;
			return;
		}

		this.gesture = 'idle';
	};

	private readonly onWheel = (
		pointer: Phaser.Input.Pointer,
		_over: Phaser.GameObjects.GameObject[],
		deltaX: number,
		deltaY: number,
	): void => {
		const delta = deltaY === 0 ? deltaX : deltaY;

		if (delta === 0) {
			return;
		}

		this.suspendFollow();
		this.zoomAround(
			this.scene.cameras.main.zoomX * Math.exp(-delta * WHEEL_ZOOM_SENSITIVITY),
			pointer.x,
			pointer.y,
		);
	};

	private readonly onResize = (
		_gameSize: Phaser.Structs.Size,
		_baseSize: Phaser.Structs.Size,
		_displaySize: Phaser.Structs.Size,
		previousWidth: number,
		previousHeight: number,
	): void => {
		const camera = this.scene.cameras.main;

		if (portraitViewport()) {
			if (!this.heldView) {
				this.heldView = {
					zoom: camera.zoomX,
					fitted: this.isFitted(camera.zoomX) || previousWidth < 1 || previousHeight < 1,
					centerX: camera.scrollX + previousWidth / 2,
					centerY: camera.scrollY + previousHeight / 2,
				};
			}

			this.applyHeld();
			return;
		}

		if (this.heldView) {
			const held = this.heldView;
			this.heldView = null;
			this.updateLimits(camera.width, camera.height);

			if (held.fitted) {
				this.fitMap();
				return;
			}

			camera.setZoom(this.clampZoom(held.zoom));
			camera.scrollX = held.centerX - camera.width / 2;
			camera.scrollY = held.centerY - camera.height / 2;
			this.clampScroll();
			this.publish();
			return;
		}

		const wasFitted = this.isFitted(camera.zoomX);
		const centerX = camera.scrollX + previousWidth / 2;
		const centerY = camera.scrollY + previousHeight / 2;

		this.updateLimits(camera.width, camera.height);

		if (wasFitted || previousWidth < 1 || previousHeight < 1) {
			this.fitMap();
			return;
		}

		const zoom = this.clampZoom(camera.zoomX);
		camera.setZoom(zoom);
		camera.scrollX = centerX - camera.width / 2;
		camera.scrollY = centerY - camera.height / 2;
		this.clampScroll();
		this.publish();
	};

	private applyHeld(): void {
		const held = this.heldView;
		const camera = this.scene.cameras.main;

		if (!held) {
			return;
		}

		this.updateLimits(camera.width, camera.height);

		if (held.fitted) {
			this.fitMap();
			return;
		}

		camera.setZoom(this.clampZoom(held.zoom));
		camera.scrollX = held.centerX - camera.width / 2;
		camera.scrollY = held.centerY - camera.height / 2;
		this.clampScroll();
		this.publish();
	}

	private isFitted(zoom: number): boolean {
		return Math.abs(zoom - this.fitZoom) <= this.fitZoom * 0.01;
	}

	private suspendFollow(): void {
		this.followSuspended = true;
	}

	private beginPinch(first: Phaser.Input.Pointer, second: Phaser.Input.Pointer): void {
		this.suspendFollow();
		this.gesture = 'pinch';
		this.pinchDistance = Math.max(1, Math.hypot(first.x - second.x, first.y - second.y));
		this.pinchMidX = (first.x + second.x) / 2;
		this.pinchMidY = (first.y + second.y) / 2;
	}

	private updatePinch(first: Phaser.Input.Pointer, second: Phaser.Input.Pointer): void {
		const distance = Math.hypot(first.x - second.x, first.y - second.y);
		const midX = (first.x + second.x) / 2;
		const midY = (first.y + second.y) / 2;

		if (distance < 1) {
			return;
		}

		this.panBy(midX - this.pinchMidX, midY - this.pinchMidY);
		this.zoomAround(
			this.scene.cameras.main.zoomX * (distance / this.pinchDistance),
			midX,
			midY,
		);
		this.pinchDistance = distance;
		this.pinchMidX = midX;
		this.pinchMidY = midY;
	}

	private panBy(screenX: number, screenY: number): void {
		const camera = this.scene.cameras.main;
		camera.scrollX -= screenX / camera.zoomX;
		camera.scrollY -= screenY / camera.zoomY;
		this.clampScroll();
	}

	private zoomAround(nextZoom: number, screenX: number, screenY: number): void {
		const camera = this.scene.cameras.main;
		const previous = camera.zoomX;
		const zoom = this.clampZoom(nextZoom);

		if (camera.width < 1 || camera.height < 1 || Math.abs(zoom - previous) < 0.000001) {
			this.publish();
			return;
		}

		const worldX =
			camera.scrollX + camera.width / 2 - camera.width / (2 * previous) + screenX / previous;
		const worldY =
			camera.scrollY + camera.height / 2 - camera.height / (2 * previous) + screenY / previous;

		camera.setZoom(zoom);
		camera.scrollX = worldX - camera.width / 2 + camera.width / (2 * zoom) - screenX / zoom;
		camera.scrollY = worldY - camera.height / 2 + camera.height / (2 * zoom) - screenY / zoom;
		this.clampScroll();
		this.publish();
	}

	private center(): void {
		const camera = this.scene.cameras.main;
		camera.scrollX = this.worldWidth / 2 - camera.width / 2;
		camera.scrollY = this.worldHeight / 2 - camera.height / 2;
	}

	private clampScroll(): void {
		const camera = this.scene.cameras.main;
		camera.scrollX = this.clampAxis(camera.scrollX, camera.width, this.worldWidth, camera.zoomX);
		camera.scrollY = this.clampAxis(camera.scrollY, camera.height, this.worldHeight, camera.zoomY);
	}

	private clampAxis(scroll: number, viewport: number, world: number, zoom: number): number {
		const display = viewport / zoom;
		const min = display / 2 - viewport / 2;
		const max = world - viewport / 2 - display / 2;

		if (min >= max) {
			return world / 2 - viewport / 2;
		}

		return Math.min(max, Math.max(min, scroll));
	}

	private clampZoom(value: number): number {
		if (!Number.isFinite(value)) {
			return this.fitZoom;
		}

		return Math.min(this.maxZoom, Math.max(this.fitZoom, value));
	}

	private updateLimits(width: number, height: number): void {
		if (width < 1 || height < 1 || this.worldWidth < 1 || this.worldHeight < 1) {
			this.fitZoom = 1;
			this.maxZoom = MAX_ZOOM_FACTOR;
			return;
		}

		this.fitZoom = Math.min(width / this.worldWidth, height / this.worldHeight);
		this.maxZoom = this.fitZoom * MAX_ZOOM_FACTOR;
	}

	private downPointers(): Phaser.Input.Pointer[] {
		return this.scene.input.manager.pointers.filter((pointer) => pointer.isDown);
	}

	private publish(): void {
		const camera = this.scene.cameras.main;
		const canZoomIn = camera.zoomX < this.maxZoom - this.fitZoom * 0.01;
		const canZoomOut = camera.zoomX > this.fitZoom + this.fitZoom * 0.01;

		if (canZoomIn === this.canZoomIn && canZoomOut === this.canZoomOut) {
			return;
		}

		this.canZoomIn = canZoomIn;
		this.canZoomOut = canZoomOut;
		this.onChange({ canZoomIn, canZoomOut });
	}
}

class MakerspaceScene extends Phaser.Scene {
	private failed = false;
	private cameraControl: MapCamera | undefined;
	private avatar: AvatarPresence | undefined;

	constructor(
		private readonly manifest: MapManifest,
		private readonly participant: ParticipantAvatar,
		private readonly hooks: MapHooks,
		private readonly registerCamera: (camera: MapCamera) => void,
		private readonly registerAvatar: (avatar: AvatarPresence) => void,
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
			const worldWidth = map.width * map.tileWidth;
			const worldHeight = map.height * map.tileHeight;
			const paper = this.add.rectangle(
				worldWidth / 2,
				worldHeight / 2,
				worldWidth,
				worldHeight,
				hexColor(this.manifest.backgroundColor),
			);
			paper.setDepth(-10);

			const tilesets = this.manifest.tilesets.map((entry) => {
				const tileset = map.addTilesetImage(entry.name, entry.name);

				if (!tileset) {
					throw new Error(`Tileset "${entry.name}" did not match a loaded image.`);
				}

				return tileset;
			});

			let depth = 0;
			let avatarDepth = 0;
			let foregroundFound = false;

			for (const name of map.getTileLayerNames()) {
				const layer = map.getLayer(name);

				if (!layer || layer.visible === false) {
					continue;
				}

				const created = map.createLayer(name, tilesets);

				if (!created) {
					throw new Error(`Could not create tile layer "${name}".`);
				}

				created.setDepth(depth);

				if (name === 'Foreground') {
					avatarDepth = depth - 0.5;
					foregroundFound = true;
				}

				depth += 1;
			}

			if (!foregroundFound) {
				avatarDepth = depth;
			}

			const mapData = (this.cache.tilemap.get('makerspace') as { data?: unknown } | undefined)?.data;
			this.drawSignage();
			this.cameraControl = new MapCamera(this, worldWidth, worldHeight, this.hooks.onCameraChange);
			this.registerCamera(this.cameraControl);
			this.cameraControl.start();
			this.avatar = new AvatarPresence(
				this,
				this.participant,
				mapData,
				worldWidth,
				worldHeight,
				avatarDepth,
				this.cameraControl,
			);
			this.registerAvatar(this.avatar);
			this.events.once('shutdown', () => {
				this.cameraControl?.stop();
				this.avatar?.destroy();
			});
			this.hooks.onReady();
		} catch (error) {
			const detail = error instanceof Error ? error.message : 'Could not create the map.';
			this.fail(detail);
		}
	}

	update(_time: number, delta: number): void {
		this.avatar?.update(delta);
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

function readTokenColor(element: HTMLElement, token: string): number | undefined {
	const raw = getComputedStyle(element).getPropertyValue(token).trim();

	if (!raw.startsWith('#')) {
		return undefined;
	}

	const value = Number.parseInt(raw.slice(1), 16);
	return Number.isFinite(value) ? value : undefined;
}

export function createMakerspaceGame(
	parent: HTMLElement,
	manifest: MapManifest,
	participant: ParticipantAvatar,
	hooks: MapHooks,
): MakerspaceSession {
	let camera: MapCamera | undefined;
	let avatar: AvatarPresence | undefined;
	const scene = new MakerspaceScene(
		manifest,
		participant,
		hooks,
		(created) => {
			camera = created;
		},
		(created) => {
			avatar = created;
		},
	);
	const background = readTokenColor(parent, '--color-purple');
	const game = new Phaser.Game({
		type: Phaser.AUTO,
		parent,
		width: Math.max(1, parent.clientWidth),
		height: Math.max(1, parent.clientHeight),
		backgroundColor: background,
		pixelArt: true,
		banner: false,
		audio: { noAudio: true },
		input: {
			// Phaser enables touch only after a device probe. Force it so pinch and drag work on touch screens.
			touch: true,
			activePointers: 2,
			mouse: {
				preventDefaultWheel: true,
			},
		},
		scale: {
			mode: Phaser.Scale.RESIZE,
			autoCenter: Phaser.Scale.NO_CENTER,
		},
		scene,
	});

	return {
		zoomIn: () => camera?.zoomIn(),
		zoomOut: () => camera?.zoomOut(),
		fitMap: () => camera?.fitMap(),
		getAvatarPose: () => avatar?.pose() ?? null,
		destroy: () => {
			camera?.stop();
			avatar?.destroy();
			game.destroy(true);
		},
	};
}

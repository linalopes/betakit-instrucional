/** Walking speed in world pixels per second. Three tiles per second on a 32 px map. */
export const WALK_SPEED = 96;

/** Foot-level collision box, centered on the avatar anchor. */
export const FOOTPRINT_WIDTH = 14;
export const FOOTPRINT_HEIGHT = 8;

const STEP_LIMIT = 4;

export type Footprint = {
	width: number;
	height: number;
};

export type CollisionRect = {
	id: number;
	name: string;
	x: number;
	y: number;
	width: number;
	height: number;
};

export type UnsupportedCollision = {
	id: number;
	name: string;
	reason: string;
};

export type AvatarSpawn = {
	id: number;
	name: string;
	x: number;
	y: number;
	facing: string;
};

export type SpawnConflict = {
	outside: boolean;
	overlaps: CollisionRect[];
};

type RawProperty = {
	name?: unknown;
	value?: unknown;
};

type RawObject = {
	id?: unknown;
	name?: unknown;
	x?: unknown;
	y?: unknown;
	width?: unknown;
	height?: unknown;
	rotation?: unknown;
	ellipse?: unknown;
	polygon?: unknown;
	polyline?: unknown;
	point?: unknown;
	gid?: unknown;
	properties?: unknown;
};

type RawLayer = {
	name?: unknown;
	type?: unknown;
	objects?: unknown;
};

const defaultFootprint: Footprint = {
	width: FOOTPRINT_WIDTH,
	height: FOOTPRINT_HEIGHT,
};

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function properties(object: RawObject): Record<string, unknown> {
	if (!Array.isArray(object.properties)) {
		return {};
	}

	const values: Record<string, unknown> = {};

	for (const entry of object.properties as RawProperty[]) {
		if (entry && typeof entry.name === 'string') {
			values[entry.name] = entry.value;
		}
	}

	return values;
}

function objectName(object: RawObject): string {
	return typeof object.name === 'string' && object.name.length > 0 ? object.name : 'unnamed';
}

function objectId(object: RawObject): number {
	return typeof object.id === 'number' ? object.id : 0;
}

function layersOf(data: unknown): RawLayer[] {
	if (!isRecord(data) || !Array.isArray(data.layers)) {
		return [];
	}

	return data.layers.filter(isRecord) as RawLayer[];
}

function objectsOf(layer: RawLayer | undefined): RawObject[] {
	if (!layer || !Array.isArray(layer.objects)) {
		return [];
	}

	return layer.objects.filter(isRecord) as RawObject[];
}

function layerByName(data: unknown, name: string): RawLayer | undefined {
	return layersOf(data).find((layer) => layer.type === 'objectgroup' && layer.name === name);
}

export function footprintAt(x: number, y: number, footprint: Footprint = defaultFootprint): CollisionRect {
	return {
		id: 0,
		name: 'footprint',
		x: x - footprint.width / 2,
		y: y - footprint.height,
		width: footprint.width,
		height: footprint.height,
	};
}

export function intersects(left: CollisionRect, right: CollisionRect): boolean {
	return (
		left.x < right.x + right.width &&
		left.x + left.width > right.x &&
		left.y < right.y + right.height &&
		left.y + left.height > right.y
	);
}

function insideWorld(body: CollisionRect, worldWidth: number, worldHeight: number): boolean {
	return body.x >= 0 && body.y >= 0 && body.x + body.width <= worldWidth && body.y + body.height <= worldHeight;
}

function blocked(
	x: number,
	y: number,
	obstacles: readonly CollisionRect[],
	worldWidth: number,
	worldHeight: number,
	footprint: Footprint,
): boolean {
	const body = footprintAt(x, y, footprint);

	if (!insideWorld(body, worldWidth, worldHeight)) {
		return true;
	}

	return obstacles.some((obstacle) => intersects(body, obstacle));
}

function moveAxis(
	x: number,
	y: number,
	dx: number,
	dy: number,
	obstacles: readonly CollisionRect[],
	worldWidth: number,
	worldHeight: number,
	footprint: Footprint,
): { x: number; y: number; moved: boolean } {
	if (dx === 0 && dy === 0) {
		return { x, y, moved: false };
	}

	if (!blocked(x + dx, y + dy, obstacles, worldWidth, worldHeight, footprint)) {
		return { x: x + dx, y: y + dy, moved: true };
	}

	let low = 0;
	let high = 1;

	for (let step = 0; step < 8; step += 1) {
		const mid = (low + high) / 2;

		if (blocked(x + dx * mid, y + dy * mid, obstacles, worldWidth, worldHeight, footprint)) {
			high = mid;
		} else {
			low = mid;
		}
	}

	if (low < 0.001) {
		return { x, y, moved: false };
	}

	return { x: x + dx * low, y: y + dy * low, moved: true };
}

export function movementVector(left: boolean, right: boolean, up: boolean, down: boolean): { x: number; y: number } {
	let x = (right ? 1 : 0) - (left ? 1 : 0);
	let y = (down ? 1 : 0) - (up ? 1 : 0);
	const length = Math.hypot(x, y);

	if (length > 0) {
		x /= length;
		y /= length;
	}

	return { x, y };
}

/** Horizontal input wins when both axes are held, so diagonal facing stays stable. */
export function facingFromInput(x: number, y: number, previous: string): string {
	if (x < 0) {
		return 'left';
	}

	if (x > 0) {
		return 'right';
	}

	if (y < 0) {
		return 'up';
	}

	if (y > 0) {
		return 'down';
	}

	return previous;
}

export function integrateAvatar(
	x: number,
	y: number,
	velocityX: number,
	velocityY: number,
	deltaSeconds: number,
	obstacles: readonly CollisionRect[],
	worldWidth: number,
	worldHeight: number,
	footprint: Footprint = defaultFootprint,
): { x: number; y: number; moved: boolean } {
	const distanceX = velocityX * deltaSeconds;
	const distanceY = velocityY * deltaSeconds;
	const distance = Math.max(Math.abs(distanceX), Math.abs(distanceY));

	if (distance === 0) {
		return { x, y, moved: false };
	}

	const steps = Math.max(1, Math.ceil(distance / STEP_LIMIT));
	const stepX = distanceX / steps;
	const stepY = distanceY / steps;
	let moved = false;

	for (let step = 0; step < steps; step += 1) {
		const horizontal = moveAxis(x, y, stepX, 0, obstacles, worldWidth, worldHeight, footprint);
		x = horizontal.x;
		const vertical = moveAxis(x, y, 0, stepY, obstacles, worldWidth, worldHeight, footprint);
		y = vertical.y;
		moved = moved || horizontal.moved || vertical.moved;
	}

	return { x, y, moved };
}

export function readCollisions(data: unknown): { rects: CollisionRect[]; unsupported: UnsupportedCollision[] } {
	const rects: CollisionRect[] = [];
	const unsupported: UnsupportedCollision[] = [];

	for (const object of objectsOf(layerByName(data, 'Collisions'))) {
		const id = objectId(object);
		const name = objectName(object);
		const values = properties(object);

		if (values.collides === false) {
			continue;
		}

		let reason = '';

		if (object.ellipse === true) {
			reason = 'ellipse';
		} else if (object.polygon) {
			reason = 'polygon';
		} else if (object.polyline) {
			reason = 'polyline';
		} else if (object.point === true) {
			reason = 'point';
		} else if (typeof object.gid === 'number') {
			reason = 'tile object';
		} else if (typeof object.rotation === 'number' && object.rotation !== 0) {
			reason = `rotation ${object.rotation}`;
		} else if (typeof object.width !== 'number' || typeof object.height !== 'number' || object.width <= 0 || object.height <= 0) {
			reason = 'missing rectangle size';
		} else if (typeof object.x !== 'number' || typeof object.y !== 'number') {
			reason = 'missing position';
		}

		if (reason) {
			unsupported.push({ id, name, reason });
			continue;
		}

		rects.push({
			id,
			name,
			x: object.x as number,
			y: object.y as number,
			width: object.width as number,
			height: object.height as number,
		});
	}

	return { rects, unsupported };
}

export function readDefaultSpawn(data: unknown, directions: readonly string[]): AvatarSpawn {
	const layer = layerByName(data, 'Spawn Points');

	if (!layer) {
		throw new Error('The map has no Spawn Points object layer.');
	}

	const defaults = objectsOf(layer).filter((object) => properties(object).default === true);

	if (defaults.length === 0) {
		throw new Error('The Spawn Points layer has no object with default set to true.');
	}

	const object = defaults[0];
	const facing = properties(object).facing;

	if (typeof object.x !== 'number' || typeof object.y !== 'number') {
		throw new Error(`Spawn ${objectName(object)} (${objectId(object)}) has no position.`);
	}

	if (typeof facing !== 'string' || !directions.includes(facing)) {
		throw new Error(
			`Spawn ${objectName(object)} (${objectId(object)}) faces "${String(facing)}", which is not an avatar direction.`,
		);
	}

	if (defaults.length > 1) {
		console.warn(
			`Spawn Points has ${defaults.length} default objects. Using ${objectName(object)} (${objectId(object)}).`,
		);
	}

	return {
		id: objectId(object),
		name: objectName(object),
		x: object.x,
		y: object.y,
		facing,
	};
}

export function spawnConflicts(
	spawn: AvatarSpawn,
	obstacles: readonly CollisionRect[],
	worldWidth: number,
	worldHeight: number,
	footprint: Footprint = defaultFootprint,
): SpawnConflict {
	const body = footprintAt(spawn.x, spawn.y, footprint);

	return {
		outside: !insideWorld(body, worldWidth, worldHeight),
		overlaps: obstacles.filter((obstacle) => intersects(body, obstacle)),
	};
}

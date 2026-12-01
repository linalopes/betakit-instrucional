import type { AvatarSpawn } from './avatarMotion';

/** Garden zones share this room id and stay in overview. */
export const OUTDOOR_ROOM = 'jardim';

/** Extra reach around the focused room so a doorway does not flicker. */
export const DOOR_PADDING = 24;

export type RoomBounds = {
	x: number;
	y: number;
	width: number;
	height: number;
};

export type RoomIssue = {
	id: number;
	name: string;
	reason: string;
};

type Point = {
	x: number;
	y: number;
};

type Zone =
	| { kind: 'rect'; x: number; y: number; width: number; height: number }
	| { kind: 'polygon'; points: Point[] };

type ZoneRecord = {
	id: number;
	name: string;
	zone: Zone;
};

export type IndoorRoom = {
	room: string;
	title: string;
	zones: ZoneRecord[];
	bounds: RoomBounds;
	spawn: AvatarSpawn | null;
	signs: RoomBounds[];
};

export type RoomCatalog = {
	indoor: IndoorRoom[];
	outdoor: ZoneRecord[];
	unsupported: RoomIssue[];
	warnings: string[];
};

type RawProperty = {
	name?: unknown;
	value?: unknown;
};

type RawPoint = {
	x?: unknown;
	y?: unknown;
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
	visible?: unknown;
	text?: { text?: unknown };
	properties?: unknown;
};

type RawLayer = {
	name?: unknown;
	type?: unknown;
	visible?: unknown;
	objects?: unknown;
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

function boundsOf(zone: Zone): RoomBounds {
	if (zone.kind === 'rect') {
		return { x: zone.x, y: zone.y, width: zone.width, height: zone.height };
	}

	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;

	for (const point of zone.points) {
		minX = Math.min(minX, point.x);
		minY = Math.min(minY, point.y);
		maxX = Math.max(maxX, point.x);
		maxY = Math.max(maxY, point.y);
	}

	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

function unionBounds(zones: ZoneRecord[]): RoomBounds {
	let minX = Infinity;
	let minY = Infinity;
	let maxX = -Infinity;
	let maxY = -Infinity;

	for (const entry of zones) {
		const bounds = boundsOf(entry.zone);
		minX = Math.min(minX, bounds.x);
		minY = Math.min(minY, bounds.y);
		maxX = Math.max(maxX, bounds.x + bounds.width);
		maxY = Math.max(maxY, bounds.y + bounds.height);
	}

	return { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
}

export function zoneContains(zone: Zone, x: number, y: number): boolean {
	if (zone.kind === 'rect') {
		return x >= zone.x && y >= zone.y && x <= zone.x + zone.width && y <= zone.y + zone.height;
	}

	return pointInPolygon(x, y, zone.points);
}

function pointInPolygon(x: number, y: number, points: readonly Point[]): boolean {
	let inside = false;

	for (let index = 0, previous = points.length - 1; index < points.length; previous = index, index += 1) {
		const current = points[index];
		const prior = points[previous];
		const crosses = current.y > y !== prior.y > y;
		const edgeX = ((prior.x - current.x) * (y - current.y)) / (prior.y - current.y) + current.x;

		if (crosses && x <= edgeX) {
			inside = !inside;
		}
	}

	return inside;
}

function distanceToZone(zone: Zone, x: number, y: number): number {
	if (zoneContains(zone, x, y)) {
		return 0;
	}

	if (zone.kind === 'rect') {
		const dx = Math.max(zone.x - x, 0, x - (zone.x + zone.width));
		const dy = Math.max(zone.y - y, 0, y - (zone.y + zone.height));
		return Math.hypot(dx, dy);
	}

	let best = Infinity;

	for (let index = 0, previous = zone.points.length - 1; index < zone.points.length; previous = index, index += 1) {
		best = Math.min(best, distanceToSegment(x, y, zone.points[previous], zone.points[index]));
	}

	return best;
}

function distanceToSegment(x: number, y: number, start: Point, end: Point): number {
	const dx = end.x - start.x;
	const dy = end.y - start.y;
	const length = dx * dx + dy * dy;

	if (length === 0) {
		return Math.hypot(x - start.x, y - start.y);
	}

	const t = Math.min(1, Math.max(0, ((x - start.x) * dx + (y - start.y) * dy) / length));
	return Math.hypot(x - (start.x + dx * t), y - (start.y + dy * t));
}

function polygonPoints(object: RawObject): Point[] | null {
	if (!Array.isArray(object.polygon)) {
		return null;
	}

	const originX = typeof object.x === 'number' ? object.x : null;
	const originY = typeof object.y === 'number' ? object.y : null;

	if (originX === null || originY === null) {
		return null;
	}

	const points: Point[] = [];

	for (const entry of object.polygon as RawPoint[]) {
		if (!entry || typeof entry.x !== 'number' || typeof entry.y !== 'number') {
			return null;
		}

		points.push({ x: originX + entry.x, y: originY + entry.y });
	}

	return points.length >= 3 ? points : null;
}

function readZone(object: RawObject): { zone: Zone } | { reason: string } {
	if (object.ellipse === true) {
		return { reason: 'ellipse' };
	}

	if (object.polyline) {
		return { reason: 'polyline' };
	}

	if (object.point === true) {
		return { reason: 'point' };
	}

	if (typeof object.gid === 'number') {
		return { reason: 'tile object' };
	}

	if (typeof object.rotation === 'number' && object.rotation !== 0) {
		return { reason: `rotation ${object.rotation}` };
	}

	if (typeof object.x !== 'number' || typeof object.y !== 'number') {
		return { reason: 'missing position' };
	}

	if (object.polygon) {
		const points = polygonPoints(object);
		return points ? { zone: { kind: 'polygon', points } } : { reason: 'invalid polygon' };
	}

	if (typeof object.width !== 'number' || typeof object.height !== 'number' || object.width <= 0 || object.height <= 0) {
		return { reason: 'missing rectangle size' };
	}

	return {
		zone: { kind: 'rect', x: object.x, y: object.y, width: object.width, height: object.height },
	};
}

function readSpawns(
	data: unknown,
	directions: readonly string[],
	warnings: string[],
): Map<string, AvatarSpawn> {
	const grouped = new Map<string, RawObject[]>();

	for (const object of objectsOf(layerByName(data, 'Spawn Points'))) {
		const room = properties(object).room;

		if (typeof room !== 'string' || room.length === 0) {
			warnings.push(`Spawn ${objectName(object)} (${objectId(object)}) has no room property.`);
			continue;
		}

		const list = grouped.get(room) ?? [];
		list.push(object);
		grouped.set(room, list);
	}

	const spawns = new Map<string, AvatarSpawn>();

	for (const [room, objects] of grouped) {
		const preferred = objects.filter((object) => properties(object).default === true);
		const object = (preferred.length > 0 ? preferred : objects)[0];
		const facing = properties(object).facing;

		if (objects.length > 1) {
			warnings.push(
				`Room "${room}" has ${objects.length} spawn points. Using ${objectName(object)} (${objectId(object)}).`,
			);
		}

		if (typeof object.x !== 'number' || typeof object.y !== 'number') {
			warnings.push(`Spawn ${objectName(object)} (${objectId(object)}) has no position.`);
			continue;
		}

		if (typeof facing !== 'string' || !directions.includes(facing)) {
			warnings.push(
				`Spawn ${objectName(object)} (${objectId(object)}) faces "${String(facing)}", which is not an avatar direction.`,
			);
			continue;
		}

		spawns.set(room, {
			id: objectId(object),
			name: objectName(object),
			x: object.x,
			y: object.y,
			facing,
		});
	}

	return spawns;
}

function rectContains(rect: RoomBounds, x: number, y: number): boolean {
	return x >= rect.x && y >= rect.y && x <= rect.x + rect.width && y <= rect.y + rect.height;
}

export function readRoomCatalog(data: unknown, directions: readonly string[]): RoomCatalog {
	const unsupported: RoomIssue[] = [];
	const warnings: string[] = [];
	const layer = layerByName(data, 'Room Zones');

	if (!layer) {
		warnings.push('The map has no Room Zones object layer.');
		return { indoor: [], outdoor: [], unsupported, warnings };
	}

	const indoorZones = new Map<string, { title: string; zones: ZoneRecord[] }>();
	const outdoor: ZoneRecord[] = [];

	for (const object of objectsOf(layer)) {
		const id = objectId(object);
		const name = objectName(object);
		const values = properties(object);
		const room = values.room;

		if (typeof room !== 'string' || room.length === 0) {
			unsupported.push({ id, name, reason: 'missing room property' });
			continue;
		}

		const parsed = readZone(object);

		if ('reason' in parsed) {
			unsupported.push({ id, name, reason: parsed.reason });
			continue;
		}

		const record = { id, name, zone: parsed.zone };

		if (room === OUTDOOR_ROOM) {
			outdoor.push(record);
			continue;
		}

		const title = typeof values.title === 'string' && values.title.length > 0 ? values.title : room;
		const group = indoorZones.get(room) ?? { title, zones: [] };

		if (group.zones.length > 0 && group.title !== title) {
			warnings.push(`Room "${room}" has conflicting titles. Using "${group.title}".`);
		}

		group.zones.push(record);
		indoorZones.set(room, group);
	}

	const spawns = readSpawns(data, directions, warnings);
	const indoor: IndoorRoom[] = [];

	for (const [room, group] of indoorZones) {
		if (!spawns.has(room)) {
			warnings.push(`Room "${room}" (${group.zones.map((zone) => `${zone.name} (${zone.id})`).join(', ')}) has no spawn point.`);
		}

		indoor.push({
			room,
			title: group.title,
			zones: group.zones,
			bounds: unionBounds(group.zones),
			spawn: spawns.get(room) ?? null,
			signs: [],
		});
	}

	const titles = new Map<string, IndoorRoom>();

	for (const room of indoor) {
		if (titles.has(room.title)) {
			warnings.push(`More than one indoor room uses the title "${room.title}".`);
			continue;
		}

		titles.set(room.title, room);
	}

	for (const layerEntry of layersOf(data)) {
		if (layerEntry.type !== 'objectgroup' || layerEntry.visible === false) {
			continue;
		}

		for (const object of objectsOf(layerEntry)) {
			if (object.visible === false || typeof object.text?.text !== 'string') {
				continue;
			}

			if (typeof object.x !== 'number' || typeof object.y !== 'number' || typeof object.width !== 'number' || typeof object.height !== 'number') {
				continue;
			}

			const title = object.text.text.trim();
			const room = titles.get(title);

			if (!room) {
				continue;
			}

			room.signs.push({ x: object.x, y: object.y, width: object.width, height: object.height });
		}
	}

	return { indoor, outdoor, unsupported, warnings };
}

function smallestIndoor(catalog: RoomCatalog, x: number, y: number): IndoorRoom | null {
	let found: IndoorRoom | null = null;
	let area = Infinity;

	for (const room of catalog.indoor) {
		if (!room.zones.some((entry) => zoneContains(entry.zone, x, y))) {
			continue;
		}

		const size = room.bounds.width * room.bounds.height;

		if (size < area) {
			found = room;
			area = size;
		}
	}

	return found;
}

/** Indoor room under a foot position. Polygon rooms use their real outline. */
export function indoorAt(catalog: RoomCatalog, x: number, y: number): IndoorRoom | null {
	return smallestIndoor(catalog, x, y);
}

export function outdoorAt(catalog: RoomCatalog, x: number, y: number): boolean {
	return catalog.outdoor.some((entry) => zoneContains(entry.zone, x, y));
}

export function roomNear(room: IndoorRoom, x: number, y: number, padding: number): boolean {
	return room.zones.some((entry) => distanceToZone(entry.zone, x, y) <= padding);
}

/** Floor geometry wins. A room plaque selects that room when the click misses the floor. */
export function roomAtPointer(catalog: RoomCatalog, x: number, y: number): IndoorRoom | null {
	const inside = smallestIndoor(catalog, x, y);

	if (inside) {
		return inside;
	}

	for (const room of catalog.indoor) {
		if (room.signs.some((sign) => rectContains(sign, x, y))) {
			return room;
		}
	}

	return null;
}

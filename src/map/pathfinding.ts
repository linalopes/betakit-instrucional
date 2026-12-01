import {
	prepareFootprintQuery,
	type CollisionRect,
	type FootprintQuery,
} from './avatarMotion';

/** Navigation cell size in world pixels. */
export const NAVIGATION_CELL = 8;

/** How far a blocked tap may move to the nearest walkable point. */
export const DESTINATION_RESOLVE_RADIUS = 32;

const CONNECT_RADIUS = 8;
const SQRT2 = Math.SQRT2;

export type RoutePoint = {
	x: number;
	y: number;
};

export type RouteResult = {
	ok: boolean;
	destination: RoutePoint | null;
	waypoints: RoutePoint[];
	expanded: number;
	milliseconds: number;
	reason: 'ready' | 'blocked' | 'unreachable';
};

export type NavigationGrid = {
	cell: number;
	columns: number;
	rows: number;
	blockedCells: number;
	buildMilliseconds: number;
	blocked: (x: number, y: number) => boolean;
	findRoute: (fromX: number, fromY: number, toX: number, toY: number) => RouteResult;
	overlapping: FootprintQuery['overlapping'];
};

type HeapItem = {
	index: number;
	f: number;
	g: number;
};

const NEIGHBORS = [
	{ x: 1, y: 0, cost: 1 },
	{ x: -1, y: 0, cost: 1 },
	{ x: 0, y: 1, cost: 1 },
	{ x: 0, y: -1, cost: 1 },
	{ x: 1, y: 1, cost: SQRT2 },
	{ x: 1, y: -1, cost: SQRT2 },
	{ x: -1, y: 1, cost: SQRT2 },
	{ x: -1, y: -1, cost: SQRT2 },
];

function heuristic(from: number, to: number, columns: number): number {
	const dx = Math.abs((from % columns) - (to % columns));
	const dy = Math.abs(Math.floor(from / columns) - Math.floor(to / columns));
	const diagonal = Math.min(dx, dy);
	const straight = Math.max(dx, dy) - diagonal;
	return straight + diagonal * SQRT2;
}

function pushHeap(heap: HeapItem[], item: HeapItem): void {
	heap.push(item);
	let index = heap.length - 1;

	while (index > 0) {
		const parent = (index - 1) >> 1;

		if (compareHeap(heap[index], heap[parent]) >= 0) {
			break;
		}

		const swap = heap[parent];
		heap[parent] = heap[index];
		heap[index] = swap;
		index = parent;
	}
}

function popHeap(heap: HeapItem[]): HeapItem | undefined {
	const root = heap[0];
	const last = heap.pop();

	if (!root || heap.length === 0 || !last) {
		return root;
	}

	heap[0] = last;
	let index = 0;

	while (true) {
		const left = index * 2 + 1;
		const right = left + 1;
		let smallest = index;

		if (left < heap.length && compareHeap(heap[left], heap[smallest]) < 0) {
			smallest = left;
		}

		if (right < heap.length && compareHeap(heap[right], heap[smallest]) < 0) {
			smallest = right;
		}

		if (smallest === index) {
			break;
		}

		const swap = heap[smallest];
		heap[smallest] = heap[index];
		heap[index] = swap;
		index = smallest;
	}

	return root;
}

function compareHeap(left: HeapItem, right: HeapItem): number {
	if (left.f !== right.f) {
		return left.f - right.f;
	}

	if (left.g !== right.g) {
		return left.g - right.g;
	}

	return left.index - right.index;
}

function resolveDestination(
	x: number,
	y: number,
	fromX: number,
	fromY: number,
	blocked: (x: number, y: number) => boolean,
	segmentClear: (x1: number, y1: number, x2: number, y2: number) => boolean,
): RoutePoint | null {
	if (!blocked(x, y)) {
		return { x, y };
	}

	let nearest: RoutePoint | null = null;
	let nearestDistance = Infinity;
	let visible: RoutePoint | null = null;
	let visibleDistance = Infinity;

	for (let offsetY = -DESTINATION_RESOLVE_RADIUS; offsetY <= DESTINATION_RESOLVE_RADIUS; offsetY += 4) {
		for (let offsetX = -DESTINATION_RESOLVE_RADIUS; offsetX <= DESTINATION_RESOLVE_RADIUS; offsetX += 4) {
			const distance = Math.hypot(offsetX, offsetY);

			if (distance === 0 || distance > DESTINATION_RESOLVE_RADIUS) {
				continue;
			}

			const point = { x: x + offsetX, y: y + offsetY };

			if (blocked(point.x, point.y)) {
				continue;
			}

			if (distance < nearestDistance) {
				nearest = point;
				nearestDistance = distance;
			}

			if (distance < visibleDistance && segmentClear(fromX, fromY, point.x, point.y)) {
				visible = point;
				visibleDistance = distance;
			}
		}
	}

	return visible ?? nearest;
}

function nearestCell(
	x: number,
	y: number,
	columns: number,
	rows: number,
	walkable: Uint8Array,
	cellCenter: (index: number) => RoutePoint,
	segmentClear: (x1: number, y1: number, x2: number, y2: number) => boolean,
): number {
	const originX = Math.min(columns - 1, Math.max(0, Math.floor(x / NAVIGATION_CELL)));
	const originY = Math.min(rows - 1, Math.max(0, Math.floor(y / NAVIGATION_CELL)));
	let best = -1;
	let bestDistance = Infinity;

	for (let offsetY = -CONNECT_RADIUS; offsetY <= CONNECT_RADIUS; offsetY += 1) {
		for (let offsetX = -CONNECT_RADIUS; offsetX <= CONNECT_RADIUS; offsetX += 1) {
			const cellX = originX + offsetX;
			const cellY = originY + offsetY;

			if (cellX < 0 || cellY < 0 || cellX >= columns || cellY >= rows) {
				continue;
			}

			const index = cellY * columns + cellX;

			if (walkable[index] === 0) {
				continue;
			}

			const center = cellCenter(index);
			const distance = Math.hypot(center.x - x, center.y - y);

			if (distance < bestDistance && segmentClear(x, y, center.x, center.y)) {
				best = index;
				bestDistance = distance;
			}
		}
	}

	return best;
}

function search(
	start: number,
	goal: number,
	columns: number,
	rows: number,
	walkable: Uint8Array,
	segmentClear: (x1: number, y1: number, x2: number, y2: number) => boolean,
	cellCenter: (index: number) => RoutePoint,
): { path: number[]; expanded: number } {
	const limit = columns * rows;
	const gScore = new Float64Array(limit);
	const parent = new Int32Array(limit);
	gScore.fill(Number.POSITIVE_INFINITY);
	parent.fill(-1);
	gScore[start] = 0;
	const heap: HeapItem[] = [{ index: start, f: heuristic(start, goal, columns), g: 0 }];
	let expanded = 0;

	while (heap.length > 0 && expanded < limit) {
		const current = popHeap(heap);

		if (!current || current.g > gScore[current.index]) {
			continue;
		}

		if (current.index === goal) {
			const path: number[] = [];
			let cursor = goal;

			while (cursor !== -1) {
				path.push(cursor);
				cursor = parent[cursor];
			}

			path.reverse();
			return { path, expanded };
		}

		expanded += 1;
		const cellX = current.index % columns;
		const cellY = Math.floor(current.index / columns);
		const from = cellCenter(current.index);

		for (const neighbor of NEIGHBORS) {
			const nextX = cellX + neighbor.x;
			const nextY = cellY + neighbor.y;

			if (nextX < 0 || nextY < 0 || nextX >= columns || nextY >= rows) {
				continue;
			}

			const next = nextY * columns + nextX;

			if (walkable[next] === 0) {
				continue;
			}

			const to = cellCenter(next);

			if (!segmentClear(from.x, from.y, to.x, to.y)) {
				continue;
			}

			const score = current.g + neighbor.cost;

			if (score >= gScore[next]) {
				continue;
			}

			gScore[next] = score;
			parent[next] = current.index;
			pushHeap(heap, { index: next, f: score + heuristic(next, goal, columns), g: score });
		}
	}

	return { path: [], expanded };
}

function simplify(
	points: RoutePoint[],
	segmentClear: (x1: number, y1: number, x2: number, y2: number) => boolean,
): RoutePoint[] {
	if (points.length < 3) {
		return points;
	}

	const simplified = [points[0]];
	let anchor = 0;

	while (anchor < points.length - 1) {
		let farthest = anchor + 1;

		for (let index = points.length - 1; index > anchor + 1; index -= 1) {
			if (segmentClear(points[anchor].x, points[anchor].y, points[index].x, points[index].y)) {
				farthest = index;
				break;
			}
		}

		simplified.push(points[farthest]);
		anchor = farthest;
	}

	return simplified;
}

export function createNavigationGrid(
	obstacles: readonly CollisionRect[],
	worldWidth: number,
	worldHeight: number,
): NavigationGrid {
	const started = performance.now();
	const query = prepareFootprintQuery(obstacles, worldWidth, worldHeight);
	const columns = Math.ceil(worldWidth / NAVIGATION_CELL);
	const rows = Math.ceil(worldHeight / NAVIGATION_CELL);
	const walkable = new Uint8Array(columns * rows);
	let blockedCells = 0;

	for (let row = 0; row < rows; row += 1) {
		for (let column = 0; column < columns; column += 1) {
			const x = (column + 0.5) * NAVIGATION_CELL;
			const y = (row + 0.5) * NAVIGATION_CELL;
			const index = row * columns + column;

			if (query.blocked(x, y)) {
				blockedCells += 1;
			} else {
				walkable[index] = 1;
			}
		}
	}

	const cellCenter = (index: number): RoutePoint => ({
		x: ((index % columns) + 0.5) * NAVIGATION_CELL,
		y: (Math.floor(index / columns) + 0.5) * NAVIGATION_CELL,
	});

	return {
		cell: NAVIGATION_CELL,
		columns,
		rows,
		blockedCells,
		buildMilliseconds: performance.now() - started,
		blocked: (x, y) => query.blocked(x, y),
		overlapping: (x, y) => query.overlapping(x, y),
		findRoute(fromX: number, fromY: number, toX: number, toY: number): RouteResult {
			const searchStarted = performance.now();
			const destination = resolveDestination(toX, toY, fromX, fromY, query.blocked, query.segmentClear);
			const fail = (reason: 'blocked' | 'unreachable'): RouteResult => ({
				ok: false,
				destination: null,
				waypoints: [],
				expanded: 0,
				milliseconds: performance.now() - searchStarted,
				reason,
			});

			if (!destination) {
				return fail('blocked');
			}

			if (query.segmentClear(fromX, fromY, destination.x, destination.y)) {
				return {
					ok: true,
					destination,
					waypoints: [{ x: destination.x, y: destination.y }],
					expanded: 0,
					milliseconds: performance.now() - searchStarted,
					reason: 'ready',
				};
			}

			const start = nearestCell(fromX, fromY, columns, rows, walkable, cellCenter, query.segmentClear);
			const goal = nearestCell(destination.x, destination.y, columns, rows, walkable, cellCenter, query.segmentClear);

			if (start < 0 || goal < 0) {
				return fail('unreachable');
			}

			const result = search(start, goal, columns, rows, walkable, query.segmentClear, cellCenter);

			if (result.path.length === 0) {
				return {
					...fail('unreachable'),
					expanded: result.expanded,
					milliseconds: performance.now() - searchStarted,
				};
			}

			const points: RoutePoint[] = [{ x: fromX, y: fromY }];

			for (const index of result.path) {
				points.push(cellCenter(index));
			}

			points.push(destination);
			const smoothed = simplify(points, query.segmentClear);

			return {
				ok: true,
				destination,
				waypoints: smoothed.slice(1),
				expanded: result.expanded,
				milliseconds: performance.now() - searchStarted,
				reason: 'ready',
			};
		},
	};
}

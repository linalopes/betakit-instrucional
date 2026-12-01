import Phaser from 'phaser';
import type { ParticipantAvatar } from '../avatar/participant';
import {
	WALK_SPEED,
	facingFromInput,
	integrateAvatar,
	movementVector,
	readCollisions,
	readDefaultSpawn,
	spawnConflicts,
	type CollisionRect,
} from './avatarMotion';

const MOVEMENT_CODES = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'KeyA', 'KeyD', 'KeyW', 'KeyS'];
const MAX_DELTA_MS = 100;

export type AvatarPose = {
	x: number;
	y: number;
	facing: string;
	moving: boolean;
};

export type AvatarFollowCamera = {
	resumeFollow: () => void;
	follow: (x: number, y: number, delta: number) => void;
};

function portraitViewport(): boolean {
	return window.matchMedia('(orientation: portrait)').matches;
}

function interactiveFocus(): boolean {
	const element = document.activeElement;

	if (!(element instanceof HTMLElement) || element === document.body) {
		return false;
	}

	const tag = element.tagName;
	return (
		tag === 'BUTTON' ||
		tag === 'A' ||
		tag === 'INPUT' ||
		tag === 'SELECT' ||
		tag === 'TEXTAREA' ||
		element.isContentEditable
	);
}

export class AvatarPresence {
	private readonly sprite: Phaser.GameObjects.Sprite;
	private readonly obstacles: CollisionRect[];
	private readonly held = new Set<string>();
	private readonly orientation: MediaQueryList;
	private facing: string;
	private moving = false;
	private hadInput = false;
	private suspended = false;
	private removed = false;

	constructor(
		private readonly scene: Phaser.Scene,
		avatar: ParticipantAvatar,
		mapData: unknown,
		private readonly worldWidth: number,
		private readonly worldHeight: number,
		depth: number,
		private readonly camera: AvatarFollowCamera,
	) {
		const collisions = readCollisions(mapData);

		if (collisions.unsupported.length > 0) {
			console.warn(
				'Unsupported collision objects:',
				collisions.unsupported.map((entry) => `${entry.name} (${entry.id}): ${entry.reason}`).join('; '),
			);
		}

		this.obstacles = collisions.rects;
		const spawn = readDefaultSpawn(mapData, avatar.manifest.directionOrder);
		const conflict = spawnConflicts(spawn, this.obstacles, worldWidth, worldHeight);

		if (conflict.outside || conflict.overlaps.length > 0) {
			const hits = conflict.overlaps.map((entry) => `${entry.name} (${entry.id})`).join(', ');
			console.error(
				`Spawn ${spawn.name} (${spawn.id}) at ${spawn.x}, ${spawn.y} is invalid.` +
					`${conflict.outside ? ' The footprint leaves the world.' : ''}` +
					`${hits ? ` Overlaps ${hits}.` : ''}`,
			);
		}

		const texture = scene.textures.addCanvas('participant-avatar', avatar.sheet);

		if (!texture) {
			throw new Error('Could not register the avatar canvas.');
		}

		scene.textures.addSpriteSheet('', texture, {
			frameWidth: avatar.manifest.frameWidth,
			frameHeight: avatar.manifest.frameHeight,
		});

		for (const [name, definition] of Object.entries(avatar.manifest.animations.definitions)) {
			scene.anims.create({
				key: `avatar-${name}`,
				frames: scene.anims.generateFrameNumbers('participant-avatar', { frames: definition.frames }),
				frameRate: definition.frameRate,
				repeat: definition.repeat,
			});
		}

		this.facing = spawn.facing;
		this.sprite = scene.add.sprite(spawn.x, spawn.y, 'participant-avatar');
		this.sprite.setOrigin(
			avatar.manifest.anchor.x / avatar.manifest.frameWidth,
			avatar.manifest.anchor.y / avatar.manifest.frameHeight,
		);
		this.sprite.setDepth(depth);
		this.play(false);

		this.orientation = window.matchMedia('(orientation: portrait)');
		window.addEventListener('keydown', this.onKeyDown);
		window.addEventListener('keyup', this.onKeyUp);
		window.addEventListener('blur', this.clearHeld);
		document.addEventListener('visibilitychange', this.onVisibility);
		this.orientation.addEventListener('change', this.clearHeld);
		scene.events.once('shutdown', () => {
			this.destroy();
		});
	}

	suspend(): void {
		this.suspended = true;
		this.held.clear();
		this.hadInput = false;
		this.moving = false;
		this.play(false);
	}

	resume(): void {
		this.suspended = false;
		this.held.clear();
		this.hadInput = false;
	}

	place(x: number, y: number, facing: string): void {
		if (this.removed) {
			return;
		}

		this.held.clear();
		this.hadInput = false;
		this.facing = facing;
		this.moving = false;
		this.sprite.setPosition(x, y);
		this.play(false);
	}

	pose(): AvatarPose {
		return {
			x: this.sprite.x,
			y: this.sprite.y,
			facing: this.facing,
			moving: this.moving,
		};
	}

	update(delta: number): void {
		if (this.removed) {
			return;
		}

		const active = this.navigationActive();

		if (!active || this.suspended) {
			this.held.clear();
			this.hadInput = false;
		}

		const input = movementVector(
			this.held.has('ArrowLeft') || this.held.has('KeyA'),
			this.held.has('ArrowRight') || this.held.has('KeyD'),
			this.held.has('ArrowUp') || this.held.has('KeyW'),
			this.held.has('ArrowDown') || this.held.has('KeyS'),
		);
		const hasInput = input.x !== 0 || input.y !== 0;

		if (hasInput && !this.hadInput && !this.suspended) {
			this.camera.resumeFollow();
		}

		this.hadInput = hasInput;
		this.facing = facingFromInput(input.x, input.y, this.facing);

		const seconds = Math.min(Math.max(delta, 0), MAX_DELTA_MS) / 1000;
		const next = integrateAvatar(
			this.sprite.x,
			this.sprite.y,
			input.x * WALK_SPEED,
			input.y * WALK_SPEED,
			seconds,
			this.obstacles,
			this.worldWidth,
			this.worldHeight,
		);

		this.sprite.setPosition(next.x, next.y);
		this.moving = next.moved;
		this.play(next.moved);

		if (!portraitViewport() && document.visibilityState === 'visible') {
			this.camera.follow(this.sprite.x, this.sprite.y, delta);
		}
	}

	destroy(): void {
		if (this.removed) {
			return;
		}

		this.removed = true;
		this.held.clear();
		window.removeEventListener('keydown', this.onKeyDown);
		window.removeEventListener('keyup', this.onKeyUp);
		window.removeEventListener('blur', this.clearHeld);
		document.removeEventListener('visibilitychange', this.onVisibility);
		this.orientation.removeEventListener('change', this.clearHeld);
		this.sprite.destroy();

		if (this.scene.textures.exists('participant-avatar')) {
			this.scene.textures.remove('participant-avatar');
		}
	}

	private navigationActive(): boolean {
		return (
			!this.removed &&
			!this.suspended &&
			!portraitViewport() &&
			document.visibilityState === 'visible' &&
			document.hasFocus() &&
			!interactiveFocus()
		);
	}

	private play(walking: boolean): void {
		const key = `avatar-${walking ? 'walk' : 'idle'}-${this.facing}`;

		if (this.sprite.anims.currentAnim?.key !== key) {
			this.sprite.anims.play(key, true);
		}
	}

	private readonly onKeyDown = (event: KeyboardEvent): void => {
		if (!MOVEMENT_CODES.includes(event.code) || !this.navigationActive()) {
			return;
		}

		event.preventDefault();
		this.held.add(event.code);
	};

	private readonly onKeyUp = (event: KeyboardEvent): void => {
		this.held.delete(event.code);
	};

	private readonly clearHeld = (): void => {
		this.held.clear();
		this.hadInput = false;
	};

	private readonly onVisibility = (): void => {
		if (document.visibilityState !== 'visible') {
			this.clearHeld();
		}
	};
}

import type { AvatarConfig, AvatarManifest, AvatarPalette } from './types';
import { validateConfig } from './validate';

/** sessionStorage key reserved for the Phase 05D makerspace handoff. */
export const avatarSessionKey = 'betakit.avatar.session.v1';

const avatarSessionVersion = 1;

function isRecord(value: unknown): value is Record<string, unknown> {
	return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function configFromRecord(manifest: AvatarManifest, value: unknown): AvatarConfig | null {
	if (!isRecord(value)) {
		return null;
	}

	const config: AvatarConfig = {};

	for (const categoryId of Object.keys(manifest.categories)) {
		const selected = value[categoryId];

		if (typeof selected !== 'string') {
			return null;
		}

		config[categoryId] = selected;
	}

	return config;
}

/** Read a validated option map. Missing, stale, or invalid records return null. */
export function readAvatarSession(manifest: AvatarManifest, palette: AvatarPalette): AvatarConfig | null {
	try {
		const raw = sessionStorage.getItem(avatarSessionKey);

		if (!raw) {
			return null;
		}

		const parsed: unknown = JSON.parse(raw);

		if (!isRecord(parsed) || parsed.version !== avatarSessionVersion) {
			return null;
		}

		const config = configFromRecord(manifest, parsed.config);

		if (!config) {
			return null;
		}

		validateConfig(manifest, palette, config);
		return config;
	} catch {
		return null;
	}
}

/** Store the schema version and option identifiers. Image data is never written. */
export function writeAvatarSession(
	manifest: AvatarManifest,
	palette: AvatarPalette,
	config: AvatarConfig,
): void {
	try {
		validateConfig(manifest, palette, config);
		const stored = configFromRecord(manifest, config);

		if (!stored) {
			return;
		}

		sessionStorage.setItem(
			avatarSessionKey,
			JSON.stringify({
				version: avatarSessionVersion,
				config: stored,
			}),
		);
	} catch {
		// Private mode and blocked storage still allow the participant to continue.
	}
}

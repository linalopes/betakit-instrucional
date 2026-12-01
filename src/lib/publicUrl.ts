/**
 * Prefix a site path with the Astro base.
 * `import.meta.env.BASE_URL` is the only source of that path.
 */
export function publicUrl(path: string): string {
	const base = import.meta.env.BASE_URL;
	const prefix = base.endsWith('/') ? base : `${base}/`;

	return `${prefix}${path.replace(/^\/+/, '')}`;
}

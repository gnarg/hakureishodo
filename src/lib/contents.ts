/// <reference types="vite/client" />
import gallery from '../../content/gallery.json';

/**
 * All site content is owned by this repo and bundled at build time.
 *
 * - Text: `content/<lang>/<key>.md` (one file per translation key). Files contain
 *   HTML/markdown rendered by `marked` in the page — no runtime backend needed.
 * - Images: `content/gallery.json` lists gallery images in display order; the
 *   files themselves are served from the R2 bucket behind static.hakureishodo.art.
 */

const contentModules = import.meta.glob('../../content/*/*.md', {
	query: '?raw',
	import: 'default',
	eager: true
}) as Record<string, string>;

const dicts: Record<string, Record<string, string>> = {};
for (const [path, raw] of Object.entries(contentModules)) {
	const match = /\/content\/(en|ja)\/([A-Za-z0-9_]+)\.md$/.exec(path);
	if (!match) continue;
	const [, lang, key] = match;
	(dicts[lang] ??= {})[key] = raw.trim();
}

const getTranslations = async (language: string): Promise<Record<string, string>> => {
	return dicts[language] ?? {};
};

const getImages = async (): Promise<{ src: string; thumbnail: string }[]> => {
	const base = gallery.base.endsWith('/') ? gallery.base : gallery.base + '/';
	return gallery.images.map((image) => ({
		src: base + image.image,
		thumbnail: base + image.thumbnail
	}));
};

export { getTranslations, getImages };

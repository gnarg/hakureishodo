import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';

const REQUIRED_KEYS = ['introduction', 'bio', 'richmond_class', 'community_class', 'what_to_bring'];

function keysFor(lang: string): string[] {
	return readdirSync(`content/${lang}`)
		.filter((f) => f.endsWith('.md'))
		.map((f) => f.replace(/\.md$/, ''))
		.sort();
}

describe('text content', () => {
	it('contains every key the page renders, in both languages', () => {
		for (const lang of ['en', 'ja']) {
			const keys = keysFor(lang);
			for (const key of REQUIRED_KEYS) {
				expect(keys, `${lang}/${key}.md missing`).toContain(key);
			}
		}
	});

	it('en and ja key sets match exactly', () => {
		expect(keysFor('en')).toEqual(keysFor('ja'));
	});

	it('every content file is non-empty', () => {
		for (const lang of ['en', 'ja']) {
			for (const key of keysFor(lang)) {
				const text = readFileSync(`content/${lang}/${key}.md`, 'utf8').trim();
				expect(text.length, `content/${lang}/${key}.md is empty`).toBeGreaterThan(0);
			}
		}
	});
});

describe('gallery.json', () => {
	const gallery = JSON.parse(readFileSync('content/gallery.json', 'utf8')) as {
		base: string;
		images: { image: string; thumbnail: string }[];
	};

	it('has a base URL ending with /', () => {
		expect(gallery.base.endsWith('/')).toBe(true);
	});

	it('every entry has image and thumbnail filenames', () => {
		expect(gallery.images.length).toBeGreaterThan(0);
		for (const entry of gallery.images) {
			expect(entry.image, 'missing image').toBeTruthy();
			expect(entry.thumbnail, `missing thumbnail for ${entry.image}`).toBeTruthy();
		}
	});

	it('has no duplicate filenames', () => {
		const names = gallery.images.flatMap((e) => [e.image, e.thumbnail]);
		expect(new Set(names).size).toBe(names.length);
	});
});

#!/usr/bin/env node
/**
 * One-time migration helper: pulls text content from the legacy PocketBase backend
 * (https://db.guymon.family, world-readable) into content/<lang>/<key>.md.
 *
 * NOTE: as of the repo-owned-content migration, THIS REPO IS THE SOURCE OF TRUTH.
 * Only run this if you deliberately want to overwrite content/*.md with whatever
 * PocketBase currently holds (e.g. to capture edits made in the old admin UI
 * before it was retired).
 *
 * Usage: node scripts/pull-content.mjs
 */
import { mkdirSync, writeFileSync } from 'node:fs';

const PB = 'https://db.guymon.family';

async function fetchAll(collection) {
	const items = [];
	let page = 1;
	for (;;) {
		const res = await fetch(`${PB}/api/collections/${collection}/records?perPage=100&page=${page}`);
		if (!res.ok) throw new Error(`${collection}: HTTP ${res.status} ${await res.text()}`);
		const data = await res.json();
		items.push(...data.items);
		if (page >= data.totalPages) break;
		page += 1;
	}
	return items;
}

const contents = await fetchAll('hakureishodo_contents');
for (const rec of contents) {
	const dir = `content/${rec.language}`;
	mkdirSync(dir, { recursive: true });
	const file = `${dir}/${rec.name}.md`;
	writeFileSync(file, rec.content.replace(/\r\n/g, '\n').trim() + '\n');
	console.log('wrote', file);
}
console.log(`Done: ${contents.length} content records.`);

#!/usr/bin/env node
/**
 * Add a gallery image: generates a thumbnail, uploads both to the R2 bucket,
 * and registers the pair in content/gallery.json.
 *
 * Filenames are content-hashed (…-<sha8>.ext) so Cloudflare never serves a stale
 * image for an updated entry — no cache purge needed.
 *
 * Usage:
 *   npm run image:add -- /path/to/photo.jpg            # append at end
 *   npm run image:add -- /path/to/photo.jpg --first    # insert at start
 *
 * Required environment (see .env.example):
 *   R2_BUCKET              bucket name (e.g. hakureishodo-static)
 *   plus wrangler auth, either:
 *     CLOUDFLARE_API_TOKEN + CLOUDFLARE_ACCOUNT_ID, or
 *     R2_ACCESS_KEY_ID + R2_SECRET_ACCESS_KEY + R2_ACCOUNT_ID
 *
 * Reordering or removing images needs no upload — just edit content/gallery.json.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdtempSync, rmSync, existsSync } from 'node:fs';
import { basename, extname } from 'node:path';
import sharp from 'sharp';

const MIME = {
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.gif': 'image/gif'
};
const THUMB_WIDTH = 300;
const GALLERY_FILE = 'content/gallery.json';

// Auto-load .env (gitignored) so `npm run image:add` works without manual exports.
if (existsSync('.env')) {
	for (const line of readFileSync('.env', 'utf8').split('\n')) {
		const m = /^\s*([A-Za-z0-9_]+)\s*=\s*(.*?)\s*$/.exec(line);
		if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, '');
	}
}

function fail(msg) {
	console.error('error:', msg);
	process.exit(1);
}

const args = process.argv.slice(2);
const first = args.includes('--first');
const file = args.find((a) => !a.startsWith('--'));
if (!file) fail('usage: npm run image:add -- /path/to/photo.jpg [--first]');

const bucket = process.env.R2_BUCKET || fail('R2_BUCKET environment variable is not set');
const ext = extname(file).toLowerCase();
const mime = MIME[ext] || fail(`unsupported image extension: ${ext}`);

const bytes = readFileSync(file);
const hash = createHash('sha256').update(bytes).digest('hex').slice(0, 8);
const stem = basename(file, extname(file));
const name = `images_${stem}-${hash}${ext}`;
const thumbName = `images_thumb-${stem}-${hash}${ext}`;

const tmp = mkdtempSync('gallery-tmp-');
try {
	const thumbPath = `${tmp}/${thumbName}`;
	await sharp(bytes).resize({ width: THUMB_WIDTH, withoutEnlargement: true }).toFile(thumbPath);

	upload(bucket, name, file, mime);
	upload(bucket, thumbName, thumbPath, mime);

	const gallery = JSON.parse(readFileSync(GALLERY_FILE, 'utf8'));
	const entry = { image: name, thumbnail: thumbName };
	if (first) gallery.images.unshift(entry);
	else gallery.images.push(entry);
	writeFileSync(GALLERY_FILE, JSON.stringify(gallery, null, 2) + '\n');

	console.log(`Added to gallery (${first ? 'first' : 'last'}): ${name} + ${thumbName}`);
	console.log('Commit content/gallery.json to deploy the change.');
} finally {
	rmSync(tmp, { recursive: true, force: true });
}

function upload(bucket, key, path, contentType) {
	const r = spawnSync(
		'npx',
		[
			'-y',
			'wrangler',
			'r2',
			'object',
			'put',
			`${bucket}/images/gallery/${key}`,
			'--file',
			path,
			'--content-type',
			contentType
		],
		{ stdio: 'inherit', shell: process.platform === 'win32' }
	);
	if (r.status !== 0)
		fail(`upload of ${key} failed (wrangler exit ${r.status}); gallery.json not modified`);
	console.log(`uploaded images/gallery/${key}`);
}

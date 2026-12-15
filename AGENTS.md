# hakureishodo.art — Project Guidelines

## Project Overview

A **static single-page art gallery site** built with **SvelteKit** (`@sveltejs/adapter-static`).
It renders a gallery of images and localized text for **hakureishodo.art**. All text content
lives **in this repo** (`content/`) and is bundled at build time; gallery images are served
from an **R2 bucket** behind `static.hakureishodo.art`. The build is fully prerendered
(`prerender = true`, `ssr = false`).

The generated site is exported to `build/` and deployed automatically by Cloudflare on
pushes to `main`. Gallery images live in the R2 bucket backing `static.hakureishodo.art`.

## Stack

- **Framework:** SvelteKit 2 + Svelte 4 + Vite 5
- **Language:** TypeScript (strict), `$lib` path alias for shared code
- **Content:** local markdown/HTML files in `content/`, bundled at build time (no runtime backend)
- **Static assets:** gallery images served from `https://static.hakureishodo.art/images/gallery/` (R2)
- **i18n:** `svelte-i18n` with `en` and `ja` locales, sourced from `content/<lang>/*.md`
- **Image pipeline:** `sharp` (thumbnail generation) + `wrangler` (R2 upload, run via `npx`)
- **Testing:** Vitest (includes content/gallery validation)
- **Tooling:** ESLint (flat config) + Prettier + TypeScript strict
- **Env:** Node `v22.9.0` (`.node-version`), `engine-strict=true` in `.npmrc`, Nix flake dev shell

## Key Files & Data Flow

- `content/en/*.md`, `content/ja/*.md` — **the text content, source of truth.** One file per
  translation key (`introduction`, `bio`, `richmond_class`, `community_class`, `what_to_bring`).
  Files contain HTML/markdown rendered by `marked`; edit and commit directly.
- `content/gallery.json` — **image manifest**: `{ base, images: [{ image, thumbnail }] }`.
  Array order = display order. Edit to reorder or remove images (no re-upload needed).
- `src/lib/contents.ts` — build-time loader: globs `content/*/*.md` into translation dicts
  and maps `gallery.json` entries to full URLs. No runtime backend calls.
- `src/routes/+page.ts` — load function: registers i18n locales (`en`/`ja`) from local
  content, reads locale from `?lang=` or falls back to `en`, provides gallery images.
- `src/routes/+layout.ts` — enables prerendering.
- `src/routes/+page.svelte` — the single page UI (image gallery + localized copy).
- `static/css/main.css`, `static/js/main.min.js` — hand-managed static assets in `static/`.
- `scripts/add-image.mjs` — add a gallery image (thumbnail + R2 upload + manifest update).
- `scripts/pull-content.mjs` — legacy one-time migration from PocketBase (see warning inside;
  the repo, not PocketBase, is the source of truth).
- Non-gallery images (stamp, teacher avatar) are hardcoded URLs under
  `https://static.hakureishodo.art/images/`.

## Common Commands

```bash
npm install           # install dependencies
npm run dev          # start dev server
npm run dev -- --open # dev server + open browser
npm run build       # production build (outputs to build/)
npm run preview    # preview the production build
npm run check      # type-check with svelte-check
npm run test     # run Vitest tests (includes content/gallery validation)
npm run lint    # prettier --check + eslint
npm run format # prettier --write (auto-fix formatting)
npm run image:add -- /path/to/photo.jpg          # add gallery image (needs .env, see env.example)
npm run image:add -- /path/to/photo.jpg --first  # insert at start of gallery
```

Always run `npm run check` and `npm run lint` (plus `npm run test`) after making changes.

## Content Workflow (agent-managed)

**Text:** edit/add `content/<lang>/<key>.md` → `npm run test` (validates en/ja key parity
and the gallery manifest) → commit → push a branch → PR → merge to `main` → Cloudflare
auto-deploys. Rollback = revert + merge. No credentials needed for text changes.

**Images:** `npm run image:add -- <file>` generates a 300px thumbnail, uploads both files
to R2 with content-hashed filenames (so Cloudflare never serves a stale image; no cache
purge needed), and appends the entry to `content/gallery.json`. Commit the manifest change
and open a PR. Reordering/removal: edit `content/gallery.json` only — no upload needed.

**Credentials:** `.env` (gitignored, template in `env.example`) is auto-loaded by
`add-image.mjs` — no manual exports needed. Use a scoped R2 API token; never commit secrets.

### R2 hosting notes (verified 2026-12-15)

- The R2 S3-style credentials in `.env` (`R2_ACCOUNT_ID`/`R2_ACCESS_KEY_ID`/
  `R2_SECRET_ACCESS_KEY`, bucket `hakureishodo`) **authenticate and can read/write/delete
  objects** — verified with `wrangler r2 object put/get/delete` and direct SigV4 requests.
- The token is scoped: bucket listing and Cloudflare API calls (e.g. `wrangler r2 bucket
info`) are denied. That is expected; only object ops on the granted bucket work.
- ⚠️ **Known issue:** objects uploaded with these credentials do **not** appear on
  `https://static.hakureishodo.art/...` (404). Existing 2024 images serve fine and their
  ETags match the bucket copies, but fresh probe objects stayed 404 (not a cache issue:
  `cf-cache-status: DYNAMIC`, cache-buster and 45s recheck also 404). Conclusion: the
  custom domain is **not** publicly mapped to the bucket these credentials write to (or a
  Worker/manifest sits in between). **Until the owner maps `static.hakureishodo.art` to
  bucket `hakureishodo` (R2 dashboard → bucket → Public Development Settings → Custom
  Domains) or reissues credentials for the actually-served bucket, `image:add` uploads
  will not go live.**
- Verify recipe after any mapping change: upload a uniquely-named probe object, then
  `curl -I https://static.hakureishodo.art/<key>` — expect 200. Compare public ETag vs
  `HEAD` via the S3 API to confirm the domain serves the same bucket.

## Code Style

- Follow existing SvelteKit conventions; keep components/layouts consistent with `+page.svelte`.
- TypeScript strict mode is on (`strict: true`, `allowJs`, `checkJs`). Add types rather than relying on `any`.
- Import shared modules via the `$lib` alias (e.g. `$lib/contents`).
- Keep functions small (< 50 lines) and add comments only for non-obvious logic.
- Keep i18n content in `content/<lang>/*.md` files, not hardcoded strings.
- Content files are trusted, author-controlled HTML rendered via `{@html}`; changes must go
  through the repo (reviewed via PR), never through untrusted input.

**Prettier** is configured (`prettier-plugin-svelte`) — run `npm run format` to auto-fix.

## Git & Branching

- Use short, descriptive commit messages (conventional style: `feat`/`fix`/`refactor`/`docs`/`test`/`chore`).
- Make small, atomic commits — one concern per commit.
- **Never push directly to `main`.** Create a feature branch, then open a PR for review.
- Keep the working tree clean before switching branches.

## Safety & Env

- Never commit secrets or API keys.
- `.env` files are gitignored; use `env.example` for templates only.
- Validate user input and handle errors explicitly; no silent failures.

## Deployment

The site is a fully static/prerendered build (`npm run build`); Cloudflare builds and
deploys automatically on push to `main` — no server/SSR required. Gallery image files are
uploaded separately to the R2 bucket via `npm run image:add` (see Content Workflow).

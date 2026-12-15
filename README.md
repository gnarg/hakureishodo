# hakureishodo.art

Static single-page gallery site for hakureishodo.art. All text content lives in this repo
(`content/`) and is bundled at build time; gallery images are served from Cloudflare R2
behind `static.hakureishodo.art`. Pushes to `main` deploy automatically via Cloudflare.

See `AGENTS.md` for the full project guidelines and content workflow.

## Managing content

**Text** — edit `content/en/<key>.md` and `content/ja/<key>.md`
(`introduction`, `bio`, `richmond_class`, `community_class`, `what_to_bring`), then commit
and open a PR. No credentials needed. `npm run test` validates that en/ja stay in sync.

**Gallery images** — `npm run image:add -- /path/to/photo.jpg` (add `--first` to insert at
the start). This generates a thumbnail, uploads both files to R2 with content-hashed
filenames, and registers them in `content/gallery.json`. Reorder or remove images by
editing `content/gallery.json` directly. Requires `.env` (see `env.example`); it is loaded
automatically.

## R2 status notes (verified 2026-12-15)

- Bucket `hakureishodo` is correctly connected to `static.hakureishodo.art` (custom
  domain active; r2.dev public dev URL enabled).
- Uploads must use `wrangler --remote` (done for you by `npm run image:add`). Without
  `--remote`, wrangler 4.x may write to a **local emulation** — "Upload complete" is
  printed but the real bucket is untouched.
- The Cloudflare API token needs **Account › R2 Bucket Storage › Edit**; otherwise
  remote writes fail with `403 Authentication error`.
- Verify any upload: `curl -I https://static.hakureishodo.art/images/gallery/<file>`
  should return 200.

## Developing

```bash
npm install
npm run dev        # dev server (-- --open to open browser)
npm run build      # production build → build/
npm run preview    # preview the production build
npm run check      # type-check
npm run test       # tests (incl. content/gallery validation)
npm run lint       # prettier + eslint
```

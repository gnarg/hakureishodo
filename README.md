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

- The R2 credentials in `.env` authenticate and can read/write/delete objects in bucket
  `hakureishodo` (verified via wrangler and direct S3 requests). The token is scoped —
  bucket listing and Cloudflare API calls are denied, which is expected.
- ⚠️ **Open issue:** newly uploaded objects do **not** appear on
  `https://static.hakureishodo.art/` (404; not a caching artifact). The custom domain is
  apparently not publicly mapped to the bucket these credentials write to. Until the
  domain is pointed at bucket `hakureishodo` (R2 dashboard → bucket → Public Development
  Settings → Custom Domains) or credentials are reissued for the actually-served bucket,
  `image:add` uploads will not go live. Verify with a uniquely-named probe object:
  `curl -I https://static.hakureishodo.art/<key>` should return 200.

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

# Documents and media archive — 2026-12-02 (second pass)

Owner-requested continuation of the non-functional size reduction. No publication, deployment, database write or permission change.

## Outcome (tracked file content, before this report)

- Before: 5,639 files, 71,162,792 bytes. After: 5,533 files, 64,423,291 bytes (−6,739,501 bytes, −9.5%).
- Documents: 106 files, 2,532,276 bytes removed from the checkout.
- Images: 146 of 200 files in `public/catalog`, `public/yachts`, `public/experience-covers` re-encoded, 19,565,131 → 15,357,906 bytes (−4,207,225, −21.5%).

## Archived function sources

Nothing further to remove: the sources left the checkout in the first pass; only `supabase/functions/_archive/README.md` remains. Deployed functions were not deleted — that is a live production change and still needs an invocation audit and explicit approval.

## Documents archived

`docs/ux/` (all), `docs/qa/` reports not referenced by normative documents, code, scripts, migrations or the roadmap, `docs/newbuilds/screenshots/`, `docs/DESIGN_BIBLE.md` (v2.1, superseded by `/DESIGN.md`), `docs/UX_CONTRACT.md`, `docs/LAYOUT_MIGRATION.md`, `docs/audit/2026-06-18-taxonomy-simulation.md`.

Kept: `docs/canonical`, `docs/hardening`, `docs/security`, `docs/convergence`, `docs/design-system` (tooling inputs), `docs/audits`, `docs/specs`, `docs/content`, `docs/PROJECT_BIBLE.md`, `public/bible`, `public/design-bible.html` (publicly served, listed in `scripts/validate-fonts.mjs`). `CLAUDE.md` still names `docs/DESIGN_BIBLE.md` as history; `docs/DOCS_MAP.md` records where it now lives.

## Image method

JPEG quality 80 (progressive), WebP quality 78; URL, format and ICC profile unchanged. A file was rewritten only when it became at least 10% smaller. Eight photos wider than 1600 px were scaled down to 1600 px on the long side; floor plans and the masterplan keep their original dimensions. Median RGB PSNR against originals 40.9 dB, minimum 31.0 dB (`catalog/experiences/elephant-sanctuary.jpg`). The lowest-scoring photo and a floor-plan crop were compared side by side by eye.

## Restore

`myuno-cleanup-backup-2026-12-02-part2.zip` (project Files) holds the 106 documents and the originals of all 200 images with `cleanup-manifest.json` (SHA-256 verified) and `RESTORE.txt`. Extract an entry to the same path, or restore from Git commit `0d6d1c522`.

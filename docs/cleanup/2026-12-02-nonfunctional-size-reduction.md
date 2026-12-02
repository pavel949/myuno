# Non-functional size reduction — 2026-12-02

Owner-approved scope: reduce repository size without retiring application features. Repository: myUNO App, not myUNO-final. No publication, deployments, database writes, account changes or permission changes.

## Actual outcome, not the earlier estimate

- Before: 6,374 tracked files, 77,590,435 bytes (77.59 decimal MB).
- Removed 736 files; retained original `.claude/AGENTS.md`, root canonical instructions, security evidence referenced from surviving files, all application code, all migrations, all existing application tests and dependencies.
- Existing tracked files after cleanup: 71,158,340 bytes; gross reduction 6,432,095 bytes (8.29%), before this short report and final roadmap update.
- 27 images reduced by 1,304,544 bytes; all 200 catalogue/experience/yacht images together went from 20,869,675 to 19,565,131 bytes (−6.25%).
- Earlier 30–35% estimate was not supported by the actual compression experiment. Most media was already compressed; preserving dimensions and high fidelity yielded a smaller safe reduction.

Repository size is the sum of current tracked file content, not Git history, filesystem block allocation, installed dependencies or the complete download on a phone. Deleting source does not shrink historical Git objects.

## Archive and retention

`myuno-cleanup-backup-2026-12-02.zip` is saved outside the checkout in project Files. It contains 762 original file entries plus `cleanup-manifest.json` and `RESTORE.txt`: historical plugin payload, unreferenced historical evidence, archived function sources and originals of the 27 changed images. ZIP integrity and every SHA-256 were checked before cleanup. Repository metadata, dependencies and generated Python bytecode are excluded; the three removed bytecode files remain recoverable from Git history.

Referenced documents were retained conservatively, including transitive references. In particular, `docs/design-system/audit-baseline.json`, `primitive-adoption-register.json` and `route-surface-register.json` are active tooling inputs, not obsolete documentation. Referenced operational evidence and rollback SQL remain. The plugin directory retains original instructions and a short archive pointer, but no plugin installation or hooks.

26 previously archived function source files were removed from the checkout. Their README and earlier usage audit remain. **No deployed function was removed or changed.** External webhook usage remains unknown; source archiving does not certify runtime retirement.

One-off scripts were retained: this pass did not prove they are unnecessary. No application packages or tests were removed.

## Image method

Re-encoded existing JPEG and WebP files in place, preserving URL, format, dimensions, ICC profile and EXIF when present. Tried quality 85, 90 and 95; accepted only files with at least 5% size saving and RGB PSNR of at least 38 dB against the decoded original. Others remained unchanged. No CDN migration or computed-path rewrite was performed.

Checked all 27 optimized files visually in three contact sheets, including plans and catalogue photos. Browser fetched and decoded every changed URL, asserting HTTP 200, unchanged pixel dimensions and exact optimized byte count. This measures these assets, not a before/after whole-page phone download. JavaScript and first-screen download size were not changed or remeasured.

## Verification

- `bun run design:check`: 0 new/structural findings, 621 resolved baseline entries; existing baseline retained rather than disabled.
- Five focused Vitest files: 59 tests passed (home catalogues, service categories, mounted routes, link registries and design-register freshness).
- Two Node test files for design audit/register: 36 tests passed.
- Mobile home at 384×681 rendered; no browser page errors; 27 changed image URLs passed decoding/size checks.
- Preview build telemetry: `build OK` after edits. No manual production build or live writes performed; full test suite not rerun.

## Restore

Extract selected archive entries into matching repository paths, or restore selected source paths from the preceding Git revision. Restore media originals from the archive. Restoring files does not authorize a deployment, production write or function invocation.
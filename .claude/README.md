# Development plugin archive

The bundled ECC plugin payload was archived outside the repository during the owner-approved cleanup on 2026-12-02. This directory no longer installs the plugin or its hooks. The existing `AGENTS.md` instructions are retained unchanged.

The backup is `myuno-cleanup-backup-2026-12-02.zip` in project Files; it includes the former plugin sources and their checksums. Restore selected paths from that archive if needed. See `docs/cleanup/2026-12-02-nonfunctional-size-reduction.md` for scope and measurements.

Application build scripts, security checks and tests remain in the repository; none depend on the removed plugin payload.

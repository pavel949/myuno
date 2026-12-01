#!/usr/bin/env node
/**
 * postbuild: write static HTML for every public listing into dist/.
 *
 *   dist/property/<id>/index.html          public_property_catalog
 *   dist/property/offplan/<id>/index.html  property_projects (public listing)
 *   dist/yachts/<id>/index.html            yachts (approved, active)
 *   dist/experiences/<id>/index.html       experiences (approved, active)
 *   dist/sitemap-listings.xml              + entry in dist/sitemap.xml
 *
 * The host serves `<dir>/index.html` for `/<dir>` (verified on production
 * with /bible), so these pages answer the canonical listing URLs directly.
 * Rendering logic lives in scripts/prerender/core.mjs (unit tested).
 *
 * Reads only public data with the public anon key, using explicit columns.
 * Never fails the build: if the API is unreachable the SPA still deploys,
 * just without static listing pages. Set PRERENDER_SKIP=1 to skip.
 */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  SITE_URL,
  addToSitemapIndex,
  buildExperiencePage,
  buildProjectPage,
  buildPropertyPage,
  buildSitemap,
  buildYachtPage,
  renderDocument,
} from './prerender/core.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const DIST = join(ROOT, 'dist');
const PAGE_SIZE = 1000;
const TIMEOUT_MS = 20_000;

const log = (msg) => process.stdout.write(`[prerender] ${msg}\n`);

/** Same public config as vite.config.ts: env first, then its hardcoded public fallback. */
async function supabaseConfig() {
  let url = process.env.VITE_SUPABASE_URL || '';
  let key = process.env.VITE_SUPABASE_PUBLISHABLE_KEY || '';
  if (!url || !key) {
    const viteConfig = await readFile(join(ROOT, 'vite.config.ts'), 'utf8');
    url ||= viteConfig.match(/SUPABASE_URL_FALLBACK\s*=\s*"([^"]+)"/)?.[1] ?? '';
    key ||= viteConfig.match(/SUPABASE_ANON_KEY_FALLBACK\s*=\s*"([^"]+)"/)?.[1] ?? '';
  }
  if (!url || !key) throw new Error('public Supabase URL/key not found');
  return { url: url.replace(/\/$/, ''), key };
}

async function fetchAll({ url, key }, table, query) {
  const rows = [];
  for (let offset = 0; ; offset += PAGE_SIZE) {
    const res = await fetch(`${url}/rest/v1/${table}?${query}`, {
      headers: {
        apikey: key,
        Authorization: `Bearer ${key}`,
        Range: `${offset}-${offset + PAGE_SIZE - 1}`,
        'Range-Unit': 'items',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok && res.status !== 206) throw new Error(`${table}: HTTP ${res.status}`);
    const page = await res.json();
    if (!Array.isArray(page)) throw new Error(`${table}: unexpected response`);
    rows.push(...page);
    if (page.length < PAGE_SIZE) return rows;
  }
}

const SOURCES = [
  {
    table: 'public_property_catalog',
    query: 'select=id,title,title_en,title_ru,description_en,description_ru,listing_type,is_for_sale,price,price_period,price_per_night,currency,sale_price,sale_currency,bedrooms,bathrooms,area_sqm,max_guests,cover_image,images,district,updated_at&is_active=eq.true&approval_status=eq.approved',
    build: buildPropertyPage,
  },
  {
    table: 'property_projects',
    query: 'select=id,name_en,name_ru,description_en,description_ru,meta_description,tagline,tagline_ru,price_from,price_from_thb,district,location_area,developer_name,og_image_url,cover_image_url,cover_image,images,completion_date,project_status,updated_at&is_active=eq.true&is_approved=eq.true&public_listing_enabled=eq.true',
    build: buildProjectPage,
  },
  {
    table: 'yachts',
    query: 'select=id,name_en,name_ru,description_en,description_ru,price,price_half_day,price_full_day,currency,capacity,cabins,length_meters,yacht_type,location_name,district,cover_image,images,updated_at&is_active=eq.true&approval_status=eq.approved',
    build: buildYachtPage,
  },
  {
    table: 'experiences',
    query: 'select=id,name_en,name_ru,description_en,description_ru,price,currency,duration,experience_type,district,cover_image,images,updated_at&is_active=eq.true&approval_status=eq.approved',
    build: buildExperiencePage,
  },
];

/** Resolve a page path inside dist/ and refuse anything that escapes it. */
function outputFile(pagePath) {
  const file = resolve(DIST, `.${pagePath}`, 'index.html');
  if (!file.startsWith(DIST + sep)) throw new Error(`refusing to write outside dist: ${pagePath}`);
  return file;
}

async function main() {
  if (process.env.PRERENDER_SKIP === '1') return log('skipped (PRERENDER_SKIP=1)');
  const templatePath = join(DIST, 'index.html');
  if (!existsSync(templatePath)) return log('dist/index.html not found — run vite build first; skipping');
  const template = await readFile(templatePath, 'utf8');

  let config;
  try {
    config = await supabaseConfig();
  } catch (err) {
    return log(`no public API config (${err.message}); skipping`);
  }

  const pages = [];
  for (const source of SOURCES) {
    try {
      const rows = await fetchAll(config, source.table, source.query);
      const built = rows.map(source.build).filter(Boolean);
      pages.push(...built);
      log(`${source.table}: ${built.length}/${rows.length} pages`);
    } catch (err) {
      // One failing source must not drop the others.
      log(`${source.table}: skipped (${err.message})`);
    }
  }
  if (pages.length === 0) return log('no pages generated; SPA deploys unchanged');

  // Render everything first: a template anchor problem aborts before any write.
  const rendered = pages.map((p) => ({ file: outputFile(p.path), html: renderDocument(template, p) }));
  for (const { file, html } of rendered) {
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, html, 'utf8');
  }

  // Creating dist/yachts/<id>/ turns /yachts into a real directory. Give every
  // created parent directory the SPA shell as index.html so hub routes such as
  // /yachts or /property/offplan keep loading the app instead of a 404 or a
  // directory listing on hosts that resolve directories before SPA fallback.
  const parents = new Set();
  for (const { file } of rendered) {
    for (let dir = dirname(dirname(file)); dir.startsWith(DIST + sep); dir = dirname(dir)) parents.add(dir);
  }
  for (const dir of parents) {
    const shell = join(dir, 'index.html');
    if (!existsSync(shell)) await writeFile(shell, template, 'utf8');
  }

  await writeFile(join(DIST, 'sitemap-listings.xml'), buildSitemap(pages), 'utf8');
  const indexPath = join(DIST, 'sitemap.xml');
  if (existsSync(indexPath)) {
    const today = new Date().toISOString().slice(0, 10);
    const index = await readFile(indexPath, 'utf8');
    await writeFile(indexPath, addToSitemapIndex(index, `${SITE_URL}/sitemap-listings.xml`, today), 'utf8');
  }
  log(`wrote ${rendered.length} static pages + sitemap-listings.xml`);
}

main().catch((err) => {
  // Template drift is a real bug: fail loudly so it gets fixed.
  if (/prerender template is missing|refusing to write outside dist/.test(err.message)) {
    process.stderr.write(`[prerender] ${err.message}\n`);
    process.exit(1);
  }
  log(`unexpected error, skipping: ${err.message}`);
});

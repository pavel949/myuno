// Measure emitted static dependency closures, never infer transfer from HTML hints alone.
import fs from 'node:fs';
import path from 'node:path';
import { gzipSync, brotliCompressSync } from 'node:zlib';
const root = path.resolve(process.argv[2] || 'dist');
const manifest = JSON.parse(fs.readFileSync(path.join(root, '.vite/manifest.json'), 'utf8'));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry && key.endsWith('index.html')) || Object.keys(manifest).find(key => manifest[key].isEntry);
if (!entry)
    throw Error('Build manifest has no entry');
const sizes = new Map();
function size(file) { if (!sizes.has(file)) {
    const raw = fs.readFileSync(path.join(root, file));
    sizes.set(file, { file, bytes: raw.length, gzip: gzipSync(raw).length, brotli: brotliCompressSync(raw).length });
} return sizes.get(file); }
function closure(key, seen = new Set()) { if (seen.has(key))
    return seen; const item = manifest[key]; if (!item)
    throw Error('Unresolved static manifest import: ' + key); seen.add(key); for (const next of item.imports || [])
    closure(next, seen); return seen; }
function files(keys) { return new Set([...keys].flatMap(key => [manifest[key].file, ...(manifest[key].css || [])]).filter(file => /\.(js|css)$/.test(file))); }
function measure(set) { const rows = [...set].map(size); return { requests: rows.length, bytes: rows.reduce((sum, x) => sum + x.bytes, 0), gzip: rows.reduce((sum, x) => sum + x.gzip, 0), brotli: rows.reduce((sum, x) => sum + x.brotli, 0) }; }
const initial = files(closure(entry));
const routes = Object.keys(manifest).filter(key => key.startsWith('src/pages/') && manifest[key].isDynamicEntry).map(source => { const own = files(closure(source)); const extra = new Set([...own].filter(file => !initial.has(file))); return { source, additional: measure(extra), coldTotal: measure(new Set([...initial, ...own])) }; }).sort((a, b) => b.additional.gzip - a.additional.gzip);
const entryFile = manifest[entry].file;
const mapFile = path.join(root, entryFile + '.map');
const sourceMap = fs.existsSync(mapFile) ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : null;
const largestSources = sourceMap?.sources.map((source, index) => ({ source, sourceBytes: Buffer.byteLength(sourceMap.sourcesContent?.[index] || '') })).sort((a, b) => b.sourceBytes - a.sourceBytes).slice(0, 40) || [];
const report = { scope: 'Build graph estimate, independent compression per asset; not hosted page-speed or backend acceptance', entry, entryFile, initial: { ...measure(initial), assets: [...initial].map(size).sort((a, b) => b.gzip - a.gzip) }, routeCount: routes.length, routes, largestEntrySources: largestSources };
if (process.argv.includes('--assert-lazy-ui')) {
    const eagerPdf = [...initial].filter(file => /vendor-pdf-/.test(file));
    if (eagerPdf.length)
        throw Error('PDF engine is in the initial static graph: ' + eagerPdf.join(', '));
    for (const file of initial) {
        if (!file.endsWith('.js') || !fs.existsSync(path.join(root, file + '.map')))
            continue;
        const map = JSON.parse(fs.readFileSync(path.join(root, file + '.map'), 'utf8'));
        const eagerUi = map.sources.filter(source => /\/src\/components\/(auth\/AuthSheet|layout\/UserAvatarMenu)\.tsx$/.test(source));
        if (eagerUi.length)
            throw Error('Demand-only UI is in the initial graph: ' + eagerUi.join(', '));
    }
}
console.log(JSON.stringify(report, null, 2));

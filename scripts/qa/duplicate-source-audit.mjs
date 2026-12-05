import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { pathToFileURL } from 'node:url';
import ts from 'typescript';

const hash = text => crypto.createHash('sha256').update(text).digest('hex');
const repeated = groups => [...groups.values()].filter(rows => rows.length > 1);
function add(groups, key, row) {
  const rows = groups.get(key) ?? [];
  rows.push(row);
  groups.set(key, rows);
}

/** Candidate discovery only. Similar bodies never authorize merging domain logic. */
export function auditSource(root, minimumTokens = 70, sourceRoots = ['src', 'supabase/functions']) {
  const exactFiles = new Map(), bodies = new Map(), similar = new Map();
  let files = 0, measuredBodies = 0, castsToAny = 0;
  function walk(directory) {
    for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
      const absolute = path.join(directory, entry.name);
      if (entry.isDirectory()) {
        if (!['__tests__', '__fixtures__', 'test', 'tests'].includes(entry.name)) walk(absolute);
        continue;
      }
      if (!entry.isFile() || !/\.(tsx?|css)$/.test(entry.name) || /(?:\.(test|spec)|_test)\./.test(entry.name)) continue;
      const text = fs.readFileSync(absolute, 'utf8');
      const file = path.relative(root, absolute).replaceAll('\\', '/');
      if (Buffer.byteLength(text) > 180) add(exactFiles, hash(text), { file, bytes: Buffer.byteLength(text) });
      if (entry.name.endsWith('.css')) continue;
      files++;
      const source = ts.createSourceFile(file, text, ts.ScriptTarget.Latest, true);
      function visit(node) {
        if ((ts.isAsExpression(node) || ts.isTypeAssertionExpression(node)) && node.type.kind === ts.SyntaxKind.AnyKeyword) castsToAny++;
        if ((ts.isFunctionDeclaration(node) || ts.isArrowFunction(node) || ts.isFunctionExpression(node) || ts.isMethodDeclaration(node)) && node.body) {
          const body = node.body.getText(source);
          const scanner = ts.createScanner(ts.ScriptTarget.Latest, true, ts.LanguageVariant.Standard, body);
          const tokens = [], normalized = [];
          let kind;
          while ((kind = scanner.scan()) !== ts.SyntaxKind.EndOfFileToken) {
            tokens.push(scanner.getTokenText());
            normalized.push(kind === ts.SyntaxKind.Identifier ? '<identifier>' : scanner.getTokenText());
          }
          if (tokens.length >= minimumTokens) {
            measuredBodies++;
            const row = { file, line: source.getLineAndCharacterOfPosition(node.getStart()).line + 1,
              name: node.name?.getText(source) ?? '<lambda>', tokens: tokens.length, bytes: Buffer.byteLength(body) };
            add(bodies, hash(tokens.join(' ')), row);
            add(similar, hash(normalized.join(' ')), row);
          }
        }
        ts.forEachChild(node, visit);
      }
      visit(source);
    }
  }
  const scannedRoots = sourceRoots.filter(directory => fs.existsSync(path.join(root, directory)));
  for (const directory of scannedRoots) walk(path.join(root, directory));
  const sort = rows => rows.sort((a, b) => b[0].tokens * (b.length - 1) - a[0].tokens * (a.length - 1));
  return { scope: 'Source candidates; excludes tests. Not a semantic equivalence, runtime, security or dead-code certificate.',
    scannedRoots, files, measuredBodies, castsToAny, minimumTokens, identicalFiles: repeated(exactFiles),
    exactBodies: sort(repeated(bodies)), identifierNormalizedCandidates: sort(repeated(similar)) };
}

/** Expand mapped concrete paths before comparing patterns; layout/index pairs need structural review. */
export function routeCandidates(routes) {
  const groups = new Map();
  for (const route of routes) {
    for (const concrete of route.mappedPathVariants?.length ? route.mappedPathVariants : [route.path]) {
      if (!concrete) continue;
      const key = concrete.toLowerCase().replace(/:[^/]+/g, ':parameter');
      add(groups, key, { path: concrete, source: route.source, index: route.index });
    }
  }
  return repeated(groups);
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const root = path.resolve(process.argv.slice(2).find(argument => !argument.startsWith('--')) ?? '.');
  const register = JSON.parse(fs.readFileSync(path.join(root, 'docs/design-system/route-surface-register.json'), 'utf8'));
  console.log(JSON.stringify({ ...auditSource(root, 70, process.argv.includes('--frontend-only') ? ['src'] : undefined), routeDeclarations: register.routes.length,
    routeCandidates: routeCandidates(register.routes) }, null, 2));
}

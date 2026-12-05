import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { auditSource, routeCandidates } from './duplicate-source-audit.mjs';

test('finds copies despite comments/whitespace, separates similarity, and excludes test files', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'duplicate-source-'));
  try {
    fs.mkdirSync(path.join(root, 'src'));
    fs.writeFileSync(path.join(root, 'src/a.ts'), 'export function a(value) { return value + 1; }');
    fs.writeFileSync(path.join(root, 'src/b.ts'), 'export function b(value) { /* comment */ return  value + 1; }');
    fs.writeFileSync(path.join(root, 'src/c.ts'), 'const loose = null as any; export function c(other) { return other + 1; }');
    fs.writeFileSync(path.join(root, 'src/ignored.test.ts'), 'export function d(value) { return value + 1; }');
    fs.mkdirSync(path.join(root, 'src/tests'));
    fs.writeFileSync(path.join(root, 'src/tests/fixture.ts'), 'export function fixture(value) { return value + 1; }');
    const report = auditSource(root, 5);
    assert.equal(report.files, 3);
    assert.equal(report.castsToAny, 1);
    assert.equal(report.exactBodies.length, 1);
    assert.equal(report.exactBodies[0].length, 2);
    assert.equal(report.identifierNormalizedCandidates[0].length, 3);
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('uses concrete mapped routes rather than inventing a conflicting dynamic goal', () => {
  assert.deepEqual(routeCandidates([
    { path: '/discover/:goal', mappedPathVariants: ['/discover/buy', '/discover/stay'] },
    { path: '/discover/:code' },
  ]), []);
  const conflicts = routeCandidates([{ path: '/item/:id' }, { path: '/item/:code' }]);
  assert.equal(conflicts.length, 1);
  assert.equal(conflicts[0].length, 2);
});

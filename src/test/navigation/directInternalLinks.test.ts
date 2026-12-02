import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import ts from 'typescript';
import { matchPath } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { mountedRoutes } from '../../../scripts/qa/content-route-inventory.mjs';
import { getLegacyRedirect } from '@/lib/config/routes';

const routes = mountedRoutes().filter(route => !['*', '/*'].includes(route.path) && !route.element.includes('NotFound'));
const mounted = (path: string) => routes.some(route => matchPath({ path: route.path, end: true }, path));

function sourceFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return ['test', '__tests__', 'fixtures'].includes(entry.name) ? [] : sourceFiles(path);
    return /\.(?:ts|tsx)$/.test(path) && !/\.(?:test|spec|fixture)\./.test(path) ? [path] : [];
  }, 20000);
}

/** Checks literal app destinations, plus segment-shaped template paths.
 * A dynamic URL matching a route does not prove the entity exists or is accessible.
 */
function directLinks() {
  const links: { pathname: string; source: string; type: string }[] = [];
  for (const file of sourceFiles('src')) {
    const ast = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true);
    const add = (node: ts.Expression | undefined, type: string) => {
      if (!node) return;
      let href: string;
      if (ts.isStringLiteralLike(node)) {
        href = node.text;
      } else if (ts.isTemplateExpression(node) && !node.head.text.includes('?')) {
        // Substitute only complete dynamic path segments. Query-only interpolation
        // such as `/mc/calendar${query}` needs a runtime test, not a guessed URL.
        href = node.head.text;
        for (const span of node.templateSpans) {
          if (/[?#]/.test(href)) break;
          if (!href.endsWith('/') || (span.literal.text && !/^[/?#]/.test(span.literal.text))) return;
          href += 'test-entity' + span.literal.text;
        }
        if (href.startsWith('/test-entity')) return;
      } else return;
      const [pathname] = href.split(/[?#]/);
      if (!pathname.startsWith('/') || pathname.startsWith('//')) return;
      links.push({ pathname, source: `${file}:${ast.getLineAndCharacterOfPosition(node.getStart(ast)).line + 1}`, type });
    };
    function visit(node: ts.Node) {
      if (ts.isJsxAttribute(node)) {
        const type = node.name.getText(ast);
        const value = node.initializer;
        if (['to', 'href', 'fallbackPath'].includes(type) && value) {
          if (ts.isJsxExpression(value)) add(value.expression, type);
          else if (ts.isStringLiteral(value)) add(value, type);
        }
      }
      if (ts.isCallExpression(node) && /^(navigate|redirect|goTo|onNavigate)$/.test(node.expression.getText(ast))) {
        add(node.arguments[0], 'navigate');
      }
      ts.forEachChild(node, visit);
    }
    visit(ast);
  }
  return links;
}

describe('direct internal navigation integrity', () => {
  it('routes literal links and constant-prefix entity paths without falling through to 404', () => {
    const links = directLinks();
    const misses = links.filter(({ pathname, type }) => {
      if (type === 'href' && existsSync(join('public', pathname))) return false;
      if (mounted(pathname)) return false;
      const redirect = getLegacyRedirect(pathname);
      return !redirect || !mounted(redirect.split(/[?#]/)[0]);
    });
    if (process.env.ROUTE_AUDIT_VERBOSE === '1') console.info({ directLinkOccurrences: links.length });
    expect(links.length).toBeGreaterThan(500);
    expect(misses).toEqual([]);
  }, 20000);
});

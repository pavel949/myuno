"""Offline built-app smoke/requests; synthetic empty reads, all external traffic blocked.
Not production latency, authenticated workflow or backend acceptance.
Usage: python3 scripts/qa/loading-browser.py BUILD_DIR REPORT_JSON [ROUTE ...]
"""
import asyncio
import gzip
import json
import mimetypes
from pathlib import Path
import sys
from urllib.parse import urlparse, unquote
from playwright.async_api import async_playwright

BUILD = Path(sys.argv[1]).resolve()
REPORT = Path(sys.argv[2])
EXPECTED = {'/': 'Phuket', '/property/search?mode=rent': 'Holiday homes', '/property/buy': 'Buy a home',
    '/property/offplan': 'New developments', '/experiences': 'Experiences', '/services': 'Services',
    '/yachts': 'Yachts', '/flowers': 'Flower delivery'}
EXPORT_SMOKE = '--export-smoke' in sys.argv
ROUTES = [arg for arg in sys.argv[3:] if not arg.startswith('--')] or ['/', '/property/search?mode=rent', '/property/buy', '/property/offplan', '/experiences', '/services', '/yachts', '/flowers']

async def main():
    results, exports = [], []
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path='/usr/bin/chromium', headless=True, args=['--no-sandbox'])
        for width in [390, 1440]:
            for route_path in ROUTES:
                context = await browser.new_context(viewport={'width': width, 'height': 900}, locale='en-US', service_workers='block')
                await context.add_init_script("localStorage.setItem('myuno-language', 'en');")
                page = await context.new_page()
                errors, assets, blocked = [], {}, []
                page.on('pageerror', lambda error: errors.append(str(error)))

                async def intercept(route):
                    request = route.request
                    url = urlparse(request.url)
                    if url.hostname == '127.0.0.1' and url.port == 54321:
                        # No real backend. Do not emulate writes or claim real availability.
                        if url.path.startswith('/auth/'):
                            await route.fulfill(status=401, content_type='application/json', body='{"message":"Synthetic guest"}')
                        else:
                            await route.fulfill(status=200, content_type='application/json', body='[]', headers={'Content-Range': '0-0/0'})
                        return
                    if url.hostname != '127.0.0.1' or url.port != 4178 or request.method != 'GET':
                        blocked.append({'host': url.hostname, 'method': request.method})
                        await route.abort()
                        return
                    file = (BUILD / unquote(url.path).lstrip('/')).resolve()
                    if not file.is_relative_to(BUILD):
                        await route.abort()
                        return
                    if not file.is_file():
                        if Path(url.path).suffix:
                            await route.fulfill(status=404, body='Not found')
                            return
                        file = BUILD / 'index.html'
                    body = file.read_bytes()
                    if file.suffix in ['.js', '.css']:
                        assets[str(file.relative_to(BUILD))] = {'bytes': len(body), 'gzip': len(gzip.compress(body))}
                    await route.fulfill(status=200, content_type=mimetypes.guess_type(str(file))[0] or 'application/octet-stream', body=body)

                await context.route('**/*', intercept)
                await page.goto('http://127.0.0.1:4178' + route_path, wait_until='domcontentloaded')
                try:
                    await page.locator('h1').first.wait_for(state='visible', timeout=15000)
                    await page.wait_for_timeout(1200)
                except Exception as error:
                    errors.append('Route did not show a visible heading: ' + str(error).splitlines()[0])
                heading = await page.locator('h1').all_text_contents()
                if route_path in EXPECTED and EXPECTED[route_path] not in ' '.join(heading):
                    errors.append('Expected route heading: ' + EXPECTED[route_path])
                overflow = await page.evaluate('document.documentElement.scrollWidth > innerWidth + 1')
                results.append({'route': route_path, 'width': width, 'resolvedUrl': page.url, 'headings': heading, 'errors': errors, 'overflow': overflow,
                    'jsCssRequests': len(assets), 'jsCssBytes': sum(x['bytes'] for x in assets.values()),
                    'jsCssGzipEstimate': sum(x['gzip'] for x in assets.values()), 'assets': sorted(assets), 'blocked': blocked})
                print(f'{width} {route_path}: {len(assets)} assets, {len(errors)} errors', flush=True)
                if EXPORT_SMOKE and route_path == '/' and width == 1440:
                    manifest = json.loads((BUILD / '.vite/manifest.json').read_text())
                    module_url = '/' + manifest['src/utils/generateReportPdf.ts']['file']
                    for language in ['en', 'ru']:
                        result = await page.evaluate("""async ({url, language}) => {
                          const {generateReportPdf} = await import(url);
                          const data = {
                            income: {total: 100, by_category: {}, transactions: []},
                            expenses: {total: 20, by_category: {}, transactions: []},
                            occupancy: {nights_booked: 0, total_nights: 30, rate: 0, bookings_count: 0},
                            bookings: [], maintenance: [], net_income: 80,
                            booking_deposits: {total_expected: 0, total_paid: 0, unpaid_count: 0},
                            security_deposits: {total_received: 0, total_returned: 0, total_held: 0, deductions: 0, items: []}
                          };
                          const doc = await generateReportPdf({propertyTitle: 'Synthetic loading smoke', reportType: 'monthly',
                            periodStart: '2026-01-01', periodEnd: '2026-01-31', data, language});
                          const bytes = new Uint8Array(doc.output('arraybuffer'));
                          return {language, bytes: bytes.length, header: String.fromCharCode(...bytes.slice(0, 5))};
                        }""", {'url': module_url, 'language': language})
                        assert result['header'] == '%PDF-' and result['bytes'] > 1000, result
                        exports.append(result)
                await context.close()
        await browser.close()
    REPORT.write_text(json.dumps({'scope': __doc__, 'results': results, 'syntheticPdfExports': exports}, indent=2))
    if any(row['errors'] or row['overflow'] for row in results):
        raise SystemExit(1)

asyncio.run(main())

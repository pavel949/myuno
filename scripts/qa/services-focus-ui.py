"""Mounted focus-mode transitions over actual services UI; synthetic readers, no network."""
import asyncio, json, os, shutil, sys
from pathlib import Path
from urllib.parse import urlparse, quote
from playwright.async_api import async_playwright, expect

OUTPUT = Path(sys.argv[1])

async def main():
    results = []
    async with async_playwright() as p:
        browser = await p.chromium.launch(headless=True, executable_path=None if os.environ.get('CI') else shutil.which('chromium'))
        async def route(request):
            parsed = urlparse(request.request.url)
            name = 'fixture.html' if parsed.path == '/fixture' else parsed.path.lstrip('/')
            types = {'fixture.html': 'text/html', 'fixture.js': 'text/javascript', 'fixture.css': 'text/css'}
            if parsed.netloc == 'localhost:8080' and name in types:
                await request.fulfill(path=str(OUTPUT / name), content_type=types[name])
            else:
                await request.abort()
        for language in ['ru', 'en', 'th']:
            for width in [320, 1440]:
                for theme in ['light', 'dark']:
                    context = await browser.new_context(viewport={'width': width, 'height': 900}, service_workers='block')
                    await context.route('**/*', route)
                    page = await context.new_page()
                    errors = []
                    page.on('pageerror', lambda error: errors.append(str(error)))
                    row = {'language': language, 'width': width, 'theme': theme}
                    try:
                        entry = quote('/discover/services?ref=focus-fixture', safe='')
                        await page.goto(f'http://localhost:8080/fixture?lang={language}&theme={theme}&focus=on&entry={entry}', wait_until='networkidle')
                        menu = page.get_by_test_id('service-discovery-menu')
                        await expect(menu).to_be_visible()
                        for hidden in ['cat-health-wellness', 'cat-pet-services', 'cat-connectivity']:
                            await expect(menu.locator(f'[data-category-id="{hidden}"]')).to_have_count(0)
                        await expect(menu.locator('[data-category-id="cat-business-legal"]')).to_be_visible()
                        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'initial overflow'
                        await page.evaluate('window.fixtureSetFocusMode(false)')
                        health = menu.locator('[data-category-id="cat-health-wellness"]')
                        await expect(health).to_be_visible()
                        await health.click()
                        grid = page.get_by_test_id('service-catalogue-results')
                        await expect(grid).to_be_visible()
                        assert await grid.locator('a').evaluate_all('(links) => links.some(link => window.fixtureIsFocusHiddenPath(link.getAttribute("href")))'), 'full mode did not restore original destinations'
                        selected_url = page.url
                        await page.evaluate('window.fixtureSetFocusMode(true)')
                        await expect(grid).to_have_count(0)
                        await expect(page.locator('#service-empty-results')).to_be_visible()
                        assert page.url == selected_url, 'flag change replaced selected URL'
                        await page.evaluate('window.fixtureSetFocusMode(false)')
                        await expect(grid).to_be_visible()
                        assert page.url == selected_url, 'restoring mode lost selected URL'
                        await page.evaluate('window.fixtureSetFocusMode(true)')
                        await expect(grid).to_have_count(0)
                        await page.go_back()
                        await expect(menu).to_be_visible()
                        await expect(menu.locator('[data-category-id="cat-health-wellness"]')).to_have_count(0)
                        await page.go_forward()
                        await expect(page.locator('#service-empty-results')).to_be_visible()
                        await page.locator('#service-empty-results button').click()
                        await expect(menu).to_be_visible()
                        assert 'ref=focus-fixture' in page.url and 'category=' not in page.url, 'reset lost journey context'
                        assert await page.evaluate('document.documentElement.scrollWidth <= innerWidth'), 'final overflow'
                        assert not errors, errors
                        await page.screenshot(path=str(OUTPUT / f'focus-{language}-{width}-{theme}.png'), full_page=True)
                        row.update(passed=True, preserved_url=True, restored_categories=True, history=True)
                    except Exception as error:
                        row.update(passed=False, error=str(error), page_errors=errors)
                    results.append(row)
                    await context.close()
        await browser.close()
    summary = {'cases': len(results), 'passed': sum(row['passed'] for row in results), 'failed': sum(not row['passed'] for row in results)}
    (OUTPUT / 'focus-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))
    (OUTPUT / 'focus-summary.json').write_text(json.dumps(summary))
    print(json.dumps(summary))
    if summary['cases'] != 12 or summary['failed']:
        raise SystemExit(1)

asyncio.run(main())

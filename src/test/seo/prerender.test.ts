import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  addToSitemapIndex,
  buildExperiencePage,
  buildProjectPage,
  buildPropertyPage,
  buildSitemap,
  buildYachtPage,
  escapeHtml,
  isSafeId,
  jsonLdScript,
  renderDocument,
  truncate,
} from '../../../scripts/prerender/core.mjs';

const ID = '3142e7a2-5356-4061-9fce-b0d4b8a6010f';
// The source template; the built dist/index.html keeps the same anchors.
const TEMPLATE = readFileSync(resolve(__dirname, '../../../index.html'), 'utf8');

const rental = {
  id: ID,
  title_en: 'Pool villa in Rawai',
  title_ru: 'Вилла с бассейном в Раваи',
  description_en: 'Three bedrooms, private pool.',
  description_ru: 'Три спальни, собственный бассейн.',
  listing_type: 'rent',
  price_per_night: 18000,
  price_period: 'night',
  currency: 'THB',
  bedrooms: 3,
  district: 'Rawai',
  cover_image: 'https://cdn.example.com/a.jpg',
  updated_at: '2026-11-17T10:00:00Z',
};

describe('prerender core safety', () => {
  it('accepts only UUID ids (they become directory names)', () => {
    expect(isSafeId(ID)).toBe(true);
    for (const bad of ['../etc', 'abc', `${ID}/..`, '', null, 42]) expect(isSafeId(bad)).toBe(false);
    expect(buildPropertyPage({ ...rental, id: '../../index' })).toBeNull();
  });

  it('escapes HTML everywhere it writes user data', () => {
    expect(escapeHtml(`<img src=x onerror="a">'&`)).toBe('&lt;img src=x onerror=&quot;a&quot;&gt;&#39;&amp;');
    const page = buildPropertyPage({ ...rental, title_ru: '<script>alert(1)</script>', description_ru: '"><b>x</b>' });
    const html = renderDocument(TEMPLATE, page);
    expect(html).not.toContain('<script>alert(1)</script>');
    expect(html).not.toContain('"><b>x</b>');
    expect(html).toContain('&lt;script&gt;alert(1)&lt;/script&gt;');
  });

  it('JSON-LD can never close its script element', () => {
    const tag = jsonLdScript({ name: '</script><script>alert(1)</script>' });
    expect(tag.match(/<\/script>/g)).toHaveLength(1);
    expect(tag).toContain('\\u003c/script>');
  });

  it('only uses https images', () => {
    expect(buildYachtPage({ id: ID, name_ru: 'Яхта', cover_image: 'javascript:alert(1)', images: ['http://x/a.jpg', 'https://ok/b.jpg'] })?.image)
      .toBe('https://ok/b.jpg');
  });

  it('skips rows without a name', () => {
    expect(buildPropertyPage({ id: ID })).toBeNull();
    expect(buildProjectPage({ id: ID })).toBeNull();
    expect(buildExperiencePage({ id: ID, name_en: '' })).toBeNull();
  });
});

describe('prerender page content', () => {
  it('builds a rental page with price per night, canonical URL and hub link', () => {
    const p = buildPropertyPage(rental);
    expect(p.path).toBe(`/property/${ID}`);
    expect(p.url).toBe(`https://www.myuno.app/property/${ID}`);
    expect(p.title).toBe('Вилла с бассейном в Раваи — myUNO');
    expect(p.facts).toEqual(expect.arrayContaining([{ label: 'Цена / Price', value: '18,000 THB / ночь' }]));
    expect(p.jsonLd).toMatchObject({ '@type': 'RealEstateListing', offers: { price: 18000, priceCurrency: 'THB' } });
    expect(p.hub.href).toBe('/rent');
    expect(p.lastmod).toBe('2026-11-17');
  });

  it('builds sale, project, yacht and experience pages on their canonical routes', () => {
    expect(buildPropertyPage({ ...rental, listing_type: 'sale', sale_price: 9_500_000 }).hub.href).toBe('/buy');
    expect(buildProjectPage({ id: ID, name_ru: 'Проект', price_from_thb: 3_000_000 }).path).toBe(`/property/offplan/${ID}`);
    expect(buildYachtPage({ id: ID, name_en: 'Catamaran', price_half_day: 40000 }).path).toBe(`/yachts/${ID}`);
    expect(buildExperiencePage({ id: ID, name_en: 'Phi Phi tour', price: 2500 }).jsonLd['@type']).toBe('TouristTrip');
  });

  it('keeps title ≤60 and description ≤160 characters', () => {
    const p = buildPropertyPage({ ...rental, title_ru: 'Очень '.repeat(30), description_ru: 'длинное описание '.repeat(40) });
    expect(p.title.length).toBeLessThanOrEqual(60);
    expect(p.description.length).toBeLessThanOrEqual(160);
    expect(truncate('a b c d e f', 6)).toBe('a b c…');
  });

  it('omits offers when there is no positive price', () => {
    expect(buildYachtPage({ id: ID, name_en: 'Boat', price: 0 }).jsonLd.offers).toBeUndefined();
  });
});

describe('renderDocument', () => {
  const html = renderDocument(TEMPLATE, buildPropertyPage(rental));

  it('sets per-page title, description, Open Graph and canonical', () => {
    expect(html).toContain('<html lang="ru"');
    expect(html).toContain('<title data-static-title>Вилла с бассейном в Раваи — myUNO</title>');
    expect(html).toMatch(/name="description" content="Три спальни, собственный бассейн\."/);
    expect(html).toMatch(/property="og:title" content="Вилла с бассейном в Раваи — myUNO"/);
    expect(html).toMatch(/property="og:image" content="https:\/\/cdn\.example\.com\/a\.jpg"/);
    expect(html).toContain(`<link rel="canonical" href="https://www.myuno.app/property/${ID}" data-seo-fallback="true">`);
  });

  it('marks injected head tags as SEO fallbacks so SEOHead replaces them on mount', () => {
    expect(html).toMatch(/<script type="application\/ld\+json" data-seo-fallback="true">/);
    expect(html).toMatch(/<meta property="og:url" content="[^"]+" data-seo-fallback="true">/);
  });

  it('keeps the boot splash and adds listing content inside #root', () => {
    const root = html.slice(html.indexOf('<div id="root">'));
    expect(root.indexOf('data-myuno-bootstrap-splash')).toBeLessThan(root.indexOf('<main data-prerendered="listing">'));
    expect(root).toContain('<h1>Вилла с бассейном в Раваи</h1>');
    expect(root).toContain('<p lang="en">Three bedrooms, private pool.</p>');
    expect(root.indexOf('</main>')).toBeLessThan(root.indexOf('</body>'));
  });

  it('fails loudly when the template loses an anchor', () => {
    expect(() => renderDocument(TEMPLATE.replace(/<title[^>]*>[^<]*<\/title>/, ''), buildPropertyPage(rental))).toThrow(/missing <title>/);
  });
});

describe('sitemaps', () => {
  it('lists every page with lastmod', () => {
    const xml = buildSitemap([buildPropertyPage(rental), buildYachtPage({ id: ID, name_en: 'Boat' })]);
    expect(xml.match(/<url>/g)).toHaveLength(2);
    expect(xml).toContain('<lastmod>2026-11-17</lastmod>');
  });

  it('adds the listing sitemap to the index exactly once', () => {
    const index = readFileSync(resolve(__dirname, '../../../public/sitemap.xml'), 'utf8');
    const once = addToSitemapIndex(index, 'https://www.myuno.app/sitemap-listings.xml', '2026-11-25');
    expect(addToSitemapIndex(once, 'https://www.myuno.app/sitemap-listings.xml', '2026-11-25')).toBe(once);
    expect(once.match(/sitemap-listings\.xml/g)).toHaveLength(1);
  });
});

/**
 * Build-time static pages for public listings — pure core (no I/O).
 *
 * Phase 2 (2026-11-25, owner decision: build-time static pages). Every public
 * listing gets a real HTML document at build time: unique <title>, meta
 * description, canonical URL, Open Graph tags, JSON-LD, and the listing text
 * inside #root. Crawlers and link previews read real content; browsers load
 * the same SPA, which replaces #root on mount (createRoot, no hydration).
 *
 * Everything written into HTML is escaped here. JSON-LD is serialised with
 * `<` escaped so a value can never close the <script> element.
 */

export const SITE_URL = 'https://www.myuno.app';
const BRAND = 'myUNO';
const TITLE_MAX = 60;
const DESCRIPTION_MAX = 160;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Ids become directory names, so only canonical UUIDs are accepted. */
export function isSafeId(id) {
  return typeof id === 'string' && UUID_RE.test(id);
}

export function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/** Collapse whitespace and cut at a word boundary with an ellipsis. */
export function truncate(value, max) {
  const text = String(value ?? '').replace(/\s+/g, ' ').trim();
  if (text.length <= max) return text;
  const cut = text.slice(0, max - 1);
  const atWord = cut.lastIndexOf(' ');
  return `${(atWord > max * 0.6 ? cut.slice(0, atWord) : cut).trimEnd()}…`;
}

/** First non-empty string. */
export function firstText(...values) {
  for (const v of values) {
    if (typeof v === 'string' && v.trim()) return v.trim();
  }
  return '';
}

const LINE_SEPARATOR = String.fromCharCode(0x2028);
const PARAGRAPH_SEPARATOR = String.fromCharCode(0x2029);

export function jsonLdScript(data, attrs = '') {
  // Escape '<' so a value can never close the script element, and the two
  // JS line terminators JSON allows but some parsers reject.
  const json = JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .split(LINE_SEPARATOR).join('\\u2028')
    .split(PARAGRAPH_SEPARATOR).join('\\u2029');
  return `<script type="application/ld+json"${attrs}>${json}</script>`;
}

function absoluteImage(value) {
  const url = firstText(value);
  return /^https:\/\//i.test(url) ? url : '';
}

function firstImage(row, ...keys) {
  for (const key of keys) {
    const v = row[key];
    if (Array.isArray(v)) {
      const hit = v.map(absoluteImage).find(Boolean);
      if (hit) return hit;
    } else {
      const hit = absoluteImage(v);
      if (hit) return hit;
    }
  }
  return '';
}

function positiveNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) && n > 0 ? n : null;
}

const NUMBER_FMT = new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 });

export function formatPrice(amount, currency, suffix = '') {
  const n = positiveNumber(amount);
  if (n === null) return '';
  return `${NUMBER_FMT.format(n)} ${firstText(currency) || 'THB'}${suffix}`;
}

function offer(price, currency, url) {
  const n = positiveNumber(price);
  if (n === null) return undefined;
  return { '@type': 'Offer', price: n, priceCurrency: firstText(currency) || 'THB', url, availability: 'https://schema.org/InStock' };
}

function pageTitle(name) {
  return truncate(`${name} — ${BRAND}`, TITLE_MAX);
}

const PERIOD_RU = { night: ' / ночь', month: ' / месяц', year: ' / год', week: ' / неделя' };

/**
 * A listing page model. `facts` are short label/value pairs shown in the
 * static body; `jsonLd` is a schema.org object.
 */
function page({ path, kind, nameRu, nameEn, descRu, descEn, image, facts, jsonLd, updatedAt, hub }) {
  const name = firstText(nameRu, nameEn);
  const description = truncate(firstText(descRu, descEn, nameEn, nameRu), DESCRIPTION_MAX);
  return {
    path,
    kind,
    url: `${SITE_URL}${path}`,
    title: pageTitle(name),
    name,
    nameEn: firstText(nameEn),
    description,
    descRu: firstText(descRu),
    descEn: firstText(descEn),
    image,
    facts: facts.filter((f) => f && f.value),
    jsonLd,
    lastmod: firstText(updatedAt).slice(0, 10),
    hub,
  };
}

export function buildPropertyPage(row) {
  if (!isSafeId(row?.id)) return null;
  const nameRu = firstText(row.title_ru, row.title, row.title_en);
  const nameEn = firstText(row.title_en, row.title);
  if (!nameRu && !nameEn) return null;
  const path = `/property/${row.id}`;
  const url = `${SITE_URL}${path}`;
  const forSale = row.listing_type === 'sale' || row.is_for_sale === true;
  const rentPrice = positiveNumber(row.price_per_night) ?? positiveNumber(row.price);
  const period = firstText(row.price_period) || (row.price_per_night ? 'night' : '');
  const price = forSale
    ? formatPrice(row.sale_price ?? row.price, row.sale_currency || row.currency)
    : formatPrice(rentPrice, row.currency, PERIOD_RU[period] ?? '');
  const image = firstImage(row, 'cover_image', 'images');
  return page({
    path,
    kind: forSale ? 'Продажа / For sale' : 'Аренда / For rent',
    nameRu,
    nameEn,
    descRu: row.description_ru,
    descEn: row.description_en,
    image,
    updatedAt: row.updated_at,
    hub: forSale ? { href: '/buy', label: 'Недвижимость на продажу / Property for sale' } : { href: '/rent', label: 'Аренда на Пхукете / Rentals in Phuket' },
    facts: [
      { label: 'Цена / Price', value: price },
      { label: 'Район / Area', value: firstText(row.district) },
      { label: 'Спальни / Bedrooms', value: positiveNumber(row.bedrooms) ? String(row.bedrooms) : '' },
      { label: 'Ванные / Bathrooms', value: positiveNumber(row.bathrooms) ? String(row.bathrooms) : '' },
      { label: 'Площадь / Area, m²', value: positiveNumber(row.area_sqm) ? String(row.area_sqm) : '' },
      { label: 'Гостей / Guests', value: !forSale && positiveNumber(row.max_guests) ? String(row.max_guests) : '' },
    ],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: firstText(nameEn, nameRu),
      description: truncate(firstText(row.description_en, row.description_ru), 500),
      url,
      ...(image ? { image } : {}),
      ...(firstText(row.district) ? { contentLocation: { '@type': 'Place', name: `${row.district}, Phuket, Thailand` } } : {}),
      ...(forSale
        ? { offers: offer(row.sale_price ?? row.price, row.sale_currency || row.currency, url) }
        : { offers: offer(rentPrice, row.currency, url) }),
    },
  });
}

export function buildProjectPage(row) {
  if (!isSafeId(row?.id)) return null;
  const nameRu = firstText(row.name_ru, row.name_en);
  const nameEn = firstText(row.name_en, row.name_ru);
  if (!nameRu) return null;
  const path = `/property/offplan/${row.id}`;
  const url = `${SITE_URL}${path}`;
  const image = firstImage(row, 'og_image_url', 'cover_image_url', 'cover_image', 'images');
  const from = positiveNumber(row.price_from_thb) ?? positiveNumber(row.price_from);
  return page({
    path,
    kind: 'Новостройка / New development',
    nameRu,
    nameEn,
    descRu: firstText(row.meta_description, row.tagline_ru, row.description_ru),
    descEn: firstText(row.tagline, row.description_en),
    image,
    updatedAt: row.updated_at,
    hub: { href: '/newbuilds', label: 'Новостройки Пхукета / Phuket new developments' },
    facts: [
      { label: 'Цена от / Price from', value: formatPrice(from, 'THB') },
      { label: 'Застройщик / Developer', value: firstText(row.developer_name) },
      { label: 'Район / Area', value: firstText(row.district, row.location_area) },
      { label: 'Сдача / Completion', value: firstText(row.completion_date).slice(0, 7) },
      { label: 'Статус / Status', value: firstText(row.project_status) },
    ],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'RealEstateListing',
      name: nameEn,
      description: truncate(firstText(row.description_en, row.description_ru), 500),
      url,
      ...(image ? { image } : {}),
      ...(firstText(row.developer_name) ? { provider: { '@type': 'Organization', name: row.developer_name } } : {}),
      ...(from ? { offers: { '@type': 'AggregateOffer', lowPrice: from, priceCurrency: 'THB', url } } : {}),
    },
  });
}

export function buildYachtPage(row) {
  if (!isSafeId(row?.id)) return null;
  const nameRu = firstText(row.name_ru, row.name_en);
  const nameEn = firstText(row.name_en, row.name_ru);
  if (!nameRu) return null;
  const path = `/yachts/${row.id}`;
  const url = `${SITE_URL}${path}`;
  const image = firstImage(row, 'cover_image', 'images');
  const price = positiveNumber(row.price_half_day) ?? positiveNumber(row.price) ?? positiveNumber(row.price_full_day);
  return page({
    path,
    kind: 'Аренда яхты / Yacht charter',
    nameRu,
    nameEn,
    descRu: row.description_ru,
    descEn: row.description_en,
    image,
    updatedAt: row.updated_at,
    hub: { href: '/yachts', label: 'Аренда яхт на Пхукете / Yacht charters in Phuket' },
    facts: [
      { label: 'Цена от / Price from', value: formatPrice(price, row.currency) },
      { label: 'Тип / Type', value: firstText(row.yacht_type) },
      { label: 'Вместимость / Capacity', value: positiveNumber(row.capacity) ? String(row.capacity) : '' },
      { label: 'Каюты / Cabins', value: positiveNumber(row.cabins) ? String(row.cabins) : '' },
      { label: 'Длина / Length, m', value: positiveNumber(row.length_meters) ? String(row.length_meters) : '' },
      { label: 'Причал / Marina', value: firstText(row.location_name, row.district) },
    ],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: nameEn,
      description: truncate(firstText(row.description_en, row.description_ru), 500),
      url,
      ...(image ? { image } : {}),
      ...(price ? { offers: offer(price, row.currency, url) } : {}),
    },
  });
}

export function buildExperiencePage(row) {
  if (!isSafeId(row?.id)) return null;
  const nameRu = firstText(row.name_ru, row.name_en);
  const nameEn = firstText(row.name_en, row.name_ru);
  if (!nameRu) return null;
  const path = `/experiences/${row.id}`;
  const url = `${SITE_URL}${path}`;
  const image = firstImage(row, 'cover_image', 'images');
  return page({
    path,
    kind: 'Экскурсия / Experience',
    nameRu,
    nameEn,
    descRu: row.description_ru,
    descEn: row.description_en,
    image,
    updatedAt: row.updated_at,
    hub: { href: '/experiences', label: 'Экскурсии и активности / Tours & activities' },
    facts: [
      { label: 'Цена / Price', value: formatPrice(row.price, row.currency) },
      { label: 'Длительность / Duration', value: firstText(row.duration) },
      { label: 'Тип / Type', value: firstText(row.experience_type) },
      { label: 'Район / Area', value: firstText(row.district) },
    ],
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'TouristTrip',
      name: nameEn,
      description: truncate(firstText(row.description_en, row.description_ru), 500),
      url,
      ...(image ? { image } : {}),
      ...(positiveNumber(row.price) ? { offers: offer(row.price, row.currency, url) } : {}),
    },
  });
}

/** Static, crawler-readable body. Replaced by the SPA on mount. */
export function renderBody(p) {
  const facts = p.facts
    .map((f) => `<div><dt>${escapeHtml(f.label)}</dt><dd>${escapeHtml(f.value)}</dd></div>`)
    .join('');
  const ru = p.descRu ? `<p lang="ru">${escapeHtml(truncate(p.descRu, 1200))}</p>` : '';
  const en = p.descEn ? `<p lang="en">${escapeHtml(truncate(p.descEn, 1200))}</p>` : '';
  const img = p.image
    ? `<img src="${escapeHtml(p.image)}" alt="${escapeHtml(p.name)}" width="1200" height="800" loading="lazy" decoding="async">`
    : '';
  return [
    '<main data-prerendered="listing">',
    `<p>${escapeHtml(p.kind)}</p>`,
    `<h1>${escapeHtml(p.name)}</h1>`,
    p.nameEn && p.nameEn !== p.name ? `<p lang="en">${escapeHtml(p.nameEn)}</p>` : '',
    img,
    facts ? `<dl>${facts}</dl>` : '',
    ru,
    en,
    `<p><a href="${escapeHtml(p.hub.href)}">${escapeHtml(p.hub.label)}</a></p>`,
    '</main>',
  ].join('');
}

function replaceOnce(html, pattern, replacement, label) {
  if (!pattern.test(html)) throw new Error(`prerender template is missing ${label}`);
  return html.replace(pattern, replacement);
}

function metaContent(html, attr, key, value, label) {
  const re = new RegExp(`(<meta[^>]*\\b${attr}="${key}"[^>]*\\bcontent=")[^"]*(")`);
  return replaceOnce(html, re, `$1${escapeHtml(value)}$2`, label);
}

/**
 * Fill the built dist/index.html template for one page. Throws if an
 * expected anchor is missing, so a template change fails the step loudly
 * instead of silently publishing generic pages.
 */
export function renderDocument(template, p) {
  let html = template;
  html = replaceOnce(html, /<html lang="[^"]*"/, '<html lang="ru"', '<html lang>');
  html = replaceOnce(html, /<title[^>]*>[^<]*<\/title>/, `<title data-static-title>${escapeHtml(p.title)}</title>`, '<title>');
  html = metaContent(html, 'name', 'description', p.description, 'meta description');
  html = metaContent(html, 'property', 'og:title', p.title, 'og:title');
  html = metaContent(html, 'property', 'og:description', p.description, 'og:description');
  html = metaContent(html, 'name', 'twitter:title', p.title, 'twitter:title');
  html = metaContent(html, 'name', 'twitter:description', p.description, 'twitter:description');
  if (p.image) {
    html = metaContent(html, 'property', 'og:image', p.image, 'og:image');
    html = metaContent(html, 'name', 'twitter:image', p.image, 'twitter:image');
  }
  // Marked as SEO fallbacks: SEOHead removes [data-seo-fallback="true"] on
  // mount and writes its own, so the rendered SPA never carries duplicates.
  const FALLBACK = ' data-seo-fallback="true"';
  const head = [
    `<link rel="canonical" href="${escapeHtml(p.url)}"${FALLBACK}>`,
    `<meta property="og:url" content="${escapeHtml(p.url)}"${FALLBACK}>`,
    jsonLdScript(p.jsonLd, FALLBACK),
  ].join('\n    ');
  html = replaceOnce(html, /<\/head>/, `    ${head}\n  </head>`, '</head>');
  // Keep the bootstrap splash (boot recovery relies on it); add content after it.
  html = replaceOnce(
    html,
    /(<div id="root">[\s\S]*?data-myuno-bootstrap-splash[\s\S]*?<\/div>)/,
    `$1\n      ${renderBody(p)}`,
    '#root splash',
  );
  return html;
}

export function buildSitemap(pages) {
  const urls = pages
    .map((p) => [
      '  <url>',
      `    <loc>${escapeHtml(p.url)}</loc>`,
      p.lastmod ? `    <lastmod>${escapeHtml(p.lastmod)}</lastmod>` : '',
      '    <changefreq>weekly</changefreq>',
      '  </url>',
    ].filter(Boolean).join('\n'))
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;
}

/** Add a <sitemap> entry to a sitemap index once. */
export function addToSitemapIndex(indexXml, loc, lastmod) {
  if (indexXml.includes(`<loc>${loc}</loc>`)) return indexXml;
  const entry = `  <sitemap>\n    <loc>${escapeHtml(loc)}</loc>\n    <lastmod>${escapeHtml(lastmod)}</lastmod>\n  </sitemap>\n`;
  if (!indexXml.includes('</sitemapindex>')) throw new Error('sitemap index is missing </sitemapindex>');
  return indexXml.replace('</sitemapindex>', `${entry}</sitemapindex>`);
}

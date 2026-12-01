'use strict';

const express = require('express');
const router = express.Router();
const products = require('../products');
const { SITE, absoluteUrl, statusInfo } = require('../helpers');
const { FAQS, BENEFITS, ORDER_STEPS, PHOTO_CREDITS } = require('../content');

const AVAILABILITY = {
  available: 'https://schema.org/InStock',
  limited: 'https://schema.org/LimitedAvailability',
  sold_out: 'https://schema.org/OutOfStock'
};

function productSchema(product) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    image: product.images.map((image) => absoluteUrl(image.fullUrl)),
    description: product.description || product.short_description,
    sku: `FW-${String(product.id).padStart(4, '0')}`,
    category: product.category,
    brand: { '@type': 'Brand', name: SITE.shortName },
    offers: {
      '@type': 'Offer',
      url: absoluteUrl(`/firewood/${product.slug}`),
      priceCurrency: 'USD',
      price: (product.price_cents / 100).toFixed(2),
      availability: AVAILABILITY[product.status] || AVAILABILITY.available,
      itemCondition: 'https://schema.org/NewCondition',
      seller: { '@type': 'Organization', name: SITE.name }
    }
  };
}

function storeSchema(featured) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: SITE.name,
    url: SITE.url,
    image: absoluteUrl('/images/hero-firewood.webp'),
    description:
      'Seasoned firewood for sale for fireplaces, wood stoves and outdoor fires. Bundles, quarter cords, half cords and full cords, with ordering by Facebook Messenger.',
    sameAs: [SITE.facebookUrl],
    priceRange: '$8–$340',
    currenciesAccepted: 'USD',
    makesOffer: featured.map((product) => ({
      '@type': 'Offer',
      priceCurrency: 'USD',
      price: (product.price_cents / 100).toFixed(2),
      availability: AVAILABILITY[product.status] || AVAILABILITY.available,
      itemOffered: {
        '@type': 'Product',
        name: product.name,
        url: absoluteUrl(`/firewood/${product.slug}`)
      }
    }))
  };
}

function breadcrumbSchema(items) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path)
    }))
  };
}

function render(res, view, data) {
  res.set('Cache-Control', 'public, max-age=0, must-revalidate');
  res.render(view, data);
}

// --- Home ------------------------------------------------------------------

router.get('/', (req, res) => {
  const featured = products.listPublished({ order: 'featured', limit: 4 });
  const newest = products.listPublished({ order: 'newest', limit: 3 });

  const jsonLd = [
    storeSchema(featured),
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: SITE.name,
      url: SITE.url
    }
  ];

  render(res, 'home', {
    page: 'home',
    title: "Seasoned Firewood for Sale | Nicola’s Seasoned Firewood",
    description:
      'Shop seasoned firewood for sale — bundles, quarter, half and full cords. Firewood for fireplaces, wood stoves and outdoor fires. Order directly on Facebook Messenger.',
    canonical: '/',
    ogImage: absoluteUrl('/images/hero-firewood.webp'),
    preloadImage: '/images/hero-firewood.webp',
    featured,
    newest,
    benefits: BENEFITS,
    steps: ORDER_STEPS,
    faqs: FAQS.slice(0, 5),
    jsonLd
  });
});

// --- Catalog ---------------------------------------------------------------

router.get('/firewood', (req, res) => {
  const list = products.listPublished({ order: 'catalog' });
  const availableCount = list.filter((p) => p.status !== 'sold_out').length;

  render(res, 'catalog', {
    page: 'firewood',
    title: 'Firewood for Sale — Bundles & Cords | Nicola’s',
    description:
      'Browse seasoned firewood for sale: bundles from $8, quarter cords $110, half cords $200 and full cords $340. Split seasoned firewood for fireplaces and wood stoves. Order on Messenger.',
    canonical: '/firewood',
    ogImage: absoluteUrl('/images/hero-firewood.webp'),
    products: list,
    availableCount,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'ItemList',
        name: 'Seasoned firewood for sale',
        itemListElement: list.map((product, index) => ({
          '@type': 'ListItem',
          position: index + 1,
          name: product.name,
          url: absoluteUrl(`/firewood/${product.slug}`)
        }))
      },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Firewood', path: '/firewood' }
      ])
    ]
  });
});

// --- Product detail --------------------------------------------------------

router.get('/firewood/:slug', (req, res, next) => {
  const product = products.getPublishedBySlug(req.params.slug);
  if (!product) return next();

  const related = products
    .listPublished({ order: 'catalog' })
    .filter((item) => item.id !== product.id && item.status !== 'sold_out')
    .slice(0, 3);

  const price = (product.price_cents / 100).toFixed(2);

  render(res, 'product', {
    page: 'firewood',
    title: `${product.name} — Seasoned Firewood | Nicola’s`,
    description: `${product.short_description} ${product.volume} for $${price}. Order seasoned firewood on Facebook Messenger.`,
    canonical: `/firewood/${product.slug}`,
    ogImage: product.cover ? absoluteUrl(product.cover.fullUrl) : absoluteUrl('/images/hero-firewood.webp'),
    product,
    related,
    jsonLd: [
      productSchema(product),
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Firewood', path: '/firewood' },
        { name: product.name, path: `/firewood/${product.slug}` }
      ])
    ]
  });
});

// --- Delivery --------------------------------------------------------------

router.get('/delivery', (req, res) => {
  render(res, 'delivery', {
    page: 'delivery',
    title: 'Firewood Delivery — Check Availability | Nicola’s',
    description:
      'Firewood delivery by arrangement. Delivery availability, fees and scheduling depend on your location and order size. Check delivery availability on Facebook Messenger.',
    canonical: '/delivery',
    ogImage: absoluteUrl('/images/delivery-firewood.webp'),
    jsonLd: [
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'Delivery', path: '/delivery' }
      ])
    ]
  });
});

// --- About -----------------------------------------------------------------

router.get('/about', (req, res) => {
  render(res, 'about', {
    page: 'about',
    title: 'About Us | Nicola’s Seasoned Firewood for Sale',
    description:
      'Learn about Nicola’s Seasoned Firewood for Sale: quality seasoned firewood, reliable service and convenient ordering on Facebook Messenger for fireplaces and wood stoves.',
    canonical: '/about',
    ogImage: absoluteUrl('/images/about-firewood.webp'),
    jsonLd: [
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'About', path: '/about' }
      ])
    ]
  });
});

// --- FAQ -------------------------------------------------------------------

router.get('/faq', (req, res) => {
  render(res, 'faq', {
    page: 'faq',
    title: 'Firewood FAQ — Cords, Seasoning & Ordering | Nicola’s',
    description:
      'Answers about seasoned firewood, full cords, quarter and half cords, delivery, ordering on Messenger and how much firewood you need.',
    canonical: '/faq',
    ogImage: absoluteUrl('/images/hero-firewood.webp'),
    faqs: FAQS,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: FAQS.map((item) => ({
          '@type': 'Question',
          name: item.q,
          acceptedAnswer: { '@type': 'Answer', text: item.a }
        }))
      },
      breadcrumbSchema([
        { name: 'Home', path: '/' },
        { name: 'FAQ', path: '/faq' }
      ])
    ]
  });
});

// --- Photo credits ---------------------------------------------------------

router.get('/photo-credits', (req, res) => {
  render(res, 'credits', {
    page: 'credits',
    title: 'Photo Credits | Nicola’s Seasoned Firewood',
    description: 'Photography credits and licenses for images used on this website.',
    canonical: '/photo-credits',
    noindex: true,
    credits: PHOTO_CREDITS
  });
});

// --- Privacy ---------------------------------------------------------------

router.get('/privacy', (req, res) => {
  render(res, 'privacy', {
    page: 'privacy',
    title: 'Privacy | Nicola’s Seasoned Firewood',
    description:
      'How this website handles information: no customer accounts, no online payments, and ordering conversations take place on Facebook Messenger.',
    canonical: '/privacy'
  });
});

// --- Images ----------------------------------------------------------------

router.get('/media/:id/:variant', (req, res, next) => {
  const variant = String(req.params.variant).replace(/\.(webp|jpg|jpeg|png|gif)$/i, '');
  if (!['full', 'thumb'].includes(variant)) return next();

  const row = products.getImageBlob(req.params.id, variant);
  if (!row) return next();

  const etag = `"img-${row.id}-${variant}"`;
  res.set({
    'Content-Type': row.mime || 'image/jpeg',
    'Cache-Control': 'public, max-age=31536000, immutable',
    ETag: etag
  });

  if (req.headers['if-none-match'] === etag) return res.status(304).end();
  res.send(Buffer.from(row.data));
});

// --- SEO files -------------------------------------------------------------

router.get('/robots.txt', (req, res) => {
  res.type('text/plain').send(
    [
      'User-agent: *',
      'Allow: /',
      'Disallow: /admin',
      'Disallow: /admin/',
      'Disallow: /api/',
      '',
      `Sitemap: ${SITE.url}/sitemap.xml`,
      ''
    ].join('\n')
  );
});

router.get('/sitemap.xml', (req, res) => {
  const list = products.listPublished({ order: 'catalog' });
  const staticPages = [
    { path: '/', priority: '1.0' },
    { path: '/firewood', priority: '0.9' },
    { path: '/delivery', priority: '0.8' },
    { path: '/about', priority: '0.7' },
    { path: '/faq', priority: '0.7' }
  ];

  const urls = staticPages.map(
    (page) =>
      `<url><loc>${SITE.url}${page.path}</loc><priority>${page.priority}</priority></url>`
  );

  for (const product of list) {
    const lastmod = new Date(product.updated_at).toISOString();
    urls.push(
      `<url><loc>${SITE.url}/firewood/${product.slug}</loc><lastmod>${lastmod}</lastmod><priority>0.8</priority></url>`
    );
  }

  res
    .type('application/xml')
    .send(
      `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.join(
        ''
      )}</urlset>`
    );
});

module.exports = router;

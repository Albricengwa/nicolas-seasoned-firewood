'use strict';

const express = require('express');
const router = express.Router();
const products = require('../products');
const { statusInfo, formatPrice, absoluteUrl } = require('../helpers');

function publicProduct(product) {
  const status = statusInfo(product.status);
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    category: product.category,
    price: product.price_cents / 100,
    priceLabel: formatPrice(product.price_cents),
    priceNote: product.price_note,
    volume: product.volume,
    shortDescription: product.short_description,
    description: product.description,
    status: product.status,
    statusLabel: status.label,
    available: product.status !== 'sold_out',
    featured: product.featured,
    createdAt: product.created_at,
    updatedAt: product.updated_at,
    url: absoluteUrl(`/firewood/${product.slug}`),
    images: product.images.map((image) => ({
      id: image.id,
      alt: image.alt,
      width: image.width,
      height: image.height,
      full: absoluteUrl(image.fullUrl),
      thumb: absoluteUrl(image.thumbUrl)
    }))
  };
}

router.get('/products', (req, res) => {
  const limit = Math.min(Math.max(Number(req.query.limit) || 50, 1), 100);
  const order = req.query.order === 'newest' ? 'newest' : 'catalog';
  const list = products.listPublished({ order, limit }).map(publicProduct);
  res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  res.json({ products: list, count: list.length });
});

router.get('/products/:slug', (req, res) => {
  const product = products.getPublishedBySlug(req.params.slug);
  if (!product) return res.status(404).json({ error: 'Product not found.' });
  res.set('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  res.json({ product: publicProduct(product) });
});

module.exports = router;

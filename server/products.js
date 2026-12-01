'use strict';

const { db, transaction } = require('./db');

const COLUMNS = `id, slug, name, category, price_cents, price_note, volume,
  short_description, description, status, published, featured, sort_order,
  created_at, updated_at`;

const STATUSES = ['available', 'limited', 'sold_out'];
const MAX_IMAGES_PER_PRODUCT = 20;

function nowIso() {
  return new Date().toISOString();
}

function slugify(value) {
  return String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80);
}

function uniqueSlug(name) {
  const base = slugify(name) || 'firewood';
  let candidate = base;
  let suffix = 2;
  while (db.prepare('SELECT 1 FROM products WHERE slug = ?').get(candidate)) {
    candidate = `${base.slice(0, 74)}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

function hydrate(products) {
  if (!products.length) return products;
  const ids = products.map((product) => product.id);
  const placeholders = ids.map(() => '?').join(',');
  const rows = db
    .prepare(
      `SELECT id, product_id, width, height, alt, is_cover, sort_order
       FROM product_images
       WHERE product_id IN (${placeholders})
       ORDER BY is_cover DESC, sort_order ASC, id ASC`
    )
    .all(...ids);

  const byProduct = new Map();
  for (const row of rows) {
    const image = {
      id: row.id,
      width: row.width,
      height: row.height,
      alt: row.alt,
      isCover: Boolean(row.is_cover),
      fullUrl: `/media/${row.id}/full.webp`,
      thumbUrl: `/media/${row.id}/thumb.webp`
    };
    if (!byProduct.has(row.product_id)) byProduct.set(row.product_id, []);
    byProduct.get(row.product_id).push(image);
  }

  for (const product of products) {
    const images = byProduct.get(product.id) || [];
    product.images = images;
    product.cover = images[0] || null;
    product.imageUrl = product.cover ? product.cover.fullUrl : null;
    product.thumbUrl = product.cover ? product.cover.thumbUrl : null;
    product.published = Boolean(product.published);
    product.featured = Boolean(product.featured);
  }
  return products;
}

function listPublished({ limit = null, order = 'featured' } = {}) {
  let sql = `SELECT ${COLUMNS} FROM products WHERE published = 1`;
  if (order === 'newest') {
    sql += " AND status <> 'sold_out' ORDER BY created_at DESC, id DESC";
  } else if (order === 'catalog') {
    sql += ` ORDER BY CASE status WHEN 'sold_out' THEN 1 ELSE 0 END,
      featured DESC, sort_order ASC, created_at DESC, id DESC`;
  } else {
    sql += " AND status <> 'sold_out' ORDER BY featured DESC, created_at DESC, id DESC";
  }
  if (limit) sql += ' LIMIT ?';
  const rows = limit ? db.prepare(sql).all(limit) : db.prepare(sql).all();
  return hydrate(rows);
}

function getPublishedBySlug(slug) {
  const row = db
    .prepare(`SELECT ${COLUMNS} FROM products WHERE slug = ? AND published = 1`)
    .get(String(slug || ''));
  return row ? hydrate([row])[0] : null;
}

function listAll() {
  const rows = db
    .prepare(`SELECT ${COLUMNS} FROM products ORDER BY created_at DESC, id DESC`)
    .all();
  return hydrate(rows);
}

function getById(id) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM products WHERE id = ?`).get(Number(id));
  return row ? hydrate([row])[0] : null;
}

function getBySlug(slug) {
  const row = db.prepare(`SELECT ${COLUMNS} FROM products WHERE slug = ?`).get(String(slug || ''));
  return row ? hydrate([row])[0] : null;
}

function createProduct(values, options = {}) {
  const timestamp = options.createdAt || nowIso();
  const result = db
    .prepare(
      `INSERT INTO products
        (slug, name, category, price_cents, price_note, volume, short_description,
         description, status, published, featured, sort_order, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      uniqueSlug(values.name),
      values.name,
      values.category,
      values.priceCents,
      values.priceNote,
      values.volume,
      values.shortDescription,
      values.description,
      values.status,
      values.published ? 1 : 0,
      values.featured ? 1 : 0,
      options.sortOrder || 0,
      timestamp,
      timestamp
    );
  return getById(result.lastInsertRowid);
}

function updateProduct(id, values) {
  const product = getById(id);
  if (!product) return null;
  db.prepare(
    `UPDATE products SET
      name = ?, category = ?, price_cents = ?, price_note = ?, volume = ?,
      short_description = ?, description = ?, status = ?, published = ?,
      featured = ?, updated_at = ?
     WHERE id = ?`
  ).run(
    values.name,
    values.category,
    values.priceCents,
    values.priceNote,
    values.volume,
    values.shortDescription,
    values.description,
    values.status,
    values.published ? 1 : 0,
    values.featured ? 1 : 0,
    nowIso(),
    Number(id)
  );
  return getById(id);
}

function deleteProduct(id) {
  const result = db.prepare('DELETE FROM products WHERE id = ?').run(Number(id));
  return result.changes > 0;
}

function setStatus(id, status) {
  if (!STATUSES.includes(status)) return null;
  const result = db
    .prepare('UPDATE products SET status = ?, updated_at = ? WHERE id = ?')
    .run(status, nowIso(), Number(id));
  return result.changes > 0 ? getById(id) : null;
}

function addImage(productId, processed, alt) {
  const id = Number(productId);
  const count = db
    .prepare('SELECT COUNT(*) AS count FROM product_images WHERE product_id = ?')
    .get(id).count;
  if (count >= MAX_IMAGES_PER_PRODUCT) {
    const err = new Error(`A product can have up to ${MAX_IMAGES_PER_PRODUCT} photographs.`);
    err.status = 400;
    throw err;
  }

  return transaction(() => {
    const isFirst = count === 0;
    const sortOrder = db
      .prepare('SELECT COALESCE(MAX(sort_order), -1) + 1 AS next FROM product_images WHERE product_id = ?')
      .get(id).next;
    const result = db
      .prepare(
        `INSERT INTO product_images
          (product_id, mime, width, height, alt, full, thumb, is_cover, sort_order, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        id,
        processed.mime,
        processed.width,
        processed.height,
        alt,
        processed.full,
        processed.thumb,
        isFirst ? 1 : 0,
        sortOrder,
        nowIso()
      );
    return result.lastInsertRowid;
  });
}

function deleteImage(productId, imageId) {
  const id = Number(imageId);
  const product = Number(productId);
  const image = db
    .prepare('SELECT id, is_cover FROM product_images WHERE id = ? AND product_id = ?')
    .get(id, product);
  if (!image) return false;

  transaction(() => {
    db.prepare('DELETE FROM product_images WHERE id = ?').run(id);
    if (image.is_cover) {
      const next = db
        .prepare('SELECT id FROM product_images WHERE product_id = ? ORDER BY sort_order ASC, id ASC LIMIT 1')
        .get(product);
      if (next) {
        db.prepare('UPDATE product_images SET is_cover = 1 WHERE id = ?').run(next.id);
      }
    }
  });
  return true;
}

function setCoverImage(productId, imageId) {
  const product = Number(productId);
  const id = Number(imageId);
  const exists = db
    .prepare('SELECT 1 FROM product_images WHERE id = ? AND product_id = ?')
    .get(id, product);
  if (!exists) return false;
  transaction(() => {
    db.prepare('UPDATE product_images SET is_cover = 0 WHERE product_id = ?').run(product);
    db.prepare('UPDATE product_images SET is_cover = 1 WHERE id = ?').run(id);
  });
  return true;
}

function getImageBlob(id, variant) {
  const column = variant === 'thumb' ? 'thumb' : 'full';
  return db
    .prepare(`SELECT id, ${column} AS data, mime FROM product_images WHERE id = ?`)
    .get(Number(id));
}

function getStats() {
  const row = db
    .prepare(
      `SELECT
        COUNT(*) AS total,
        SUM(CASE WHEN status = 'available' AND published = 1 THEN 1 ELSE 0 END) AS available,
        SUM(CASE WHEN status = 'limited' AND published = 1 THEN 1 ELSE 0 END) AS limited,
        SUM(CASE WHEN status = 'sold_out' AND published = 1 THEN 1 ELSE 0 END) AS sold_out,
        SUM(CASE WHEN published = 0 THEN 1 ELSE 0 END) AS drafts,
        SUM(featured) AS featured
       FROM products`
    )
    .get();
  const photos = db.prepare('SELECT COUNT(*) AS count FROM product_images').get().count;
  return {
    total: Number(row.total || 0),
    available: Number(row.available || 0),
    limited: Number(row.limited || 0),
    soldOut: Number(row.sold_out || 0),
    drafts: Number(row.drafts || 0),
    featured: Number(row.featured || 0),
    photos: Number(photos || 0)
  };
}

module.exports = {
  STATUSES,
  MAX_IMAGES_PER_PRODUCT,
  slugify,
  listPublished,
  getPublishedBySlug,
  listAll,
  getById,
  getBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  setStatus,
  addImage,
  deleteImage,
  setCoverImage,
  getImageBlob,
  getStats
};

'use strict';

const { STATUSES } = require('./products');

function text(value, maxLength) {
  return String(value ?? '')
    .replace(/\r\n/g, '\n')
    .trim()
    .slice(0, maxLength);
}

function toBool(value, fallback = false) {
  if (typeof value === 'boolean') return value;
  if (value === undefined || value === null) return fallback;
  const normalized = String(value).trim().toLowerCase();
  if (['1', 'true', 'on', 'yes'].includes(normalized)) return true;
  if (['0', 'false', 'off', 'no', ''].includes(normalized)) return false;
  return fallback;
}

function parsePrice(value) {
  const cleaned = String(value ?? '')
    .replace(/[$,\s]/g, '')
    .trim();
  if (!cleaned) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(cleaned)) return null;
  const amount = Number(cleaned);
  if (!Number.isFinite(amount)) return null;
  return Math.round(amount * 100);
}

function validateProduct(input) {
  const errors = [];

  const name = text(input.name, 90);
  if (name.length < 2) errors.push('Enter a product name.');

  const priceCents = parsePrice(input.price);
  if (priceCents === null || priceCents < 1 || priceCents > 5_000_000) {
    errors.push('Enter a valid price (for example 110 or 110.00).');
  }

  const volume = text(input.volume, 80);
  if (!volume) errors.push('Enter the quantity or volume (for example “64 cu ft”).');

  const shortDescription = text(input.shortDescription, 260);
  if (!shortDescription) errors.push('Add a short description for the product card.');

  const description = text(input.description, 6000);
  const category = text(input.category, 40) || 'Firewood';
  const priceNote = text(input.priceNote, 60);
  const status = STATUSES.includes(input.status) ? input.status : 'available';

  const values = {
    name,
    priceCents: priceCents ?? 0,
    volume,
    shortDescription,
    description,
    category,
    priceNote,
    status,
    published: toBool(input.published, true),
    featured: toBool(input.featured, false)
  };

  return { ok: errors.length === 0, errors, values };
}

module.exports = { validateProduct, toBool, text };

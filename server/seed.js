'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const { db, getSetting, setSetting } = require('./db');
const { processUpload } = require('./images');
const { createProduct, addImage } = require('./products');

const SEED_DIR = path.join(config.ROOT, 'seed');

const SEED_PRODUCTS = [
  {
    name: 'Bundle of Firewood',
    category: 'Bundles',
    priceCents: 800,
    priceNote: 'per bundle',
    volume: '1 bundle',
    shortDescription:
      'A convenient, ready-to-burn bundle of split seasoned firewood — perfect for fire pits and small fires.',
    description:
      'A handy bundle of split, seasoned firewood, ready to burn. Ideal for fire pits, patio fires and short evenings by the fire.\n\nBundle quantities and piece counts can vary with each load. Message us on Messenger and we’ll confirm exactly what’s available before you order.\n\nPhotos are representative of our firewood. Because every load is natural wood, piece sizes and appearance may vary.',
    status: 'available',
    featured: true,
    image: 'bundle.jpg',
    daysAgo: 4
  },
  {
    name: 'Quarter Cord',
    category: 'Cords',
    priceCents: 11000,
    priceNote: 'per quarter cord',
    volume: '32 cu ft',
    shortDescription:
      'A practical starter load — approximately 32 cubic feet of split, seasoned firewood.',
    description:
      'Our quarter cord gives you approximately 32 cubic feet of split, seasoned firewood. It’s a good choice for occasional fires, smaller wood stoves, or topping up your current supply.\n\nA quarter cord is one quarter of a standard full cord. If you’re comparing measurements, ask us — we’re happy to help you work out the right amount.\n\nDelivery availability, fees and scheduling are confirmed on Messenger based on your location and order.',
    status: 'available',
    featured: true,
    image: 'yard-stack.jpg',
    daysAgo: 3
  },
  {
    name: 'Half Cord',
    category: 'Cords',
    priceCents: 20000,
    priceNote: 'per half cord',
    volume: '64 cu ft',
    shortDescription:
      'Twice the volume of a quarter cord — approximately 64 cubic feet of seasoned firewood.',
    description:
      'A half cord delivers approximately 64 cubic feet of split, seasoned firewood — twice the volume of a quarter cord. A practical choice for regular fireplace or wood stove use through part of the season.\n\nNot sure how much you need? Tell us how often you burn and what you’re burning in, and we’ll help you choose.\n\nDelivery availability, fees and scheduling are confirmed on Messenger based on your location and order.',
    status: 'available',
    featured: true,
    image: 'stacked-winter.jpg',
    daysAgo: 2
  },
  {
    name: 'Full Cord',
    category: 'Cords',
    priceCents: 34000,
    priceNote: 'per full cord',
    volume: '128 cu ft · 4 ft × 4 ft × 8 ft',
    shortDescription:
      'A full standard cord — 128 cubic feet, stacked 4 ft × 4 ft × 8 ft.',
    description:
      'A full cord is the standard measure of firewood in the United States: 128 cubic feet when neatly stacked, typically 4 feet high, 4 feet deep and 8 feet long.\n\nThis is a full cord — not a face cord. Our full cord is split and seasoned for fireplaces and wood stoves, and it’s the best value for households that burn regularly through the colder months.\n\nDelivery availability, fees and scheduling are confirmed on Messenger based on your location and order.',
    status: 'available',
    featured: true,
    image: 'woodshed.jpg',
    daysAgo: 1
  }
];

async function seedInitialProducts() {
  if (getSetting('initial_seed_done') === '1') return;

  const count = db.prepare('SELECT COUNT(*) AS count FROM products').get().count;
  if (count > 0) {
    setSetting('initial_seed_done', '1');
    return;
  }

  for (const [index, item] of SEED_PRODUCTS.entries()) {
    const createdAt = new Date(Date.now() - item.daysAgo * 24 * 60 * 60 * 1000).toISOString();
    const product = createProduct(
      {
        name: item.name,
        category: item.category,
        priceCents: item.priceCents,
        priceNote: item.priceNote,
        volume: item.volume,
        shortDescription: item.shortDescription,
        description: item.description,
        status: item.status,
        published: true,
        featured: item.featured
      },
      { createdAt, sortOrder: index }
    );

    const imagePath = path.join(SEED_DIR, item.image);
    if (!fs.existsSync(imagePath)) {
      console.warn(`[setup] Seed photo missing: ${imagePath}`);
      continue;
    }

    try {
      const processed = await processUpload(fs.readFileSync(imagePath));
      addImage(product.id, processed, `${item.name} — seasoned firewood`);
    } catch (err) {
      console.error(`[setup] Could not import seed photo ${item.image}:`, err.message);
    }
  }

  setSetting('initial_seed_done', '1');
  console.log('[setup] Initial firewood products created.');
}

async function runSeed() {
  await seedInitialProducts();
}

module.exports = { runSeed };

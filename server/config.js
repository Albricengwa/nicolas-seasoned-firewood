'use strict';

const path = require('node:path');
const fs = require('node:fs');

const ROOT = path.join(__dirname, '..');

// Load local environment configuration (never committed to source control).
require('dotenv').config({ path: path.join(ROOT, '.env') });

const DATA_DIR = process.env.DATA_DIR
  ? path.resolve(process.env.DATA_DIR)
  : path.join(ROOT, 'data');

fs.mkdirSync(DATA_DIR, { recursive: true });

const isProd = process.env.NODE_ENV === 'production';
const port = Number(process.env.PORT) || 3000;
const siteUrl = (process.env.SITE_URL || `http://localhost:${port}`).replace(/\/+$/, '');

module.exports = {
  ROOT,
  DATA_DIR,
  isProd,
  port,
  siteUrl,
  dbPath: path.join(DATA_DIR, 'firewood.db'),
  sessionHours: Math.max(1, Number(process.env.SESSION_HOURS) || 168),
  messengerUrl: process.env.MESSENGER_URL || 'https://www.facebook.com/share/1DSQSPtB6N/?mibextid=wwXIfr',
  facebookUrl:
    process.env.FACEBOOK_URL ||
    'https://www.facebook.com/share/1DSQSPtB6N/?mibextid=wwXIfr',
  maxUploadMb: Math.max(1, Number(process.env.MAX_UPLOAD_MB) || 12),
  maxUploadFiles: Math.max(1, Number(process.env.MAX_UPLOAD_FILES) || 12),
  trustProxy: process.env.TRUST_PROXY === '1' || isProd
};

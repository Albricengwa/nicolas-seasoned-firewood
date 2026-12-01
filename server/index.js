'use strict';

const express = require('express');
const helmet = require('helmet');
const compression = require('compression');
const path = require('node:path');
const expressLayouts = require('express-ejs-layouts');

const config = require('./config');
const { cleanExpiredSessions } = require('./db');

const publicRouter = require('./routes/public');
const apiRouter = require('./routes/api');
const { formatPrice, statusInfo, absoluteUrl, paragraphs, SITE, dateLabel } = require('./helpers');

const app = express();

// Trust proxy when behind a load balancer / reverse proxy in production.
app.set('trust proxy', config.trustProxy);

// View engine.
app.set('views', path.join(config.ROOT, 'views'));
app.set('view engine', 'ejs');
app.set('layout', 'layout');
app.use(expressLayouts);

// Expose helpers and site config to all templates.
app.locals.formatPrice = formatPrice;
app.locals.statusInfo = statusInfo;
app.locals.absoluteUrl = absoluteUrl;
app.locals.paragraphs = paragraphs;
app.locals.dateLabel = dateLabel;
app.locals.SITE = SITE;

app.locals.iconSvg = function (name) {
  const icons = {
    flame: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>',
    smoke: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L3 14h9l-1 8 10-12h-9l1-8z"/><path d="M5 14h2M11 14h2M17 14h2"/></svg>',
    match: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2L3 14h9l-1 8 10-12h-9l1-8z"/><circle cx="12" cy="8" r="2"/></svg>',
    stack: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v4M12 11V7M12 11h8"/></svg>'
  };
  return icons[name] || '';
};

// Security headers (helmet). Allow same-origin images and self styles/scripts.
app.use(
  helmet.contentSecurityPolicy({
    directives: {
      defaultSrc: ["'self'"],
      baseUri: ["'self'"],
      blockAllMixedContent: [],
      fontSrc: ["'self'", 'https:', 'data:'],
      frameAncestors: ["'self'"],
      imgSrc: ["'self'", 'data:', 'https:', 'blob:'],
      objectSrc: ["'none'"],
      scriptSrc: ["'self'", "'unsafe-inline'"],
      scriptSrcAttr: ["'none'"],
      styleSrc: ["'self'", "'unsafe-inline'"],
      upgradeInsecureRequests: []
    }
  })
);

app.use(helmet.referrerPolicy({ policy: 'strict-origin-when-cross-origin' }));

// Compression for faster page loads.
app.use(compression());

// Body parsing.
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));

// Static assets.
app.use('/public', express.static(path.join(config.ROOT, 'public')));

// Periodic session cleanup (kept harmless; no admin sessions used).
setInterval(cleanExpiredSessions, 60 * 60 * 1000).unref();

// Routes.
app.use('/', publicRouter);
app.use('/api', apiRouter);

// 404 handler.
app.use((req, res) => {
  res.status(404).render('404', {
    page: '404',
    title: 'Page Not Found | Nicola’s Seasoned Firewood',
    noindex: true
  });
});

// Error handler.
app.use((err, req, res, next) => {
  console.error(err);
  const status = err.status || err.statusCode || 500;
  res.status(status).render('error', {
    page: 'error',
    title: 'Error | Nicola’s Seasoned Firewood',
    message: status === 500 ? 'Something went wrong. Please try again later.' : err.message,
    noindex: true
  });
});

module.exports = app;

// Only listen when run directly, not when imported as a module (serverless).
if (require.main === module) {
  app.listen(config.port, () => {
    console.log(`Nicola's Seasoned Firewood server running on http://localhost:${config.port}`);
  });
}

'use strict';

const config = require('./config');

const SITE = {
  name: "Nicola's Seasoned Firewood for Sale",
  shortName: "Nicola's Firewood",
  url: config.siteUrl,
  messengerUrl: config.messengerUrl,
  facebookUrl: config.facebookUrl,
  tagline: 'Premium seasoned firewood for your home.',
  description:
    'Shop seasoned firewood for sale at Nicola’s Seasoned Firewood. Browse bundles, quarter, half and full cords, then order directly on Facebook Messenger. Firewood for fireplaces, wood stoves and outdoor fires.'
};

function formatPrice(cents) {
  const amount = Number(cents) / 100;
  if (!Number.isFinite(amount)) return '$0';
  if (Number.isInteger(amount)) return `$${amount.toLocaleString('en-US')}`;
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;
}

function statusInfo(status) {
  switch (status) {
    case 'limited':
      return {
        key: 'limited',
        label: 'Limited Availability',
        short: 'Limited',
        description: 'Only a limited amount is available — message us to confirm current stock.'
      };
    case 'sold_out':
      return {
        key: 'sold_out',
        label: 'Sold Out',
        short: 'Sold Out',
        description: 'This firewood is currently sold out.'
      };
    default:
      return {
        key: 'available',
        label: 'Available Now',
        short: 'Available',
        description: 'Available now — order on Messenger to arrange delivery.'
      };
  }
}

function absoluteUrl(pathname = '/') {
  if (/^https?:\/\//i.test(pathname)) return pathname;
  return `${config.siteUrl}${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
}

function dateLabel(iso, style = 'long') {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('en-US', {
    month: style === 'short' ? 'short' : 'long',
    day: 'numeric',
    year: 'numeric'
  }).format(date);
}

function paragraphs(value) {
  return String(value || '')
    .split(/\n{2,}/)
    .map((part) => part.trim())
    .filter(Boolean);
}

function isNew(iso, days = 21) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return false;
  return Date.now() - date.getTime() < days * 24 * 60 * 60 * 1000;
}

function truncate(value, length = 150) {
  const string = String(value || '').replace(/\s+/g, ' ').trim();
  if (string.length <= length) return string;
  return `${string.slice(0, length - 1).trimEnd()}…`;
}

function messengerHref() {
  return config.messengerUrl;
}

module.exports = {
  SITE,
  formatPrice,
  statusInfo,
  absoluteUrl,
  dateLabel,
  paragraphs,
  isNew,
  truncate,
  messengerHref
};

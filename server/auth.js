'use strict';

const crypto = require('node:crypto');
const { db, cleanExpiredSessions } = require('./db');
const config = require('./config');

const COOKIE_NAME = 'fw_session';
const SCRYPT = { N: 16384, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
const SESSION_MS = config.sessionHours * 60 * 60 * 1000;

function normalizePassword(value) {
  return String(value || '')
    .normalize('NFKC')
    .replace(/[\u2018\u2019\u02bc\u2032]/g, "'");
}

function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const hash = crypto.scryptSync(normalizePassword(password), salt, 64, SCRYPT);
  return `scrypt$N=${SCRYPT.N},r=${SCRYPT.r},p=${SCRYPT.p}$${salt.toString('base64')}$${hash.toString('base64')}`;
}

function verifyPassword(password, stored) {
  try {
    const parts = String(stored || '').split('$');
    if (parts.length !== 4 || parts[0] !== 'scrypt') return false;
    const params = Object.fromEntries(
      parts[1].split(',').map((pair) => pair.split('='))
    );
    const salt = Buffer.from(parts[2], 'base64');
    const expected = Buffer.from(parts[3], 'base64');
    const actual = crypto.scryptSync(normalizePassword(password), salt, expected.length, {
      N: Number(params.N) || SCRYPT.N,
      r: Number(params.r) || SCRYPT.r,
      p: Number(params.p) || SCRYPT.p,
      maxmem: SCRYPT.maxmem
    });
    return actual.length === expected.length && crypto.timingSafeEqual(actual, expected);
  } catch {
    return false;
  }
}

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

function readCookie(req, name) {
  const raw = req.headers.cookie;
  if (!raw) return null;
  for (const part of raw.split(';')) {
    const index = part.indexOf('=');
    if (index === -1) continue;
    if (part.slice(0, index).trim() === name) {
      try {
        return decodeURIComponent(part.slice(index + 1).trim());
      } catch {
        return null;
      }
    }
  }
  return null;
}

function cookieOptions(expires) {
  return {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.isProd,
    path: '/',
    expires
  };
}

function setSessionCookie(res, token, expires) {
  res.cookie(COOKIE_NAME, token, cookieOptions(expires));
}

function createSession(userId, req, res) {
  cleanExpiredSessions();
  const token = crypto.randomBytes(32).toString('base64url');
  const now = Date.now();
  const expires = now + SESSION_MS;
  db.prepare(
    `INSERT INTO sessions (id, user_id, expires_at, created_at, ip, user_agent)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    sha256(token),
    userId,
    expires,
    now,
    String(req.ip || '').slice(0, 80),
    String(req.headers['user-agent'] || '').slice(0, 255)
  );
  setSessionCookie(res, token, new Date(expires));
}

function readSession(req, res) {
  const token = readCookie(req, COOKIE_NAME);
  if (!token) return null;

  const sessionId = sha256(token);
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.expires_at, u.id AS user_id, u.username
       FROM sessions s JOIN admin_users u ON u.id = s.user_id
       WHERE s.id = ?`
    )
    .get(sessionId);

  if (!row) return null;

  const now = Date.now();
  if (row.expires_at <= now) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sessionId);
    return null;
  }

  // Sliding expiration: refresh once the session is past its halfway point.
  if (row.expires_at - now < SESSION_MS / 2) {
    const expires = now + SESSION_MS;
    db.prepare('UPDATE sessions SET expires_at = ? WHERE id = ?').run(expires, sessionId);
    if (res) setSessionCookie(res, token, new Date(expires));
  }

  return { id: row.user_id, username: row.username, sessionId };
}

function destroySession(req, res) {
  const token = readCookie(req, COOKIE_NAME);
  if (token) {
    db.prepare('DELETE FROM sessions WHERE id = ?').run(sha256(token));
  }
  res.clearCookie(COOKIE_NAME, { path: '/', httpOnly: true, sameSite: 'strict', secure: config.isProd });
}

function destroyOtherSessions(userId, keepSessionId) {
  if (keepSessionId) {
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?').run(userId, keepSessionId);
  } else {
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
  }
}

function attachAdmin(req, res, next) {
  const admin = readSession(req, res);
  if (admin) {
    req.admin = admin;
    res.locals.admin = admin;
  }
  next();
}

function requireAdminPage(req, res, next) {
  if (!req.admin) {
    const nextUrl = req.originalUrl.startsWith('/admin') ? req.originalUrl : '/admin';
    return res.redirect(`/admin/login?next=${encodeURIComponent(nextUrl)}`);
  }
  res.set('Cache-Control', 'no-store');
  next();
}

function requireAdminApi(req, res, next) {
  if (!req.admin) {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
  res.set('Cache-Control', 'no-store');
  next();
}

/**
 * Defence-in-depth against cross-site request forgery. SameSite=strict cookies
 * already block cross-site form posts; this also rejects mismatched Origins.
 */
function requireSameOrigin(req, res, next) {
  const origin = req.headers.origin;
  if (!origin) return next();
  let originHost;
  try {
    originHost = new URL(origin).host;
  } catch {
    return res.status(403).json({ error: 'Request blocked.' });
  }
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  if (!host || originHost !== host) {
    return res.status(403).json({ error: 'Cross-origin request blocked.' });
  }
  next();
}

// --- Login throttling ------------------------------------------------------

const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;
const BLOCK_MS = 15 * 60 * 1000;
const attempts = new Map();

function loginThrottle(ip) {
  const key = String(ip || 'unknown');
  const now = Date.now();
  let record = attempts.get(key);
  if (!record || now - record.firstAt > WINDOW_MS) {
    record = { count: 0, firstAt: now, blockedUntil: 0 };
    attempts.set(key, record);
  }
  if (record.blockedUntil > now) {
    return { allowed: false, retryAfter: Math.ceil((record.blockedUntil - now) / 1000) };
  }
  return { allowed: true, retryAfter: 0 };
}

function recordLoginFailure(ip) {
  const key = String(ip || 'unknown');
  const now = Date.now();
  const record = attempts.get(key) || { count: 0, firstAt: now, blockedUntil: 0 };
  record.count += 1;
  if (record.count >= MAX_ATTEMPTS) {
    record.blockedUntil = now + BLOCK_MS;
    record.count = 0;
    record.firstAt = now;
  }
  attempts.set(key, record);
}

function clearLoginFailures(ip) {
  attempts.delete(String(ip || 'unknown'));
}

setInterval(() => {
  const now = Date.now();
  for (const [key, record] of attempts) {
    if (record.blockedUntil < now && now - record.firstAt > WINDOW_MS) attempts.delete(key);
  }
  cleanExpiredSessions();
}, 60 * 60 * 1000).unref();

module.exports = {
  hashPassword,
  verifyPassword,
  normalizePassword,
  createSession,
  destroySession,
  destroyOtherSessions,
  attachAdmin,
  requireAdminPage,
  requireAdminApi,
  requireSameOrigin,
  loginThrottle,
  recordLoginFailure,
  clearLoginFailures
};

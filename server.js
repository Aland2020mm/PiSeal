'use strict';
require('dotenv').config();
const express = require('express'), cors = require('cors'), axios = require('axios');
const helmet = require('helmet'), rateLimit = require('express-rate-limit');
const legal = require('./legal');
const fs = require('fs'), path = require('path'), crypto = require('crypto');

const PORT = +process.env.PORT || 3000;
const PI_API_KEY = process.env.PI_API_KEY || '';
const HMAC_SECRET = process.env.HMAC_SECRET || '';
const DB = process.env.DATA_FILE ? path.resolve(process.env.DATA_FILE) : process.env.VERCEL ? '/tmp/piseal.json' : path.join(__dirname, 'data.json');
const PROTOCOL_VERSION = 'PiSeal/1.0';
const SESSION_TTL_MS = 12 * 3600 * 1000;
const TRUST_PROXY = process.env.TRUST_PROXY === undefined ? 1 : +process.env.TRUST_PROXY;

const STATIC = {
  '/': ['index.html', 'text/html; charset=utf-8'],
  '/index.html': ['index.html', 'text/html; charset=utf-8'],
  '/logo.svg': ['logo.svg', 'image/svg+xml'],
  '/favicon.ico': ['logo.svg', 'image/svg+xml']
};

const CSP_DIRECTIVES = {
  defaultSrc: ["'self'"],
  scriptSrc: ["'self'", "'unsafe-inline'", 'https://minepi.com', 'https://minepi.com'],
  styleSrc: ["'self'", "'unsafe-inline'"],
  imgSrc: ["'self'", 'data:', 'blob:'],
  connectSrc: ["'self'", 'https://*.minepi.com', 'https://minepi.com'],
  frameSrc: ['https://*.minepi.com', 'https://minepi.com'],
  frameAncestors: ["'self'", 'https://*.minepi.com', 'https://minepi.com'],
  objectSrc: ["'none'"], baseUri: ["'none'"], formAction: ["'none'"]
};

const HEX64 = /^[a-f0-9]{64}$/, NONCE = /^[a-f0-9]{16,64}$/, UID = /^[A-Za-z0-9_-]{1,64}$/;
const fail = (code, msg) => Object.assign(new Error(msg), { code });
const r2 = x => Math.round(x * 100) / 100;

let db = { seals: [], payments: {}, nonces: [], received: 0 };
try {
  db = Object.assign(db, JSON.parse(fs.readFileSync(DB, 'utf8')));
} catch (e) {
  if (e.code !== 'ENOENT') { try { fs.renameSync(DB, DB + '.corrupt-' + Date.now()); } catch (x) {} }
}
function persist() {
  try {
    const t = DB + '.tmp', fd = fs.openSync(t, 'w');
    try { fs.writeSync(fd, JSON.stringify(db)); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    fs.renameSync(t, DB);
  } catch (e) {}
}

function useNonce(n) {
  if (typeof n !== 'string' || !NONCE.test(n)) throw fail(400, 'Invalid nonce');
  if (db.nonces.includes(n)) throw fail(409, 'Replayed nonce');
  db.nonces.push(n); if (db.nonces.length > 5000) db.nonces.shift();
}
function receipt(...parts) {
  if (!HMAC_SECRET) throw fail(503, 'HMAC_SECRET is not configured');
  return crypto.createHmac('sha256', HMAC_SECRET).update(parts.join('|')).digest('hex');
}
function receiptValid(parts, given) {
  if (typeof given !== 'string' || !HEX64.test(given)) return false;
  return crypto.timingSafeEqual(Buffer.from(receipt(...parts), 'hex'), Buffer.from(given, 'hex'));
}

async function piApi(method, p, body, auth) {
  if (!auth && !PI_API_KEY) throw fail(503, 'PI_API_KEY is not configured');
  try {
    const r = await axios({ method, url: 'https://minepi.com' + p, data: body, headers: { Authorization: auth || ('Key ' + PI_API_KEY) }, timeout: 10000 });
    return r.data;
  } catch (e) { throw fail(e.response && e.response.status === 401 ? 401 : 502, 'Pi API ' + (e.response ? e.response.status : 'unreachable')); }
}

const b64u = b => Buffer.from(b).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function mintSession(u) {
  const p = b64u(JSON.stringify({ uid: u.uid, un: u.username, exp: Date.now() + SESSION_TTL_MS }));
  return p + '.' + receipt('SESSION', p);
}
function readSession(tok) {
  if (typeof tok !== 'string' || tok.length > 1200) return null;
  const [p, g] = tok.split('.');
  if (!p || !g || !receiptValid(['SESSION', p], g)) return null;
  try { const o = JSON.parse(Buffer.from(p.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8')); return o && o.exp > Date.now() ? o : null; } catch (e) { return null; }
}
const pid = s => typeof s === 'string' && /^[A-Za-z0-9_-]{4,100}$/.test(s);

function verifyEcdsa(hashHex, sigHex, pub) {
  if (!HEX64.test(hashHex || '') || typeof sigHex !== 'string' || !pub || typeof pub.x !== 'string' || typeof pub.y !== 'string') return false;
  try {
    return crypto.verify('sha256', Buffer.from(hashHex), {
      key: crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x: pub.x, y: pub.y }, format: 'jwk' }),
      dsaEncoding: 'ieee-p1363'
    }, Buffer.from(sigHex, 'hex'));
  } catch (e) { return false; }
}

const routes = {
  'GET /api/health': async () => ({
    ok: true, status: 'ok', timestamp: new Date().toISOString(), protocolVersion: PROTOCOL_VERSION,
    piKeyConfigured: !!PI_API_KEY, hmacConfigured: !!HMAC_SECRET, attestedSeals: db.seals.length
  }),
  'POST /api/auth/verify': async b => {
    if (typeof b.accessToken !== 'string' || b.accessToken.length < 8 || b.accessToken.length > 2000 || /[\s]/.test(b.accessToken)) throw fail(400, 'Bad access token');
    if (!HMAC_SECRET) throw fail(503, 'HMAC_SECRET is not configured');
    const me = await piApi('GET', '/me', undefined, 'Bearer ' + b.accessToken);
    if (!me || !UID.test(String(me.uid || '')) || !/^[A-Za-z0-9_.-]{1,40}$/.test(String(me.username || ''))) throw fail(502, 'Unexpected Pi response');
    const token = mintSession({ uid: me.uid, username: me.username });
    return { ok: true, user: { uid: me.uid, username: me.username }, token, expiresIn: SESSION_TTL_MS, receipt: receipt('AUTH', me.uid, me.username) };
  },
  'POST /api/seals/attest': async b => {
    if (!HMAC_SECRET) throw fail(503, 'HMAC_SECRET is not configured');
    if (!HEX64.test(b.sealHash || '') || !verifyEcdsa(b.sealHash, b.sig, b.pub)) throw fail(400, 'Invalid ECDSA seal signature');
    useNonce(b.nonce);
    const paymentId = pid(b.paymentId) ? b.paymentId : 'demo';
    const bondPi = b.bonded ? 0.5 : 0;
    const ts = new Date().toISOString();
    const cert = receipt('SEAL', b.sealHash, bondPi, paymentId, ts);
    db.seals.unshift({ sealHash: b.sealHash, bondPi, paymentId, ts, cert });
    db.seals = db.seals.slice(0, 500);
    persist();
    return { ok: true, cert, ts, bondPi, paymentId };
  },
  'POST /api/receipts/verify': async b => {
    const valid = Array.isArray(b.parts) && b.parts.length <= 8 && receiptValid(b.parts.map(String), b.receipt);
    return { valid };
  },
  'POST /api/payments/approve': async b => {
    if (!pid(b.paymentId)) throw fail(400, 'Bad paymentId');
    if (db.payments[b.paymentId]) return { ok: true, idempotent: true };
    const dto = await piApi('GET', '/payments/' + b.paymentId);
    const a = Number(dto && dto.amount);
    if (!Number.isFinite(a) || a <= 0 || a > 100) throw fail(409, 'Payment amount out of range');
    if (dto.metadata && dto.metadata.app && dto.metadata.app !== 'piseal') throw fail(409, 'Payment not for piseal');
    await piApi('POST', '/payments/' + b.paymentId + '/approve');
    db.payments[b.paymentId] = { st: 'approved' }; persist();
    return { ok: true };
  },
  'POST /api/payments/complete': async b => {
    if (!pid(b.paymentId) || !pid(b.txid)) throw fail(400, 'Bad payment fields');
    const prev = db.payments[b.paymentId];
    if (prev && prev.st === 'completed') return { ok: true, idempotent: true, receipt: receipt('PAYMENT', b.paymentId, prev.txid) };
    const dto = await piApi('POST', '/payments/' + b.paymentId + '/complete', { txid: b.txid });
    const a = Number(dto && dto.amount);
    if (Number.isFinite(a) && a > 0) db.received = r2(db.received + a);
    db.payments[b.paymentId] = { st: 'completed', txid: b.txid }; persist();
    return { ok: true, receipt: receipt('PAYMENT', b.paymentId, b.txid) };
  },
  'POST /api/payments/incomplete': async b => {
    const p = b.payment || {}; if (!pid(p.identifier)) throw fail(400, 'Bad payment');
    const tx = p.transaction && p.transaction.txid;
    if (tx && pid(tx)) {
      const prev = db.payments[p.identifier];
      if (!prev || prev.st !== 'completed') { await piApi('POST', '/payments/' + p.identifier + '/complete', { txid: tx }); db.payments[p.identifier] = { st: 'completed', txid: tx }; persist(); }
    } else { try { await piApi('POST', '/payments/' + p.identifier + '/cancel'); } catch (e) {} }
    return { ok: true };
  }
};

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', TRUST_PROXY);

// Pi Developer Portal domain verification handler (runs before Helmet/CORS/rate-limit)
let VALIDATION_STR = '20d81522d735fa1b3225bee064d3ecce15c0cd0b7fd5b9b2dea94a2cbe42951a79ccabc19ae9db32ae7ad0061b08b26bd9ef36df49b1ac0b9f422f2c2b4a1982';
try { const f = fs.readFileSync(path.join(__dirname, 'validation-key.txt'), 'utf8').trim(); if (f && !f.startsWith('REPLACE_')) VALIDATION_STR = f; } catch (e) {}
const VALIDATION_BODY = Buffer.from(VALIDATION_STR, 'utf8');
app.all('/validation-key.txt', (req, res) => {
  res.set({ 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store', 'Content-Length': String(VALIDATION_BODY.length), 'Access-Control-Allow-Origin': '*' });
  if (req.method === 'GET') return res.status(200).end(VALIDATION_BODY);
  if (req.method === 'HEAD') return res.status(200).end();
  res.removeHeader('Content-Length'); res.set('Allow', 'GET, HEAD'); return res.status(405).end();
});

app.use(cors({ origin: false }));
app.use(helmet({
  contentSecurityPolicy: { useDefaults: false, directives: CSP_DIRECTIVES },
  frameguard: false, crossOriginEmbedderPolicy: false,
  referrerPolicy: { policy: 'no-referrer' },
  hsts: { maxAge: 15552000, includeSubDomains: true }
}));
const limiter = rateLimit({ windowMs: 60000, limit: 120, standardHeaders: true, legacyHeaders: false, handler: (req, res) => res.status(429).json({ error: 'Rate limit' }) });
const strict = rateLimit({ windowMs: 60000, limit: 30, standardHeaders: true, legacyHeaders: false, handler: (req, res) => res.status(429).json({ error: 'Rate limit' }) });
app.use(limiter);
app.use('/api/auth', strict); app.use('/api/seals', strict); app.use('/api/payments', strict);
app.use(express.json({ limit: '256kb' }));

const BAD_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
function scrub(v, d) {
  if (d > 8) return undefined;
  if (typeof v === 'string') return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f<>]/g, ' ');
  if (Array.isArray(v)) return v.slice(0, 500).map(x => scrub(x, d + 1));
  if (v && typeof v === 'object') { const o = {}; Object.keys(v).forEach(k => { if (!BAD_KEYS.has(k)) o[k] = scrub(v[k], d + 1); }); return o; }
  return v;
}
app.use((req, res, next) => { if (req.body && typeof req.body === 'object') req.body = scrub(req.body, 0) || {}; next(); });

Object.keys(STATIC).forEach(u => app.get(u, (req, res) => {
  try { res.set('Cache-Control', 'no-cache').type(STATIC[u][1]).send(fs.readFileSync(path.join(__dirname, STATIC[u][0]))); } catch (e) { res.status(404).send('Not found'); }
}));
['privacy', 'terms', 'trademark'].forEach(k => app.get('/' + k, (req, res) => res.set('Cache-Control', 'public, max-age=300').type('text/html; charset=utf-8').send(legal.page(k))));

Object.keys(routes).forEach(k => {
  const [m, p] = k.split(' ');
  app[m.toLowerCase()](p, async (req, res) => {
    res.set('Cache-Control', 'no-store');
    try { res.json(await routes[k](req.body || {})); }
    catch (e) {
      const st = Number.isInteger(e && e.code) && e.code >= 400 && e.code < 600 ? e.code : 400;
      res.status(st).json({ error: Number.isInteger(e && e.code) ? e.message : 'Bad request' });
    }
  });
});
app.use('/api', (req, res) => res.status(404).json({ error: 'Not found' }));
app.use((req, res) => res.status(404).type('text/plain').send('Not found'));
app.use((err, req, res, next) => res.status(err && err.type === 'entity.too.large' ? 413 : 400).json({ error: err && err.type === 'entity.too.large' ? 'Payload too large' : 'Bad request' }));

if (require.main === module) app.listen(PORT, () => console.log('PiSeal listening on :' + PORT));
module.exports = Object.assign(app, { app, routes });

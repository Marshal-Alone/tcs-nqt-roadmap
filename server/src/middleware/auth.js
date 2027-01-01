import crypto from 'node:crypto';

export const SESSION_COOKIE = 'tcs_prep_session';

function getAuthSecret() {
  return process.env.AUTH_SECRET || process.env.APP_PASSWORD || 'local-dev-secret';
}

export function isAuthRequired() {
  if (process.env.APP_PASSWORD && process.env.APP_PASSWORD.trim().length > 0) {
    return true;
  }
  const isProdOrServerless =
    process.env.NODE_ENV === 'production' ||
    Boolean(process.env.NETLIFY) ||
    Boolean(process.env.AWS_LAMBDA_FUNCTION_NAME);
  return isProdOrServerless;
}

export function signSessionToken(payload = 'owner') {
  const exp = Date.now() + 1000 * 60 * 60 * 24 * 14;
  const data = `${payload}.${exp}`;
  const sig = crypto.createHmac('sha256', getAuthSecret()).update(data).digest('hex');
  return `${data}.${sig}`;
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return false;
  const parts = token.split('.');
  if (parts.length !== 3) return false;
  const [payload, expStr, sig] = parts;
  const exp = Number(expStr);
  if (!Number.isFinite(exp) || Date.now() > exp) return false;
  const expected = crypto
    .createHmac('sha256', getAuthSecret())
    .update(`${payload}.${expStr}`)
    .digest('hex');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
}

export function safeComparePassword(input) {
  const expected = process.env.APP_PASSWORD || '';
  if (!expected || typeof input !== 'string') return false;
  const a = Buffer.from(input);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}

export function requireAuth(req, res, next) {
  if (!isAuthRequired()) {
    return next();
  }
  if (!process.env.APP_PASSWORD || !process.env.APP_PASSWORD.trim()) {
    return res.status(503).json({
      error: 'Authentication is required in production, but APP_PASSWORD is not configured.',
    });
  }

  const cookieToken = req.cookies?.[SESSION_COOKIE];
  if (verifySessionToken(cookieToken)) {
    return next();
  }

  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (safeComparePassword(bearer)) {
      return next();
    }
  }

  return res.status(401).json({ error: 'Authentication required' });
}
